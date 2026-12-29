import { API_BASE_URL } from "../constants/config";

type TokenGetter = () => string | null | Promise<string | null>;

let inMemoryToken: string | null = null;
let externalTokenGetter: TokenGetter | null = null;

export function configureAuthTokenGetter(getter: TokenGetter): void {
  externalTokenGetter = getter;
}

export function setApiAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export async function getApiAuthToken(): Promise<string | null> {
  if (inMemoryToken) return inMemoryToken;
  if (externalTokenGetter) return await externalTokenGetter();
  return null;
}

export class MobileApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "MobileApiError";
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
}

export async function mobileRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, skipAuth = false, headers, ...rest } = options;
  const reqHeaders: Record<string, string> = {
    ...(headers as Record<string, string> | undefined),
  };

  if (!skipAuth) {
    const token = await getApiAuthToken();
    if (token) reqHeaders.Authorization = `Bearer ${token}`;
  }

  let finalBody: BodyInit | undefined;
  if (body instanceof FormData) {
    // Let fetch set the multipart boundary automatically
    finalBody = body;
  } else if (body !== undefined) {
    reqHeaders["Content-Type"] = "application/json";
    finalBody = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: reqHeaders,
    body: finalBody,
  });

  if (response.status === 204) return undefined as T;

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
    throw new MobileApiError(msg, response.status, data);
  }

  return data as T;
}

export function getProtectedMediaSource(mediaId: string, token: string | null) {
  return {
    uri: `${API_BASE_URL}/media/object/${encodeURIComponent(mediaId)}`,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  };
}