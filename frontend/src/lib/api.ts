import { CapturedRequestItem, RequestDetail, TrafficSummary } from '../types';

const API_BASE = '/api';

export async function getCapturedFiles(): Promise<CapturedRequestItem[]> {
  const res = await fetch(`${API_BASE}/files`);
  if (!res.ok) throw new Error(`Failed to fetch captured files: ${res.statusText}`);
  const data = await res.json();
  return data.files || [];
}

export async function getFileDetail(filename: string): Promise<RequestDetail> {
  const res = await fetch(`${API_BASE}/file/${encodeURIComponent(filename)}`);
  if (!res.ok) throw new Error(`Failed to fetch request detail: ${res.statusText}`);
  return res.json();
}

export async function getTrafficSummary(): Promise<TrafficSummary> {
  const res = await fetch(`${API_BASE}/summary`);
  if (!res.ok) throw new Error(`Failed to fetch summary: ${res.statusText}`);
  return res.json();
}

export async function clearAllTraffic(): Promise<{ status: string; count: number }> {
  const res = await fetch(`${API_BASE}/clear`, { method: 'POST' });
  if (!res.ok) throw new Error(`Failed to clear traffic: ${res.statusText}`);
  return res.json();
}

export async function launchBrowser(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/launch`, { method: 'POST' });
  if (!res.ok) throw new Error(`Failed to launch browser: ${res.statusText}`);
  return res.json();
}

export async function connectBrowser(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/connect`, { method: 'POST' });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

export async function closeBrowser(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/close`, { method: 'POST' });
  if (!res.ok) throw new Error(`Failed to close browser: ${res.statusText}`);
  return res.json();
}

export async function navigateToUrl(url: string): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/navigate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) throw new Error(`Failed to navigate: ${res.statusText}`);
  return res.json();
}

export async function streamAnalyze(
  prompt: string,
  files: string[],
  onChunk: (chunk: string) => void,
  onComplete: () => void,
  onError: (err: Error) => void,
  config?: import('../types').LlmConfig
): Promise<void> {
  try {
    const res = await fetch(`${API_BASE}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        files,
        apiKey: config?.apiKey?.trim() || undefined,
        apiBase: config?.apiBase?.trim() || undefined,
        model: config?.model?.trim() || undefined,
      }),
    });

    if (!res.ok || !res.body) {
      throw new Error(`Analysis failed with HTTP status ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      onChunk(chunk);
    }

    onComplete();
  } catch (err: any) {
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}
