
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { authService } from "../services/authService.js";
import { setUnauthorizedHandler } from "../services/apiClient.js";
import {
  clearStored,
  readStored,
  saveStored,
  getSessionScope,
  subscribeAuthChanges,
  updateStoredUser,
} from "../utils/tokenStorage.js";
import { clearCachedApiProfile } from "../services/profileService.js";
import { clearChatCache } from "../services/chatService.js";
import { clearNotificationCache } from "../services/notificationService.js";
import { AuthContext } from "./AuthContext.js";

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStored);

  // همگام‌سازی React با آخرین وضعیت ذخیره‌شده
  const syncAuth = useCallback(() => {
    setAuth(readStored());
  }, []);

  // گوش دادن به تغییر توکن، ورود و خروج
  // در همین تب و سایر تب‌های مرورگر
  useEffect(() => {
    return subscribeAuthChanges(syncAuth);
  }, [syncAuth]);

  const save = useCallback(
    (session, remember = true) => {
      saveStored(session, remember);
      syncAuth();
    },
    [syncAuth]
  );

  // ورود کاربر
  const login = useCallback(
    async (identifier, password, remember = true) => {
      const session = await authService.login({
        identifier,
        password,
      });

      save(session, remember);
    },
    [save]
  );

  // ثبت‌نام کاربر
  const register = useCallback(
    async (name, email, password) => {
      const session = await authService.register({
        name,
        email,
        password,
      });

      save(session, true);
    },
    [save]
  );

  // ورود با حساب گوگل
  const completeGoogleLogin = useCallback(
    (session) => {
      save(session, true);
    },
    [save]
  );

  // پاک کردن نشست محلی
  const clearSession = useCallback(() => {
    clearStored();
    clearCachedApiProfile();
    clearChatCache();
    clearNotificationCache();
    syncAuth();
  }, [syncAuth]);

  // خروج کاربر
  const logout = useCallback(() => {
    let logoutRequest;

    try {
      // authService قبل از پاک شدن Storage
      // توکن Refresh را می‌خواند.
      logoutRequest = authService.logout();
    } finally {
      // خروج محلی نباید منتظر پاسخ سرور بماند.
      clearSession();
    }

    return Promise.resolve(logoutRequest)
      .catch(() => {
        // حتی در صورت خطای سرور،
        // کاربر به صورت محلی خارج شده است.
      });
  }, [clearSession]);

  // ثبت و پاک‌سازی handler مربوط به نشست نامعتبر
  useEffect(() => {
    setUnauthorizedHandler(syncAuth);

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [syncAuth]);

  // بررسی نشست ذخیره‌شده هنگام باز شدن برنامه
  useEffect(() => {
    let cancelled = false;

    const initialSession = readStored();
    const initialScope = getSessionScope();

    if (!initialSession.token || !initialScope) {
      return;
    }

    authService
      .me()
      .then((user) => {
        if (
          cancelled ||
          !user ||
          getSessionScope() !== initialScope
        ) {
          return;
        }

        // اطلاعات کاربر بدون بازنویسی توکن‌های جدید
        // در Storage و AuthContext به‌روز می‌شوند.
        updateStoredUser(
          user,
          initialScope
        );
      })
      .catch(() => {
        // apiClient نشست نامعتبر را مدیریت می‌کند.
        // خطای شبکه باعث خروج خودکار نمی‌شود.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      user: auth.user,

      token:
        auth.access ||
        auth.token ||
        null,

      accessToken:
        auth.access ||
        auth.token ||
        null,

      refreshToken:
        auth.refresh ||
        null,

      isAuthenticated: Boolean(
        auth.access ||
        auth.token
      ),

      login,
      register,
      completeGoogleLogin,
      logout,
    }),
    [
      auth,
      login,
      register,
      completeGoogleLogin,
      logout,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
