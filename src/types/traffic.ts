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

export interface SecurityHeaders {
  [key: string]: string | undefined;
}

export interface CapturedRequest {
  url: string;
  method: HttpMethod | string;
  status: number;
  contentType: string;
  responseSize: number;
  category: SecurityCategory | string;
  priority: PriorityLevel;
  hash: string;
  requestHeaders: SecurityHeaders;
  responseHeaders: SecurityHeaders;
  postData: string | object | null;
  responseBody: string | object | null;
  timestamp: string;
  resourceType: string;
  securityScore?: number;
  _filename?: string;
}

export interface RequestSummary {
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
  mtime: Date;
}

export interface TrafficInsights {
  totalRequests: number;
  byCategory: Record<string, number>;
  byMethod: Record<string, number>;
  byDomain: Record<string, number>;
  highSecurityScore: RequestSummary[];
  recentRequests: RequestSummary[];
}

export interface BuildContextOptions {
  maxTokens?: number;
  includeResponses?: boolean;
  prioritizeQuery?: boolean;
}

export interface ContextBuildResult {
  context: string;
  summary: {
    total: number;
    included: number;
    categories: Record<string, number>;
  };
  tokenEstimate: number;
}

export interface AnalyzePayload {
  prompt: string;
  files?: string[];
}

export interface NavigatePayload {
  url: string;
}
