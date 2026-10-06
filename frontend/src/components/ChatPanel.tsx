'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';

interface ChatPanelProps {
  messages: ChatMessage[];
  selectedFilenames: Set<string>;
  isAnalyzing: boolean;
  onSendMessage: (prompt: string) => Promise<void>;
  onClearChat: () => void;
  onClearContext: () => void;
}

const QUICK_PROMPTS = [
  'Analyze for IDOR and parameter tampering',
  'Check authentication headers and token handling',
  'Inspect response payloads for sensitive data leakage',
  'Identify potential injection vectors (SQLi, NoSQL, SSTI)',
  'Verify access control and privilege escalation risk',
];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  selectedFilenames,
  isAnalyzing,
  onSendMessage,
  onClearChat,
  onClearContext,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isAnalyzing) return;
    const promptToSend = input.trim();
    setInput('');
    await onSendMessage(promptToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (input.trim() && !isAnalyzing) {
        const promptToSend = input.trim();
        setInput('');
        onSendMessage(promptToSend);
      }
    }
  };

  const renderContent = (content: string) => {
    // Check for [[NAVIGATE: url]]
    const navMatch = content.match(/\[\[NAVIGATE:\s*(.*?)\]\]/);
    let displayContent = content;
    if (navMatch) {
      displayContent = content.replace(
        navMatch[0],
        `[Autonomous Navigation Triggered: ${navMatch[1]}]`
      );
    }

    return (
      <div className="whitespace-pre-wrap font-sans text-xs leading-relaxed break-words space-y-2">
        {displayContent}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-surface">
      {/* Panel header */}
      <div className="p-3 border-b border-border flex items-center justify-between">
        <div>
          <div className="font-semibold text-xs text-textPrimary tracking-tight uppercase">
            Mistral LLM Security Analysis
          </div>
          <div className="text-[11px] text-textMuted font-mono">
            {selectedFilenames.size > 0
              ? `${selectedFilenames.size} request(s) selected in prompt context`
              : 'Auto-selecting high-scoring security requests'}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedFilenames.size > 0 && (
            <button
              onClick={onClearContext}
              className="text-[11px] px-2 py-0.5 rounded bg-surfaceHover border border-border text-textMuted hover:text-textPrimary"
              title="Clear attached request context"
            >
              Reset Context
            </button>
          )}
          <button
            onClick={onClearChat}
            className="text-[11px] px-2 py-0.5 rounded bg-surfaceHover border border-border text-textMuted hover:text-textPrimary"
            title="Clear chat history"
          >
            Clear History
          </button>
        </div>
      </div>

      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-xs text-textMuted p-6">
            <div className="font-semibold text-textPrimary mb-1">
              Context-Aware Security Assistant
            </div>
            <div className="max-w-xs mb-4">
              Click any captured HTTP request from the side panel to immediately load it into context, or select a preset prompt below.
            </div>
            <div className="w-full space-y-1.5 text-left">
              {QUICK_PROMPTS.slice(0, 3).map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => onSendMessage(prompt)}
                  className="w-full text-left p-2 rounded bg-background hover:bg-surfaceHover border border-border text-[11px] text-textPrimary transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-3 rounded text-xs border ${
                msg.role === 'user'
                  ? 'bg-accentBlue/10 border-accentBlue/20 text-textPrimary ml-6'
                  : 'bg-background border-border text-textPrimary mr-2'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5 text-[10px] text-textMuted font-mono uppercase">
                <span>{msg.role === 'user' ? 'Bug Hunter' : 'Mistral AI'}</span>
                <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
              </div>
              {renderContent(msg.content)}
              {msg.isStreaming && (
                <div className="text-[10px] text-accentBlue font-mono mt-1 animate-pulse">
                  Streaming analysis tokens...
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick vulnerability templates */}
      <div className="px-3 py-2 border-t border-border bg-background flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            disabled={isAnalyzing}
            onClick={() => onSendMessage(prompt)}
            className="text-[10px] px-2 py-0.5 rounded-full bg-surface border border-border text-textMuted hover:text-textPrimary hover:bg-surfaceHover transition-colors disabled:opacity-50"
          >
            {prompt.split(' ')[2] || prompt.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Input area */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-border bg-surface flex flex-col gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask LLM about selected requests... (Ctrl+Enter to send)"
          rows={3}
          disabled={isAnalyzing}
          className="w-full bg-background border border-border rounded p-2.5 text-xs text-textPrimary placeholder-textMuted focus:outline-none focus:border-accentBlue resize-none disabled:opacity-50 font-mono"
        />

        <div className="flex items-center justify-between">
          <span className="text-[10px] text-textMuted font-mono">
            Ctrl + Enter to send
          </span>
          <button
            type="submit"
            disabled={!input.trim() || isAnalyzing}
            className="text-xs px-3 py-1.5 rounded bg-accentGreen text-background font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isAnalyzing ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>
      </form>
    </div>
  );
};
