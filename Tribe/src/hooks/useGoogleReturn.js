import { useEffect } from "react";
import { authService } from "../services/authService.js";
import { useAuth } from "./useAuth.js";

// Single-use Google exchange codes must not be redeemed twice under React StrictMode.
const pendingExchanges = new Map();

function exchangeOnce(code) {
  if (!pendingExchanges.has(code)) {
    const req = authService.exchangeGoogleCode(code).finally(() => {
      pendingExchanges.delete(code);
    });
    pendingExchanges.set(code, req);
  }
  return pendingExchanges.get(code);
}

// The backend redirects with a short-lived, single-use google_code (never JWTs).
export function useGoogleReturn(mode, onError, onInfo) {
  const { completeGoogleLogin } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("google_code");
    const error = params.get("error");
    if (!code && !error) return;

    window.history.replaceState({}, document.title, window.location.pathname);
    if (code) {
      exchangeOnce(code)
        .then((session) => completeGoogleLogin(session))
        .catch((err) => onError(err?.data?.detail || "ورود با گوگل ناموفق بود."));
    } else {
      onError(error);
    }
  }, [completeGoogleLogin, onError]);

  return () => {
    const url = authService.googleLoginUrl(mode);
    if (url) window.location.assign(url);
    else onInfo("ورود با گوگل فقط با بک‌اند واقعی کار می‌کند.");
  };
}
