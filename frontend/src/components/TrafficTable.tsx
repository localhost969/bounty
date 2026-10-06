'use client';

import React, { useState, useMemo } from 'react';
import { CapturedRequestItem } from '../types';

interface TrafficTableProps {
  items: CapturedRequestItem[];
  selectedFilenames: Set<string>;
  activeFilename: string | null;
  onSelectForContext: (filename: string) => void;
  onSelectAllVisible: (filenames: string[]) => void;
  onClearContext: () => void;
  onInspect: (filename: string) => void;
  onRefresh: () => void;
}

export const TrafficTable: React.FC<TrafficTableProps> = ({
  items,
  selectedFilenames,
  activeFilename,
  onSelectForContext,
  onSelectAllVisible,
  onClearContext,
  onInspect,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyHighPriority, setOnlyHighPriority] = useState<boolean>(false);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !search ||
        item.url.toLowerCase().includes(search.toLowerCase()) ||
        item.method.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;

      const matchesPriority = !onlyHighPriority || item.securityScore >= 80;

      return matchesSearch && matchesCategory && matchesPriority;
    });
  }, [items, search, selectedCategory, onlyHighPriority]);

  const getMethodBadgeClass = (method: string) => {
    switch (method.toUpperCase()) {
      case 'GET':
        return 'text-accentBlue bg-accentBlue/10 border-accentBlue/30';
      case 'POST':
        return 'text-accentGreen bg-accentGreen/10 border-accentGreen/30';
      case 'PUT':
        return 'text-accentYellow bg-accentYellow/10 border-accentYellow/30';
      case 'DELETE':
        return 'text-accentRed bg-accentRed/10 border-accentRed/30';
      case 'PATCH':
        return 'text-accentPurple bg-accentPurple/10 border-accentPurple/30';
      default:
        return 'text-textMuted bg-surfaceHover border-border';
    }
  };

  const getStatusClass = (status: number) => {
    if (status >= 200 && status < 300) return 'text-accentGreen';
    if (status >= 300 && status < 400) return 'text-accentBlue';
    if (status >= 400 && status < 500) return 'text-accentYellow';
    if (status >= 500) return 'text-accentRed';
    return 'text-textMuted';
  };

  const formatUrlDisplay = (rawUrl: string) => {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.pathname}${parsed.search}`;
    } catch {
      return rawUrl;
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface border-r border-border">
      {/* Controls & Filter bar */}
      <div className="p-3 border-b border-border space-y-2">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by endpoint or method..."
            className="flex-1 bg-background border border-border rounded px-2.5 py-1 text-xs text-textPrimary placeholder-textMuted focus:outline-none focus:border-accentBlue"
          />
          <button
            onClick={onRefresh}
            className="text-xs px-2 py-1 bg-surfaceHover border border-border rounded text-textMuted hover:text-textPrimary"
            title="Refresh captured list"
          >
            Refresh
          </button>
        </div>

        <div className="flex items-center justify-between text-xs gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-background border border-border rounded px-2 py-1 text-xs text-textPrimary focus:outline-none focus:border-accentBlue"
          >
            <option value="all">All Categories</option>
            <option value="auth">Auth & Session</option>
            <option value="api">API Endpoints</option>
            <option value="user">User Context</option>
            <option value="admin">Admin & Config</option>
            <option value="data">Data & Query</option>
            <option value="payment">Payment & Billing</option>
          </select>

          <label className="flex items-center gap-1.5 cursor-pointer text-textMuted hover:text-textPrimary">
            <input
              type="checkbox"
              checked={onlyHighPriority}
              onChange={(e) => setOnlyHighPriority(e.target.checked)}
              className="rounded border-border"
            />
            <span>High Risk Only</span>
          </label>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onSelectAllVisible(filteredItems.map((i) => i.filename))}
              className="text-[11px] px-2 py-0.5 rounded bg-surfaceHover border border-border text-textMuted hover:text-textPrimary"
            >
              Select All
            </button>
            <button
              onClick={onClearContext}
              className="text-[11px] px-2 py-0.5 rounded bg-surfaceHover border border-border text-textMuted hover:text-textPrimary"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Traffic items list */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/40">
        {filteredItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-textMuted">
            {items.length === 0
              ? 'No HTTP traffic intercepted yet. Launch browser and navigate to target.'
              : 'No requests matched the current filter.'}
          </div>
        ) : (
          filteredItems.map((item) => {
            const isContextSelected = selectedFilenames.has(item.filename);
            const isInspecting = activeFilename === item.filename;

            return (
              <div
                key={item.filename}
                onClick={() => onInspect(item.filename)}
                className={`p-2.5 text-xs cursor-pointer transition-colors flex items-start gap-2.5 ${
                  isInspecting
                    ? 'bg-surfaceHover border-l-2 border-accentBlue'
                    : 'hover:bg-surfaceHover/50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isContextSelected}
                  onChange={(e) => {
                    e.stopPropagation();
                    onSelectForContext(item.filename);
                  }}
                  className="mt-0.5 rounded border-border"
                  title="Include in LLM prompt context"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${getMethodBadgeClass(
                        item.method
                      )}`}
                    >
                      {item.method}
                    </span>

                    <span className={`font-mono text-[11px] font-medium ${getStatusClass(item.status)}`}>
                      {item.status || '---'}
                    </span>

                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-background border border-border text-textMuted">
                      {item.category || 'other'}
                    </span>

                    {item.securityScore >= 80 && (
                      <span className="ml-auto text-[10px] px-1.5 py-0.2 rounded bg-accentRed/10 text-accentRed border border-accentRed/20 font-mono">
                        Score {item.securityScore}
                      </span>
                    )}
                  </div>

                  <div className="font-mono text-textPrimary text-[11px] truncate" title={item.url}>
                    {formatUrlDisplay(item.url)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
