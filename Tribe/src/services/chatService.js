import { emitChange, useStoredJson } from "./store";
import { request } from "./apiClient.js";
import { fa } from "../utils/fa";

const CHAT_CONVERSATIONS_KEY = "tribe_api_chat_conversations";
const CHAT_MESSAGES_KEY = "tribe_api_chat_messages";
const EMPTY_LIST = [];

function getLocalConversations() {
  try {
    const stored = localStorage.getItem(CHAT_CONVERSATIONS_KEY);
    return stored ? JSON.parse(stored) || [] : [];
  } catch {
    return [];
  }
}

function setLocalConversations(list) {
  try {
    localStorage.setItem(CHAT_CONVERSATIONS_KEY, JSON.stringify(list));
    emitChange();
  } catch {
    /* ignore */
  }
}

export function clearChatCache() {
  try {
    localStorage.removeItem(CHAT_CONVERSATIONS_KEY);
    localStorage.removeItem(CHAT_MESSAGES_KEY);
    emitChange();
  } catch {
    /* ignore */
  }
}

function getLocalMessages(convId) {
  try {
    const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
    const all = stored ? JSON.parse(stored) : {};
    return all[convId] || all[String(convId)] || [];
  } catch {
    return [];
  }
}

function setLocalMessages(convId, msgs) {
  try {
    const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
    const all = stored ? JSON.parse(stored) : {};
    all[String(convId)] = msgs;
    all[convId] = msgs;
    localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(all));
    emitChange();
  } catch {
    /* ignore */
  }
}

export async function fetchConversations() {
  const data = await request("/api/chat/conversations/");
  const list = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
  setLocalConversations(list);
  return list;
}

export async function fetchMessages(conversationId) {
  const data = await request(`/api/chat/conversations/${encodeURIComponent(conversationId)}/messages/`);
  const msgs = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
  setLocalMessages(conversationId, msgs);
  const list = getLocalConversations().map((c) =>
    String(c.id) === String(conversationId) ? { ...c, unread_count: 0 } : c
  );
  setLocalConversations(list);
  return msgs;
}

export async function markConversationRead(conversationId) {
  await request(`/api/chat/conversations/${encodeURIComponent(conversationId)}/read/`, { method: "POST" });
  const list = getLocalConversations().map((c) =>
    String(c.id) === String(conversationId) ? { ...c, unread_count: 0 } : c
  );
  setLocalConversations(list);
}

export async function fetchUnreadCount() {
  const data = await request("/api/chat/unread-count/");
  return Number(data?.unread_count) || 0;
}

export async function sendMessage(conversationId, content) {
  const clean = content.trim();
  if (!clean) return null;

  const res = await request(`/api/chat/conversations/${encodeURIComponent(conversationId)}/messages/`, {
    method: "POST",
    body: { content: clean },
  });
  const msgs = [...getLocalMessages(conversationId), res];
  setLocalMessages(conversationId, msgs);
  const currentList = getLocalConversations();
  const exists = currentList.some((c) => String(c.id) === String(conversationId));
  if (exists) {
    const list = currentList.map((c) =>
      String(c.id) === String(conversationId)
        ? {
            ...c,
            last_message: {
              id: res.id,
              content: res.content || clean,
              created_at: res.created_at,
              is_read: true,
            },
            updated_at: res.created_at,
          }
        : c
    );
    setLocalConversations(list);
  } else {
    try {
      await fetchConversations();
    } catch {
      /* ignore */
    }
  }
  return res;
}

export async function deleteMessage(conversationId, messageId, scope = "me") {
  const res = await request(
    `/api/chat/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/?scope=${encodeURIComponent(scope)}`,
    { method: "DELETE" }
  );
  const msgs = getLocalMessages(conversationId).filter((m) => String(m.id) !== String(messageId));
  setLocalMessages(conversationId, msgs);
  try {
    await fetchConversations();
  } catch {
    /* ignore */
  }
  return res;
}

export async function deleteConversation(conversationId, scope = "me") {
  const res = await request(
    `/api/chat/conversations/${encodeURIComponent(conversationId)}/?scope=${encodeURIComponent(scope)}`,
    { method: "DELETE" }
  );
  const list = getLocalConversations().filter((c) => String(c.id) !== String(conversationId));
  setLocalConversations(list);
  setLocalMessages(conversationId, []);
  return res;
}

export async function blockUser(userId) {
  const res = await request(`/api/chat/users/${encodeURIComponent(userId)}/block/`, {
    method: "POST",
  });
  const list = getLocalConversations().map((c) =>
    String(c.other_participant?.id) === String(userId)
      ? { ...c, is_blocked_by_me: true }
      : c
  );
  setLocalConversations(list);
  return res;
}

export async function unblockUser(userId) {
  const res = await request(`/api/chat/users/${encodeURIComponent(userId)}/block/`, {
    method: "DELETE",
  });
  const list = getLocalConversations().map((c) =>
    String(c.other_participant?.id) === String(userId)
      ? { ...c, is_blocked_by_me: false }
      : c
  );
  setLocalConversations(list);
  return res;
}

const startsInFlight = new Map();

export function startOrGetConversation(recipientId, projectId = null, recipientInfo = null, projectInfo = null) {
  const key = `${recipientId}|${projectId ?? ""}`;
  if (!startsInFlight.has(key)) {
    const start = startConversation(recipientId, projectId, recipientInfo, projectInfo)
      .finally(() => startsInFlight.delete(key));
    startsInFlight.set(key, start);
  }
  return startsInFlight.get(key);
}

async function startConversation(recipientId, projectId, recipientInfo, projectInfo) {
  if (!recipientId) return null;

  let current = getLocalConversations();
  try {
    current = await fetchConversations();
  } catch {
    /* keep cached list */
  }
  const existing = current.find((c) => {
    if (c.is_group) return false;
    const p = c.other_participant;
    const userMatch =
      String(p?.id) === String(recipientId) ||
      (p?.public_id && String(p.public_id) === String(recipientId)) ||
      (recipientInfo?.username &&
        p?.username &&
        p.username.toLowerCase() === recipientInfo.username.toLowerCase()) ||
      (typeof recipientId === "string" &&
        p?.username &&
        p.username.toLowerCase() === recipientId.toLowerCase());

    if (!userMatch) return false;
    if (!projectId && !projectInfo?.title) return true;
    return (
      String(c.project?.id) === String(projectId) ||
      (projectInfo?.title && c.project?.title === projectInfo.title)
    );
  });
  if (existing) return existing;

  const asId = (value, key) => {
    if (value == null || value === "") return {};
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? { [`${key}_id`]: n } : { [`${key}_public_id`]: String(value) };
  };
  const body = { ...asId(recipientId, "recipient"), ...asId(projectId, "project") };
  const res = await request("/api/chat/conversations/", {
    method: "POST",
    body,
  });
  if (res && res.id) {
    return res;
  }
  return null;
}

// --- Group Chat Services ---

export async function createGroup({ title, maxMembers = 5000, avatarFile = null }) {
  const formData = new FormData();
  formData.append("title", title.trim());
  formData.append("max_members", String(maxMembers));
  if (avatarFile) formData.append("avatar", avatarFile);

  const res = await request("/api/chat/groups/", {
    method: "POST",
    body: formData,
  });
  await fetchConversations();
  return res;
}

export async function inviteToGroup(conversationId, username) {
  return request(`/api/chat/groups/${encodeURIComponent(conversationId)}/invite/`, {
    method: "POST",
    body: { username: username.trim() },
  });
}

export async function respondToGroupInvitation(invitationId, action, conversationId) {
  const res = await request(`/api/chat/groups/invitations/${encodeURIComponent(invitationId)}/respond/`, {
    method: "POST",
    body: { action }, // 'accept' | 'decline'
  });
  if (action === "decline" && conversationId) {
    const list = getLocalConversations().filter((c) => String(c.id) !== String(conversationId));
    setLocalConversations(list);
    setLocalMessages(conversationId, []);
  } else {
    await fetchConversations();
  }
  return res;
}

export async function leaveGroup(conversationId) {
  const res = await request(`/api/chat/groups/${encodeURIComponent(conversationId)}/leave/`, {
    method: "POST",
  });
  const list = getLocalConversations().filter((c) => String(c.id) !== String(conversationId));
  setLocalConversations(list);
  setLocalMessages(conversationId, []);
  return res;
}

export function useChatList() {
  const conversations = useStoredJson(CHAT_CONVERSATIONS_KEY, EMPTY_LIST);
  const totalUnread = conversations.reduce(
    (sum, c) => sum + (c.is_muted ? 0 : c.unread_count || 0),
    0
  );
  return { conversations, totalUnread };
}

export function formatChatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const diffHours = (now - d) / (1000 * 60 * 60);

  const hours = fa(d.getHours()).padStart(2, "۰");
  const minutes = fa(d.getMinutes()).padStart(2, "۰");
  const timeStr = `${hours}:${minutes}`;

  if (diffHours < 24 && d.getDate() === now.getDate()) {
    return timeStr;
  }
  if (diffHours < 48) {
    return `دیروز ${timeStr}`;
  }
  return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "long" }).format(d);
}

export async function toggleMuteConversation(conversationId, mute) {
  const res = await request(
    `/api/chat/conversations/${encodeURIComponent(conversationId)}/mute/`,
    {
      method: mute ? "POST" : "DELETE",
    }
  );
  const list = getLocalConversations().map((c) =>
    String(c.id) === String(conversationId) ? { ...c, is_muted: Boolean(mute) } : c
  );
  setLocalConversations(list);
  return res;
}

export async function removeGroupMember(conversationId, userId) {
  const res = await request(
    `/api/chat/groups/${encodeURIComponent(conversationId)}/members/${encodeURIComponent(userId)}/remove/`,
    { method: "POST" }
  );
  await fetchConversations();
  return res;
}

export async function toggleGroupAdmin(conversationId, userId, action) {
  const res = await request(
    `/api/chat/groups/${encodeURIComponent(conversationId)}/members/${encodeURIComponent(userId)}/admin/`,
    {
      method: "POST",
      body: { action }, // 'promote' | 'demote'
    }
  );
  await fetchConversations();
  return res;
}
