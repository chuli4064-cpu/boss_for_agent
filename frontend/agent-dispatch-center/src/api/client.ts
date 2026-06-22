declare global {
  interface Window {
    __AGENT_PLATFORM_API_BASE__?: string;
  }
}

const DEFAULT_API_BASE_URL = "http://localhost:8000/api";
const DEFAULT_TIMEOUT_MS = 12000;

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  window.__AGENT_PLATFORM_API_BASE__ ||
  DEFAULT_API_BASE_URL
).replace(/\/$/, "");

// mock 静默降级：仅在显式开启时生效；未显式配置时，生产构建默认关闭、开发默认开启，
// 避免线上后端抖动时悄悄切到本地假数据误导用户。
const rawMockFlag = import.meta.env.VITE_ENABLE_MOCK_FALLBACK;
export const ENABLE_MOCK_FALLBACK =
  rawMockFlag === undefined ? !import.meta.env.PROD : String(rawMockFlag) === "true";

const TOKEN_STORAGE_KEY = "adc.auth.token";

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string) {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    /* localStorage 不可用时忽略 */
  }
}

export function clearAuthToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* 忽略 */
  }
}

/** 登录态失效时触发，供 AuthContext 监听以跳转登录页。 */
export const AUTH_UNAUTHORIZED_EVENT = "adc:unauthorized";

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export async function get<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  return request<T>(url, { method: "GET" }, timeoutMs);
}

export async function post<T>(url: string, body?: unknown, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  return request<T>(
    url,
    {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    timeoutMs,
  );
}

export async function put<T>(url: string, body?: unknown, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  return request<T>(
    url,
    {
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    timeoutMs,
  );
}

export async function patch<T>(url: string, body?: unknown, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  return request<T>(
    url,
    {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    timeoutMs,
  );
}

export async function del<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  return request<T>(url, { method: "DELETE" }, timeoutMs);
}

export async function withMockFallback<T>(request: Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (ENABLE_MOCK_FALLBACK) {
      return fallback();
    }
    throw error;
  }
}

async function request<T>(url: string, init: RequestInit, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  const token = getAuthToken();
  try {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) {
        clearAuthToken();
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      }
      throw new ApiError(readErrorMessage(payload, response.status), response.status, payload);
    }
    return payload as T;
  } catch (caught) {
    if (caught instanceof DOMException && caught.name === "AbortError") {
      throw new ApiError("请求超时，请检查后端服务或网络连接", 0, {});
    }
    throw caught;
  } finally {
    window.clearTimeout(timeout);
  }
}

function readErrorMessage(payload: unknown, status: number) {
  if (payload && typeof payload === "object" && "error" in payload) {
    return String((payload as { error: unknown }).error);
  }
  if (payload && typeof payload === "object" && "message" in payload) {
    return String((payload as { message: unknown }).message);
  }
  return `请求失败：${status}`;
}
