export interface ApiErrorPayload {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ProtectedMediaSource {
  uri: string;
  headers?: Record<string, string>;
}