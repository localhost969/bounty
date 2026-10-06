'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Header } from '../components/Header';
import { StatsBar } from '../components/StatsBar';
import { TrafficTable } from '../components/TrafficTable';
import { SidePanel } from '../components/SidePanel';
import { ChatPanel } from '../components/ChatPanel';
import {
  CapturedRequestItem,
  RequestDetail,
  ChatMessage,
  TrafficSummary,
  LlmConfig,
} from '../types';
import {
  getCapturedFiles,
  getFileDetail,
  getTrafficSummary,
  clearAllTraffic,
  connectBrowser,
  closeBrowser,
  navigateToUrl,
  streamAnalyze,
} from '../lib/api';

export default function DashboardPage() {
  const [items, setItems] = useState<CapturedRequestItem[]>([]);
  const [selectedFilenames, setSelectedFilenames] = useState<Set<string>>(new Set());
  const [activeFilename, setActiveFilename] = useState<string | null>(null);
  const [activeDetail, setActiveDetail] = useState<RequestDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [summary, setSummary] = useState<TrafficSummary | null>(null);

  // Custom LLM Config (API Base, Key, Model)
  const [llmConfig, setLlmConfig] = useState<LlmConfig>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bounty_llm_config');
      if (saved) {
        setLlmConfig(JSON.parse(saved));
      }
    } catch {}
  }, []);

  const handleUpdateLlmConfig = (newConfig: LlmConfig) => {
    setLlmConfig(newConfig);
    try {
      localStorage.setItem('bounty_llm_config', JSON.stringify(newConfig));
    } catch {}
  };

  // Fetch captured files list
  const refreshTraffic = useCallback(async () => {
    try {
      const files = await getCapturedFiles();
      setItems(files);
    } catch (err) {
      console.error('Error refreshing traffic items:', err);
    }
  }, []);

  // Fetch summary metrics
  const refreshSummary = useCallback(async () => {
    try {
      const data = await getTrafficSummary();
      setSummary(data);
    } catch (err) {
      console.error('Error refreshing traffic summary:', err);
    }
  }, []);

  // Initial connect and periodic poll
  useEffect(() => {
    const init = async () => {
      try {
        setIsConnecting(true);
        await connectBrowser();
        setIsConnected(true);
      } catch {
        setIsConnected(false);
      } finally {
        setIsConnecting(false);
      }
      await refreshTraffic();
      await refreshSummary();
    };

    init();

    const interval = setInterval(() => {
      refreshTraffic();
      refreshSummary();
    }, 3000);

    return () => clearInterval(interval);
  }, [refreshTraffic, refreshSummary]);

  // Load request details when active filename changes
  const handleInspect = async (filename: string) => {
    setActiveFilename(filename);
    try {
      setIsLoadingDetail(true);
      const detail = await getFileDetail(filename);
      setActiveDetail(detail);
    } catch (err) {
      console.error('Failed to load file details:', err);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleSelectForContext = (filename: string) => {
    setSelectedFilenames((prev) => {
      const next = new Set(prev);
      if (next.has(filename)) {
        next.delete(filename);
      } else {
        next.add(filename);
      }
      return next;
    });
  };

  const handleSelectAllVisible = (filenames: string[]) => {
    setSelectedFilenames((prev) => {
      const next = new Set(prev);
      filenames.forEach((f) => next.add(f));
      return next;
    });
  };

  const handleClearContext = () => {
    setSelectedFilenames(new Set());
  };

  const handleChatAboutRequest = (detail: RequestDetail) => {
    if (activeFilename) {
      setSelectedFilenames((prev) => new Set(prev).add(activeFilename));
    }
    const defaultPrompt = `Analyze this ${detail.method} request to ${detail.url} for security vulnerabilities such as IDOR, authorization bypass, or sensitive data leakage.`;
    handleSendMessage(defaultPrompt);
  };

  const handleConnect = async () => {
    try {
      setIsConnecting(true);
      await connectBrowser();
      setIsConnected(true);
    } catch (err) {
      setIsConnected(false);
      console.error('Browser connection failed:', err);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await closeBrowser();
      setIsConnected(false);
    } catch (err) {
      console.error('Browser disconnect failed:', err);
    }
  };

  const handleNavigate = async (url: string) => {
    try {
      await navigateToUrl(url);
    } catch (err) {
      console.error('Navigation failed:', err);
    }
  };

  const handleClearTraffic = async () => {
    try {
      await clearAllTraffic();
      setItems([]);
      setSelectedFilenames(new Set());
      setActiveFilename(null);
      setActiveDetail(null);
      await refreshSummary();
    } catch (err) {
      console.error('Clear traffic failed:', err);
    }
  };

  const handleSendMessage = async (promptText: string) => {
    if (!promptText.trim() || isAnalyzing) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: promptText,
      timestamp: new Date().toISOString(),
    };

    const assistantMessageId = `ai-${Date.now()}`;
    const initialAssistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      isStreaming: true,
    };

    setChatMessages((prev) => [...prev, userMessage, initialAssistantMessage]);
    setIsAnalyzing(true);

    let accumulatedContent = '';

    await streamAnalyze(
      promptText,
      Array.from(selectedFilenames),
      (chunk) => {
        accumulatedContent += chunk;
        setChatMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, content: accumulatedContent }
              : msg
          )
        );

        // Check for autonomous navigation command
        const navMatch = accumulatedContent.match(/\[\[NAVIGATE:\s*(.*?)\]\]/);
        if (navMatch) {
          const targetUrl = navMatch[1].trim();
          navigateToUrl(targetUrl).catch(console.error);
        }
      },
      () => {
        setIsAnalyzing(false);
        setChatMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, isStreaming: false }
              : msg
          )
        );
      },
      (err) => {
        setIsAnalyzing(false);
        setChatMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? {
                  ...msg,
                  content: accumulatedContent + `\n[Analysis Error: ${err.message}]`,
                  isStreaming: false,
                }
              : msg
          )
        );
      },
      llmConfig
    );
  };

  const highPriorityCount = useMemo(() => {
    return items.filter((i) => i.securityScore >= 80).length;
  }, [items]);

  const uniqueDomainsCount = useMemo(() => {
    if (summary && summary.byDomain) {
      return Object.keys(summary.byDomain).length;
    }
    const domains = new Set<string>();
    items.forEach((i) => {
      try {
        domains.add(new URL(i.url).hostname);
      } catch {}
    });
    return domains.size;
  }, [items, summary]);

  return (
    <div className="flex flex-col h-screen w-screen bg-background overflow-hidden select-none">
      <Header
        isConnected={isConnected}
        isConnecting={isConnecting}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        onNavigate={handleNavigate}
        onClear={handleClearTraffic}
        llmConfig={llmConfig}
        onUpdateLlmConfig={handleUpdateLlmConfig}
      />

      <StatsBar
        total={items.length}
        highPriority={highPriorityCount}
        selectedCount={selectedFilenames.size}
        uniqueDomains={uniqueDomainsCount}
      />

      <div className="flex-1 flex min-h-0 divide-x divide-border">
        {/* Left Column: Intercepted Traffic Stream */}
        <div className="w-[380px] shrink-0 h-full">
          <TrafficTable
            items={items}
            selectedFilenames={selectedFilenames}
            activeFilename={activeFilename}
            onSelectForContext={handleSelectForContext}
            onSelectAllVisible={handleSelectAllVisible}
            onClearContext={handleClearContext}
            onInspect={handleInspect}
            onRefresh={refreshTraffic}
          />
        </div>

        {/* Center Column: Side Panel Request Inspector */}
        <div className="w-[440px] shrink-0 h-full">
          <SidePanel
            detail={activeDetail}
            isLoading={isLoadingDetail}
            onClose={() => {
              setActiveFilename(null);
              setActiveDetail(null);
            }}
            onChatAboutRequest={handleChatAboutRequest}
          />
        </div>

        {/* Right Column: LLM Security Analysis */}
        <div className="flex-1 h-full min-w-0">
          <ChatPanel
            messages={chatMessages}
            selectedFilenames={selectedFilenames}
            isAnalyzing={isAnalyzing}
            onSendMessage={handleSendMessage}
            onClearChat={() => setChatMessages([])}
            onClearContext={handleClearContext}
          />
        </div>
      </div>
    </div>
  );
}
