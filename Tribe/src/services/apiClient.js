import { getRefreshToken, getToken, updateStoredTokens } from "../utils/tokenStorage.js";

// خالی = درخواست‌ها از طریق پروکسی Vite (vite.config.js) به بک‌اند می‌روند
// Paths already start with /api, so a trailing slash or /api is trimmed (no /api/api).
export const BASE_URL = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "").replace(/\/api$/, "");

// احراز هویت JWT در بک‌اند با هدر Bearer کار می‌کند
const AUTH_SCHEME = "Bearer";

export class ApiError extends Error {
  constructor(status, data) {
    super("API error");
    this.status = status; // 0 یعنی خطای شبکه
    this.data = data;
  }
}

// AuthProvider این تابع را تنظیم می‌کند تا با خطای ۴۰۱ کاربر خارج شود
let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

let refreshPromise = null;
async function tryRefreshAccessToken() {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/users/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.access) return null;
      updateStoredTokens({ token: data.access, refresh: data.refresh || refresh });
      return data.access;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function request(path, { method = "GET", body, auth = true, _retried = false } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = isFormData ? {} : { "Content-Type": "application/json" };
  const token = getToken();
  if (auth && token) headers.Authorization = `${AUTH_SCHEME} ${token}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, null);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* پاسخ بدون بدنه */
  }

  if (!res.ok) {
    if (res.status === 401 && auth && token !== "mock-token" && !_retried) {
      const nextToken = await tryRefreshAccessToken();
      if (nextToken) {
        return request(path, { method, body, auth, _retried: true });
      }
      if (unauthorizedHandler) unauthorizedHandler();
    } else if (res.status === 401 && auth && unauthorizedHandler && token !== "mock-token") {
      unauthorizedHandler();
    }
    throw new ApiError(res.status, data);
  }
  return data;
}
