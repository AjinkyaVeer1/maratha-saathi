import axios from "axios";

export const ADMIN_TOKEN_KEY = "ms_admin_token";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8787/api";

let onUnauthorized: (() => void) | null = null;

export function configureUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export function setAdminToken(token: string | null) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem("ms_admin_user");
    localStorage.removeItem("ms_admin_email");
    localStorage.removeItem("ms_admin_name");
    localStorage.removeItem("ms_admin_role");
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url ?? "");

    if (status === 401 && !requestUrl.includes("/auth/admin/login")) {
      setAdminToken(null);
      onUnauthorized?.();
    }

    return Promise.reject(error);
  }
);

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { method = "GET", body, skipAuth = false } = options;
  const headers: Record<string, string> = {};

  if (skipAuth) {
    headers.Authorization = "";
  }

  const response = await apiClient.request<T>({
    url: path,
    method,
    data: body,
    headers,
  });

  return response.data;
}

export async function fetchMediaBlobUrl(mediaId: string): Promise<string> {
  const response = await apiClient.get<Blob>(
    `/admin/media/${encodeURIComponent(mediaId)}`,
    { responseType: "blob" }
  );
  return URL.createObjectURL(response.data);
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string } | undefined;
    if (typeof data?.error === "string" && data.error.trim()) {
      return data.error;
    }
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}