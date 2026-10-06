export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';

export type PriorityLevel = 'high' | 'medium' | 'low';

export type SecurityCategory = 
  | 'auth'
  | 'api'
  | 'user'
  | 'admin'
  | 'data'
  | 'payment'
  | 'upload'
  | 'webhook'
  | 'mutation'
  | 'delete'
  | 'other';

export interface CapturedRequestItem {
  filename: string;
  url: string;
  method: HttpMethod | string;
  status: number;
  category: SecurityCategory | string;
  securityScore: number;
  priority?: PriorityLevel;
  contentType: string;
  responseSize: number;
  timestamp: string;
  mtime?: string;
}

export interface RequestDetail {
  url: string;
  method: string;
  status: number;
  contentType: string;
  responseSize: number;
  category: string;
  priority: PriorityLevel;
  hash: string;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  postData: string | object | null;
  responseBody: string | object | null;
  timestamp: string;
  resourceType: string;
  securityScore?: number;
  _filename?: string;
}

export interface TrafficSummary {
  totalRequests: number;
  byCategory: Record<string, number>;
  byMethod: Record<string, number>;
  byDomain: Record<string, number>;
  highSecurityScore: CapturedRequestItem[];
  recentRequests: CapturedRequestItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isStreaming?: boolean;
}

export interface LlmConfig {
  apiBase?: string;
  apiKey?: string;
  model?: string;
}

export type SidePanelTab = 'overview' | 'headers' | 'body' | 'response' | 'raw';
