const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "/api";

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function getAdminToken(): string | null {
  return localStorage.getItem("ms_admin_token");
}

export function setAdminToken(token: string | null): void {
  if (token) {
    localStorage.setItem("ms_admin_token", token);
  } else {
    localStorage.removeItem("ms_admin_token");
    localStorage.removeItem("ms_admin_user");
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, skipAuth = false, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (!skipAuth) {
    const token = getAdminToken();
    if (token) reqHeaders.set("Authorization", `Bearer ${token}`);
  }

  let finalBody: BodyInit | undefined;
  if (body instanceof FormData) {
    finalBody = body;
  } else if (body !== undefined) {
    reqHeaders.set("Content-Type", "application/json");
    finalBody = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: reqHeaders,
    body: finalBody,
  });

  if (response.status === 401 && !skipAuth) {
    setAdminToken(null);
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const data: unknown = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => "");

  if (!response.ok) {
    const msg =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed (${response.status})`;
    throw new ApiError(msg, response.status, data);
  }

  return data as T;
}

export async function fetchMediaBlobUrl(mediaId: string): Promise<string> {
  const token = getAdminToken();
  const response = await fetch(`${API_BASE}/media/object/${encodeURIComponent(mediaId)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new ApiError("Failed to load media", response.status);
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}