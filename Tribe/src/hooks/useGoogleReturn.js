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

// Start Google OAuth at the backend and finish on return (?google_code= or ?error=).
export function useGoogleReturn(mode, onError, onInfo) {
  const { completeGoogleLogin } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const googleCode = params.get("google_code");
    const token = params.get("token");
    const error = params.get("error");
    if (!googleCode && !token && !error) return;

    window.history.replaceState({}, document.title, window.location.pathname);

    if (error) {
      onError(error);
      return;
    }

    if (googleCode) {
      // Do not cancel login completion on StrictMode unmount after the URL was already cleaned.
      exchangeOnce(googleCode)
        .then((session) => {
          if (session?.token) {
            completeGoogleLogin(session.token, session.user, session.refresh);
          }
        })
        .catch(() => {
          onError("ورود با گوگل ناموفق بود یا لینک منقضی شده است. لطفاً دوباره تلاش کنید.");
        });
      return;
    }

    if (token) {
      const email = params.get("email") || "";
      completeGoogleLogin(token, { email, username: params.get("username") || email });
    }
  }, [completeGoogleLogin, onError]);

  return () => {
    const url = authService.googleLoginUrl(mode);
    if (url) window.location.assign(url);
    else onInfo("ورود با گوگل فقط با بک‌اند واقعی کار می‌کند.");
  };
}
