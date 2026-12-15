import { ApiError, BASE_URL, request } from "./apiClient.js";
import { getRefreshToken, readStored } from "../utils/tokenStorage.js";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

// پاسخ ورود/ثبت‌نام بک‌اند: { access, refresh, user: { profile_public_id, email, username } }
function normalize(data) {
  return {
    token: data.access || data.token || null,
    refresh: data.refresh || null,
    user: data.user || null,
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ----- حالت ساختگی (VITE_USE_MOCK=true) -----
// ورود: هر ایمیلی با رمز 12345678 · ثبت‌نام: همه‌چیز جز taken@example.com
const mockAuthService = {
  async login({ email, password }) {
    await sleep(400);
    if (password === "12345678" || password === "password123") {
      const username = email.split("@")[0] || email;
      return { token: "mock-token", user: { id: 1, email, username } };
    }
    throw new ApiError(400, { non_field_errors: ["Invalid credentials."] });
  },
  async register({ name, email }) {
    await sleep(700);
    if (email === "taken@example.com") {
      throw new ApiError(400, { email: ["A user with this email already exists."] });
    }
    if (name === "نام تکراری") {
      throw new ApiError(400, { username: ["A user with this username already exists."] });
    }
    return { token: "mock-token", user: { id: 1, email, username: name } };
  },
  async logout() {},
  async me() {
    return readStored().user;
  },
  async requestPasswordReset() {
    await sleep(700);
  },
  // Mock: token "invalid" plays an expired link
  async validateResetToken({ token }) {
    await sleep(400);
    if (token === "invalid") throw new ApiError(400, { valid: false });
  },
  async confirmPasswordReset() {
    await sleep(700);
  },
  googleLoginUrl: () => null, // no Google in mock mode
};

// ----- حالت واقعی: آدرس‌ها طبق مستندات بک‌اند -----
const realAuthService = {
  // POST /api/users/login/
  async login({ email, password }) {
    const data = await request("/api/users/login/", {
      method: "POST",
      body: { email, password },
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

  // POST /api/users/logout/ ← توکن refresh را در سرور باطل می‌کند
  async logout() {
    const refresh = getRefreshToken();
    if (!refresh) return;
    await request("/api/users/logout/", { method: "POST", body: { refresh }, auth: false });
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

  // The backend sends Google back to /login?google_code=... (or ?error=)
  async exchangeGoogleCode(code) {
    const data = await request("/api/users/google/exchange/", {
      method: "POST",
      body: { code },
      auth: false,
    });
    return normalize(data);
  },

  googleLoginUrl: (mode) => `${BASE_URL}/api/users/google/login/?mode=${encodeURIComponent(mode)}`,
};

export const authService = USE_MOCK ? mockAuthService : realAuthService;
