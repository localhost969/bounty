'use client';

import React, { useState } from 'react';
import { LlmConfig } from '../types';

interface HeaderProps {
  isConnected: boolean;
  isConnecting: boolean;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  onNavigate: (url: string) => Promise<void>;
  onClear: () => Promise<void>;
  llmConfig: LlmConfig;
  onUpdateLlmConfig: (config: LlmConfig) => void;
}

export const Header: React.FC<HeaderProps> = ({
  isConnected,
  isConnecting,
  onConnect,
  onDisconnect,
  onNavigate,
  onClear,
  llmConfig,
  onUpdateLlmConfig,
}) => {
  const [url, setUrl] = useState('');
  const [navigating, setNavigating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [tempApiBase, setTempApiBase] = useState(llmConfig.apiBase || '');
  const [tempApiKey, setTempApiKey] = useState(llmConfig.apiKey || '');
  const [tempModel, setTempModel] = useState(llmConfig.model || '');

  const handleNavigateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    try {
      setNavigating(true);
      await onNavigate(url.trim());
    } finally {
      setNavigating(false);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateLlmConfig({
      apiBase: tempApiBase.trim(),
      apiKey: tempApiKey.trim(),
      model: tempModel.trim(),
    });
    setShowSettings(false);
  };

  const handleResetSettings = () => {
    setTempApiBase('');
    setTempApiKey('');
    setTempModel('');
    onUpdateLlmConfig({});
    setShowSettings(false);
  };

  return (
    <>
      <header className="h-14 border-b border-border bg-surface px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-textPrimary tracking-tight text-sm uppercase">
            Bounty AI
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-surfaceHover text-textMuted border border-border">
            Capture Pipeline
          </span>
        </div>

        <form onSubmit={handleNavigateSubmit} className="flex-1 max-w-xl flex items-center gap-2">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter target URL to intercept (e.g. https://target.app/login)..."
            className="flex-1 bg-background border border-border rounded px-3 py-1.5 text-xs text-textPrimary placeholder-textMuted focus:outline-none focus:border-accentBlue"
          />
          <button
            type="submit"
            disabled={navigating}
            className="bg-surfaceHover hover:bg-border text-textPrimary text-xs px-3 py-1.5 rounded transition-colors disabled:opacity-50"
          >
            {navigating ? 'Navigating...' : 'Navigate'}
          </button>
        </form>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 mr-1">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-accentGreen' : isConnecting ? 'bg-accentYellow' : 'bg-accentRed'
              }`}
            />
            <span className="text-xs text-textMuted font-mono">
              {isConnected ? 'Connected' : isConnecting ? 'Connecting' : 'Disconnected'}
            </span>
          </div>

          {isConnected ? (
            <button
              onClick={onDisconnect}
              className="text-xs px-2.5 py-1 rounded bg-background border border-border text-accentRed hover:bg-surfaceHover transition-colors"
            >
              Disconnect
            </button>
          ) : (
            <button
              onClick={onConnect}
              disabled={isConnecting}
              className="text-xs px-2.5 py-1 rounded bg-accentGreen text-background font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isConnecting ? 'Connecting...' : 'Connect'}
            </button>
          )}

          <button
            onClick={() => {
              setTempApiBase(llmConfig.apiBase || '');
              setTempApiKey(llmConfig.apiKey || '');
              setTempModel(llmConfig.model || '');
              setShowSettings(true);
            }}
            className="text-xs px-2.5 py-1 rounded bg-background border border-border text-textMuted hover:text-textPrimary hover:bg-surfaceHover transition-colors"
            title="Configure LLM API Base and Key"
          >
            API Settings
          </button>

          <button
            onClick={onClear}
            className="text-xs px-2.5 py-1 rounded bg-background border border-border text-textMuted hover:text-textPrimary hover:bg-surfaceHover transition-colors"
          >
            Clear
          </button>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-semibold text-textPrimary uppercase tracking-tight">
                  LLM API Configuration
                </h3>
                <p className="text-[11px] text-textMuted mt-0.5">
                  Set a custom API base and key or leave empty to use server defaults.
                </p>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="text-textMuted hover:text-textPrimary text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-textPrimary mb-1">
                  Custom API Base URL
                </label>
                <input
                  type="text"
                  value={tempApiBase}
                  onChange={(e) => setTempApiBase(e.target.value)}
                  placeholder="https://api.mistral.ai/v1 (default)"
                  className="w-full bg-background border border-border rounded px-3 py-1.5 text-textPrimary placeholder-textMuted focus:outline-none focus:border-accentBlue font-mono"
                />
                <span className="text-[10px] text-textMuted">
                  Supports Mistral endpoints, proxies, or OpenAI-compatible base URLs.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-textPrimary mb-1">
                  Custom API Key
                </label>
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="Leave empty to use server MISTRAL_API_KEY"
                  className="w-full bg-background border border-border rounded px-3 py-1.5 text-textPrimary placeholder-textMuted focus:outline-none focus:border-accentBlue font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-textPrimary mb-1">
                  Model Identifier
                </label>
                <input
                  type="text"
                  value={tempModel}
                  onChange={(e) => setTempModel(e.target.value)}
                  placeholder="mistral-large-latest (default)"
                  className="w-full bg-background border border-border rounded px-3 py-1.5 text-textPrimary placeholder-textMuted focus:outline-none focus:border-accentBlue font-mono"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="text-[11px] text-textMuted hover:text-accentRed transition-colors"
                >
                  Reset to Defaults
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="px-3 py-1.5 rounded bg-background border border-border text-textMuted hover:text-textPrimary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-accentGreen text-background font-semibold hover:opacity-90"
                  >
                    Save Config
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
