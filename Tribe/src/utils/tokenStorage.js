
const SESSION_KEY = "tribe_auth_session";
const CHANGE_EVENT = "tribe:auth-changed";

const LEGACY_KEYS = [
  "access",
  "refresh",
  "token",
  "user",
];

const stores = () => [
  localStorage,
  sessionStorage,
];

function createSessionId() {
  return globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function parseJSON(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function readSession(store) {
  const session = parseJSON(
    store.getItem(SESSION_KEY)
  );

  if (session?.access) {
    return session;
  }

  const access =
    store.getItem("access") ||
    store.getItem("token");

  if (!access) return null;

  const refresh = store.getItem("refresh");

  return {
    id: `legacy:${refresh || access}`,
    access,
    refresh,
    user: parseJSON(store.getItem("user")),
  };
}

function activeStore() {
  return readSession(localStorage)
    ? localStorage
    : sessionStorage;
}

function notifyAuthChanged() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function removeSession(store) {
  store.removeItem(SESSION_KEY);

  for (const key of LEGACY_KEYS) {
    store.removeItem(key);
  }
}

function writeSession(store, session) {
  store.setItem(
    SESSION_KEY,
    JSON.stringify(session)
  );

  for (const key of LEGACY_KEYS) {
    store.removeItem(key);
  }

  notifyAuthChanged();
}

export function subscribeAuthChanges(listener) {
  const handleChange = () => {
    listener(readStored());
  };

  const handleStorage = (event) => {
    if (
      event.key === null ||
      event.key === SESSION_KEY ||
      LEGACY_KEYS.includes(event.key)
    ) {
      handleChange();
    }
  };

  window.addEventListener(
    CHANGE_EVENT,
    handleChange
  );

  window.addEventListener(
    "storage",
    handleStorage
  );

  return () => {
    window.removeEventListener(
      CHANGE_EVENT,
      handleChange
    );

    window.removeEventListener(
      "storage",
      handleStorage
    );
  };
}

export function getSessionScope() {
  const store = activeStore();
  const session = readSession(store);

  if (!session) return null;

  const type = store === localStorage
    ? "persistent"
    : "temporary";

  return `${type}:${session.id}`;
}

export function getAccessToken() {
  return readSession(activeStore())?.access ?? null;
}

export function getRefreshToken() {
  return readSession(activeStore())?.refresh ?? null;
}

export const getToken = getAccessToken;

export function readStored() {
  const session = readSession(activeStore());

  return {
    access: session?.access ?? null,
    refresh: session?.refresh ?? null,
    token: session?.access ?? null,
    user: session?.user ?? null,
  };
}

export function saveTokens({ access, refresh }) {
  const store = activeStore();
  const current = readSession(store);

  if (!current) return false;

  writeSession(store, {
    ...current,
    access: access || current.access,
    refresh: refresh || current.refresh,
  });

  return true;
}

export function updateStoredUser(
  user,
  expectedScope = getSessionScope()
) {
  if (
    !expectedScope ||
    getSessionScope() !== expectedScope
  ) {
    return false;
  }

  const store = activeStore();
  const current = readSession(store);

  if (!current) return false;

  writeSession(store, {
    ...current,
    user,
  });

  return true;
}

export function saveStored(
  { access, refresh, token, user },
  remember = true
) {
  const accessToken = access || token;

  for (const store of stores()) {
    removeSession(store);
  }

  if (!accessToken) {
    notifyAuthChanged();
    return;
  }

  const store = remember
    ? localStorage
    : sessionStorage;

  writeSession(store, {
    id: createSessionId(),
    access: accessToken,
    refresh: refresh ?? null,
    user: user ?? null,
  });
}

export function clearStored() {
  for (const store of stores()) {
    removeSession(store);
  }

  notifyAuthChanged();
}
