
import {
  getAccessToken,
  getRefreshToken,
  getSessionScope,
  saveTokens,
  clearStored,
} from "../utils/tokenStorage.js";

export const BASE_URL = (import.meta.env.VITE_API_URL ?? "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const AUTH_SCHEME = "Bearer";
const REFRESH_PATH = "/api/users/token/refresh/";
const REFRESH_LOCK = "tribe-auth-refresh";
const REFRESH_TIMEOUT = 15000;

export class ApiError extends Error {
  constructor(status, data) {
    super(
      data?.detail ||
      data?.message ||
      "API error"
    );

    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let sessionExpiredHandler = null;
let refreshPromise = null;

export function setUnauthorizedHandler(fn) {
  sessionExpiredHandler = fn;
}

function sessionChangedError() {
  return new ApiError(409, {
    detail: "Authentication session has changed.",
  });
}

function assertSession(expectedScope) {
  if (getSessionScope() !== expectedScope) {
    throw sessionChangedError();
  }
}

function expireSession(
  expectedScope,
  expectedRefresh
) {
  if (
    !expectedScope ||
    getSessionScope() !== expectedScope ||
    getRefreshToken() !== expectedRefresh
  ) {
    return;
  }

  clearStored();
  sessionExpiredHandler?.();
}

function assertNotAborted(signal) {
  if (signal?.aborted) {
    throw new DOMException(
      "Request aborted.",
      "AbortError"
    );
  }
}

async function refreshAccessToken(
  tokenUsed,
  expectedScope
) {
  const executeRefresh = async () => {
    assertSession(expectedScope);

    const currentAccess = getAccessToken();
    const refresh = getRefreshToken();

    // درخواست دیگری قبلاً توکن را تمدید کرده است.
    if (
      currentAccess &&
      currentAccess !== tokenUsed &&
      refresh
    ) {
      return currentAccess;
    }

    if (!refresh) {
      expireSession(expectedScope, refresh);

      throw new ApiError(401, {
        detail: "Refresh token is missing.",
      });
    }

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REFRESH_TIMEOUT
    );

    let response;
    let data = null;

    try {
      response = await fetch(
        `${BASE_URL}${REFRESH_PATH}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refresh }),
          signal: controller.signal,
        }
      );

      try {
        data = await response.json();
      } catch (error) {
        if (error?.name === "AbortError") {
          throw error;
        }
      }
    } catch (error) {
      // خطای شبکه یا Timeout نباید نشست را پاک کند.
      throw new ApiError(0, {
        detail:
          error?.name === "AbortError"
            ? "Token refresh timed out."
            : "Network connection failed.",
      });
    } finally {
      clearTimeout(timeout);
    }

    assertSession(expectedScope);

    // اگر توکن در این فاصله تغییر کرده است،
    // پاسخ قدیمی نباید نشست جدید را بازنویسی کند.
    if (getRefreshToken() !== refresh) {
      const latestAccess = getAccessToken();

      if (
        latestAccess &&
        latestAccess !== tokenUsed
      ) {
        return latestAccess;
      }

      throw sessionChangedError();
    }

    if (!response.ok) {
      if ([400, 401, 403].includes(response.status)) {
        expireSession(expectedScope, refresh);
      }

      throw new ApiError(
        response.status,
        data
      );
    }

    if (!data?.access || !data?.refresh) {
      throw new ApiError(502, {
        detail: "Invalid token response.",
      });
    }

    // ذخیره جفت توکن و اطلاع‌رسانی به AuthProvider
    const saved = saveTokens({
      access: data.access,
      refresh: data.refresh,
    });

    if (!saved) {
      throw sessionChangedError();
    }

    return data.access;
  };

  // جلوگیری از Refresh هم‌زمان بین تب‌های مشترک
  if (
    typeof navigator !== "undefined" &&
    navigator.locks?.request
  ) {
    return navigator.locks.request(
      `${REFRESH_LOCK}:${expectedScope}`,
      { mode: "exclusive" },
      executeRefresh
    );
  }

  return executeRefresh();
}

function getFreshAccessToken(
  tokenUsed,
  expectedScope
) {
  if (!expectedScope) {
    return Promise.reject(
      new ApiError(401, {
        detail: "Authentication session is missing.",
      })
    );
  }

  // تمام درخواست‌های یک نشست منتظر Promise مشترک هستند.
  if (
    refreshPromise &&
    refreshPromise.scope === expectedScope
  ) {
    return refreshPromise.promise;
  }

  const pending = {
    scope: expectedScope,
    promise: null,
  };

  pending.promise = refreshAccessToken(
    tokenUsed,
    expectedScope
  ).finally(() => {
    if (refreshPromise === pending) {
      refreshPromise = null;
    }
  });

  refreshPromise = pending;

  return pending.promise;
}

async function send(
  path,
  {
    method,
    body,
    auth,
    signal,
    accessToken,
  } = {}
) {
  const headers = {};
  let payload = body;

  if (
    body !== undefined &&
    !(body instanceof FormData)
  ) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  if (auth && accessToken) {
    headers.Authorization =
      `${AUTH_SCHEME} ${accessToken}`;
  }

  let response;

  try {
    response = await fetch(
      `${BASE_URL}${path}`,
      {
        method,
        headers,
        body: payload,
        signal,
      }
    );
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    throw new ApiError(0, {
      detail: "Network connection failed.",
    });
  }

  let data = null;

  try {
    data = await response.json();
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
  }

  return { response, data };
}

export async function request(
  path,
  {
    method = "GET",
    body,
    auth = true,
    signal,
    retry = true,
  } = {}
) {
  const initialScope = getSessionScope();
  const tokenUsed = getAccessToken();

  let refreshUsed = getRefreshToken();
  let accessUsed = tokenUsed;

  let { response, data } = await send(path, {
    method,
    body,
    auth,
    signal,
    accessToken: tokenUsed,
  });

  if (
    response.status === 401 &&
    auth &&
    retry &&
    path !== REFRESH_PATH
  ) {
    assertNotAborted(signal);
    assertSession(initialScope);

    const currentAccess = getAccessToken();

    const freshAccess =
      currentAccess &&
      currentAccess !== tokenUsed
        ? currentAccess
        : await getFreshAccessToken(
            tokenUsed,
            initialScope
          );

    assertNotAborted(signal);
    assertSession(initialScope);

    accessUsed = freshAccess;
    refreshUsed = getRefreshToken();

    // درخواست اولیه فقط یک مرتبه تکرار می‌شود.
    ({ response, data } = await send(path, {
      method,
      body,
      auth,
      signal,
      accessToken: freshAccess,
    }));
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      auth &&
      getAccessToken() === accessUsed
    ) {
      expireSession(
        initialScope,
        refreshUsed
      );
    }

    throw new ApiError(
      response.status,
      data
    );
  }

  if (auth) {
    assertSession(initialScope);
  }

  return data;
}
