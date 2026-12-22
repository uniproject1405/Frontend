import { BASE_URL, request } from "./apiClient.js";
import { getRefreshToken } from "../utils/tokenStorage.js";

// پاسخ JWT بک‌اند: { access, refresh, user }
function normalize(data) {
  return { access: data.access, refresh: data.refresh, token: data.access, user: data.user || null };
}

// ----- حالت واقعی: آدرس‌ها طبق مستندات بک‌اند -----
const realAuthService = {
  // POST /api/users/login/
  async login({ identifier, password }) {
    const value = identifier.trim();
    const credentials = value.includes("@") && !value.startsWith("@")
      ? { email: value } : { username: value.replace(/^@/, "") };
    const data = await request("/api/users/login/", {
      method: "POST",
      body: { ...credentials, password },
      auth: false,
    });
    return normalize(data);
  },

  // POST /api/users/register/
  // «نام و نام خانوادگی» همان username بک‌اند است (حداکثر ۱۵۰ نویسه و یکتا).
  async register({ name, email, password }) {
    const data = await request("/api/users/register/", {
      method: "POST",
      body: { email, password, username: name },
      auth: false,
    });
    return normalize(data);
  },

  // POST /api/users/logout/ ← توکن را در سرور حذف می‌کند
  async logout() {
    const refresh = getRefreshToken();
    if (!refresh) return;
    await request("/api/users/logout/", { method: "POST", body: { refresh }, auth: false, retry: false });
  },

  // GET /api/users/me/ ← کاربر فعلی (برای بررسی معتبر بودن توکن)
  async me() {
    return request("/api/users/me/");
  },

  // POST /api/users/password-reset/ ← always 200; the email links to /reset-password?uid=..&token=..
  async requestPasswordReset(email) {
    await request("/api/users/password-reset/", {
      method: "POST",
      body: { email, redirect_url: `${window.location.origin}/reset-password` },
      auth: false,
    });
  },

  // POST /api/users/password-reset/validate/ ← 400 means the link is invalid or expired
  async validateResetToken({ uid, token }) {
    await request("/api/users/password-reset/validate/", { method: "POST", body: { uid, token }, auth: false });
  },

  // POST /api/users/password-reset/confirm/
  async confirmPasswordReset({ uid, token, password }) {
    await request("/api/users/password-reset/confirm/", {
      method: "POST",
      body: { uid, token, new_password: password, confirm_password: password },
      auth: false,
    });
  },

  async exchangeGoogleCode(code) {
    return normalize(await request("/api/users/google/exchange/", { method: "POST", body: { code }, auth: false }));
  },

  googleLoginUrl: (mode = "login") =>
    `${BASE_URL}/api/users/google/login/?mode=${encodeURIComponent(mode)}`,
};

export const authService = realAuthService;
