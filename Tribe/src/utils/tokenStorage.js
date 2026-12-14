/*
  تنها جایی که توکن و کاربر در مرورگر ذخیره/خوانده/پاک می‌شود.
  «مرا به خاطر بسپار» → localStorage، در غیر این صورت sessionStorage (تا بستن تب).
*/
const stores = () => [localStorage, sessionStorage];

export function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

export function getRefreshToken() {
  return localStorage.getItem("refresh") || sessionStorage.getItem("refresh");
}

export function readStored() {
  const store = localStorage.getItem("token") ? localStorage : sessionStorage;
  let user = null;
  try {
    user = JSON.parse(store.getItem("user"));
  } catch {
    /* نامعتبر */
  }
  return {
    token: store.getItem("token"),
    refresh: store.getItem("refresh"),
    user,
  };
}

export function saveStored({ token, refresh = null, user }, remember = true) {
  clearStored();
  const store = remember ? localStorage : sessionStorage;
  if (token) store.setItem("token", token);
  if (refresh) store.setItem("refresh", refresh);
  store.setItem("user", JSON.stringify(user));
}

export function updateStoredTokens({ token, refresh }) {
  const store = localStorage.getItem("token") || localStorage.getItem("refresh") ? localStorage : sessionStorage;
  if (token) store.setItem("token", token);
  if (refresh) store.setItem("refresh", refresh);
}

export function clearStored() {
  for (const store of stores()) {
    store.removeItem("token");
    store.removeItem("refresh");
    store.removeItem("user");
  }
}
