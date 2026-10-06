'use client';

import React, { useState } from 'react';
import { RequestDetail, SidePanelTab } from '../types';

interface SidePanelProps {
  detail: RequestDetail | null;
  isLoading: boolean;
  onClose: () => void;
  onChatAboutRequest: (detail: RequestDetail) => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  detail,
  isLoading,
  onClose,
  onChatAboutRequest,
}) => {
  const [activeTab, setActiveTab] = useState<SidePanelTab>('overview');
  const [copiedCurl, setCopiedCurl] = useState(false);

  if (!detail && !isLoading) {
    return (
      <div className="h-full flex items-center justify-center p-6 text-center text-xs text-textMuted border-r border-border bg-background">
        <div>
          <div className="font-semibold text-textPrimary mb-1">Side Panel Inspector</div>
          <div>Click any captured request from the stream to inspect headers, payloads, and start contextual LLM analysis.</div>
        </div>
      </div>
    );
  }

  if (isLoading || !detail) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-textMuted border-r border-border bg-background">
        Loading captured request payload...
      </div>
    );
  }

  const generateCurl = (): string => {
    let curl = `curl -X ${detail.method} "${detail.url}"`;
    if (detail.requestHeaders) {
      for (const [key, val] of Object.entries(detail.requestHeaders)) {
        if (val) curl += ` \\\n  -H "${key}: ${val}"`;
      }
    }
    if (detail.postData) {
      const dataStr =
        typeof detail.postData === 'string'
          ? detail.postData
          : JSON.stringify(detail.postData);
      curl += ` \\\n  --data '${dataStr.replace(/'/g, "'\\''")}'`;
    }
    return curl;
  };

  const handleCopyCurl = async () => {
    const curl = generateCurl();
    await navigator.clipboard.writeText(curl);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const formatJson = (data: any): string => {
    if (!data) return 'None';
    if (typeof data === 'string') {
      try {
        return JSON.stringify(JSON.parse(data), null, 2);
      } catch {
        return data;
      }
    }
    return JSON.stringify(data, null, 2);
  };

  return (
    <div className="h-full flex flex-col bg-surface border-r border-border">
      {/* Side panel header & action bar */}
      <div className="p-3 border-b border-border flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-xs px-1.5 py-0.5 rounded bg-surfaceHover border border-border">
              {detail.method}
            </span>
            <span className="text-xs font-mono font-semibold text-textPrimary">
              {detail.status || '---'}
            </span>
            <span className="text-xs text-textMuted font-mono truncate" title={detail.url}>
              {detail.url}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onChatAboutRequest(detail)}
            className="text-xs px-2.5 py-1 rounded bg-accentGreen text-background font-semibold hover:opacity-90 transition-opacity"
            title="Chat directly about this request with LLM (no copy-pasting)"
          >
            Chat with LLM
          </button>

          <button
            onClick={handleCopyCurl}
            className="text-xs px-2 py-1 rounded bg-surfaceHover border border-border text-textPrimary hover:bg-border transition-colors font-mono"
            title="Copy reproducible cURL command"
          >
            {copiedCurl ? 'Copied' : 'cURL'}
          </button>

          <button
            onClick={onClose}
            className="text-xs px-2 py-1 rounded text-textMuted hover:text-textPrimary hover:bg-surfaceHover transition-colors"
            title="Close inspector"
          >
            Close
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-border bg-background text-xs">
        {(['overview', 'headers', 'body', 'response', 'raw'] as SidePanelTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 capitalize transition-colors ${
              activeTab === tab
                ? 'text-accentBlue border-b-2 border-accentBlue bg-surface'
                : 'text-textMuted hover:text-textPrimary'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Inspector tab content */}
      <div className="flex-1 overflow-y-auto p-4 text-xs font-mono">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="bg-background border border-border rounded p-3 space-y-2">
              <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold">
                Request Summary
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-textMuted">URL:</span>
                  <div className="text-textPrimary break-all">{detail.url}</div>
                </div>
                <div>
                  <span className="text-textMuted">Method:</span>
                  <div className="text-textPrimary">{detail.method}</div>
                </div>
                <div>
                  <span className="text-textMuted">Status:</span>
                  <div className="text-textPrimary">{detail.status}</div>
                </div>
                <div>
                  <span className="text-textMuted">Category:</span>
                  <div className="text-textPrimary">{detail.category}</div>
                </div>
                <div>
                  <span className="text-textMuted">Content-Type:</span>
                  <div className="text-textPrimary">{detail.contentType || 'unknown'}</div>
                </div>
                <div>
                  <span className="text-textMuted">Response Size:</span>
                  <div className="text-textPrimary">{detail.responseSize} bytes</div>
                </div>
                <div>
                  <span className="text-textMuted">Captured At:</span>
                  <div className="text-textPrimary">{new Date(detail.timestamp).toLocaleString()}</div>
                </div>
                <div>
                  <span className="text-textMuted">Deduplication Hash:</span>
                  <div className="text-textPrimary">{detail.hash}</div>
                </div>
              </div>
            </div>

            {detail.requestHeaders && Object.keys(detail.requestHeaders).length > 0 && (
              <div className="bg-background border border-border rounded p-3 space-y-2">
                <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold">
                  Security-Relevant Headers
                </div>
                <div className="space-y-1">
                  {Object.entries(detail.requestHeaders).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-accentBlue">{k}:</span>
                      <span className="text-textPrimary break-all">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="space-y-4">
            <div className="bg-background border border-border rounded p-3 space-y-2">
              <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold">
                Request Headers
              </div>
              {detail.requestHeaders && Object.keys(detail.requestHeaders).length > 0 ? (
                Object.entries(detail.requestHeaders).map(([k, v]) => (
                  <div key={k} className="flex gap-2 text-[11px]">
                    <span className="text-accentBlue">{k}:</span>
                    <span className="text-textPrimary break-all">{v}</span>
                  </div>
                ))
              ) : (
                <div className="text-textMuted">No request headers captured</div>
              )}
            </div>

            <div className="bg-background border border-border rounded p-3 space-y-2">
              <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold">
                Response Headers
              </div>
              {detail.responseHeaders && Object.keys(detail.responseHeaders).length > 0 ? (
                Object.entries(detail.responseHeaders).map(([k, v]) => (
                  <div key={k} className="flex gap-2 text-[11px]">
                    <span className="text-accentGreen">{k}:</span>
                    <span className="text-textPrimary break-all">{v}</span>
                  </div>
                ))
              ) : (
                <div className="text-textMuted">No response headers captured</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'body' && (
          <div className="bg-background border border-border rounded p-3">
            <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold mb-2">
              Request Payload
            </div>
            {detail.postData ? (
              <pre className="text-textPrimary overflow-x-auto text-[11px] leading-relaxed">
                {formatJson(detail.postData)}
              </pre>
            ) : (
              <div className="text-textMuted">No request body (e.g. GET request)</div>
            )}
          </div>
        )}

        {activeTab === 'response' && (
          <div className="bg-background border border-border rounded p-3">
            <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold mb-2">
              Response Body (Sanitized & Truncated)
            </div>
            {detail.responseBody ? (
              <pre className="text-textPrimary overflow-x-auto text-[11px] leading-relaxed">
                {formatJson(detail.responseBody)}
              </pre>
            ) : (
              <div className="text-textMuted">No response body captured</div>
            )}
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="bg-background border border-border rounded p-3">
            <div className="text-textMuted text-[11px] uppercase tracking-wider font-semibold mb-2">
              Structured JSON Disk Capture
            </div>
            <pre className="text-textPrimary overflow-x-auto text-[11px] leading-relaxed">
              {JSON.stringify(detail, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
