import { useEffect, useMemo, useState } from "react";
import { subscribe } from "./store";
import { request as apiRequest } from "./apiClient";
import { getToken, readStored } from "../utils/tokenStorage";
import { fa } from "../utils/fa";

const asList = (data) =>
  Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];

function readKey() {
  const user = readStored().user;
  const suffix = user?.username || user?.email || "anon";
  return `tribe_api_notifications_read_${suffix}`;
}

function readSeenIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(readKey()));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

const apiListeners = new Set();
const notifyApi = () => apiListeners.forEach((fn) => fn());

function writeSeenIds(ids) {
  try {
    localStorage.setItem(readKey(), JSON.stringify([...new Set(ids)]));
    notifyApi();
  } catch {
    /* ignore */
  }
}

let cachedApiItems = [];
let inflightFetch = null;
let lastFetchAt = 0;

async function fetchBackendNotificationItems(force = false) {
  if (!getToken()) {
    cachedApiItems = [];
    notifyApi();
    return cachedApiItems;
  }
  const now = Date.now();
  if (!force && now - lastFetchAt < 1500) {
    return cachedApiItems;
  }
  if (!inflightFetch) {
    lastFetchAt = now;
    inflightFetch = Promise.all([
      apiRequest("/api/applications/requests/incoming/?status=pending").catch(() => []),
      apiRequest("/api/applications/requests/sent/").catch(() => []),
    ])
      .then(([incomingRaw, sentRaw]) => {
        const incoming = asList(incomingRaw).map((r) => ({
          id: `in-${r.public_id}`,
          type: "request_received",
          projectImage: r.project_image || null, project: { cover_id: r.project_cover_id, project_type: r.project_type },
          projectTitle: r.project_title,
          title: `${r.applicant_username ? `@${r.applicant_username}` : "یک کاربر"} می‌خواهد به «${r.project_title || "پروژه"}» بپیوندد`,
          body: r.message || "برای بررسی درخواست کلیک کنید.",
          link: `/my-projects/${encodeURIComponent(r.project)}/requests`,
          createdAt: r.created_at || new Date().toISOString(),
        }));
        const sentUpdates = asList(sentRaw)
          .filter((r) => r.status === "accepted" || r.status === "rejected")
          .map((r) => ({
            id: `out-${r.public_id}-${r.status}`,
            type: r.status === "accepted" ? "request_accepted" : "request_rejected",
            projectImage: r.project_image || null, project: { cover_id: r.project_cover_id, project_type: r.project_type },
            projectTitle: r.project_title,
            title:
              r.status === "accepted"
                ? `درخواست شما برای «${r.project_title || "پروژه"}» پذیرفته شد`
                : `پاسخ درخواست شما برای «${r.project_title || "پروژه"}» ثبت شد`,
            body:
              r.response_message ||
              (r.status === "accepted"
                ? "اکنون عضو این تیم هستید."
                : "می‌توانید برای پروژه‌های دیگر درخواست بدهید."),
            link: "/my-projects?tab=requests",
            createdAt: r.updated_at || r.created_at || new Date().toISOString(),
          }));

        cachedApiItems = [...incoming, ...sentUpdates].sort((a, b) =>
          String(b.createdAt).localeCompare(String(a.createdAt))
        );
        notifyApi();
        return cachedApiItems;
      })
      .finally(() => {
        inflightFetch = null;
      });
  }
  return inflightFetch;
}

export function clearNotificationCache() {
  cachedApiItems = [];
  lastFetchAt = 0;
  notifyApi();
}

export function markRead(id) {
  writeSeenIds([...readSeenIds(), id]);
}

export function markAllRead() {
  writeSeenIds([...readSeenIds(), ...cachedApiItems.map((x) => x.id)]);
}

export function clearRead() {}

// Newest first, plus the unread count.
export function useNotifications() {
  const [rev, setRev] = useState(0);

  useEffect(() => {
    const bump = () => setRev((r) => r + 1);
    apiListeners.add(bump);
    const unsubStore = subscribe(() => {
      fetchBackendNotificationItems(true).catch(() => {});
    });
    fetchBackendNotificationItems().catch(() => {});
    return () => {
      apiListeners.delete(bump);
      unsubStore();
    };
  }, []);

  return useMemo(() => {
    if (!getToken()) return { items: [], unread: 0 };
    const seen = new Set(readSeenIds());
    const items = cachedApiItems.map((x) => ({ ...x, read: seen.has(x.id) }));
    return { items, unread: items.filter((x) => !x.read).length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev]);
}

export function timeAgo(iso) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${fa(mins)} دقیقه پیش`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${fa(hours)} ساعت پیش`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${fa(days)} روز پیش` : new Date(iso).toLocaleDateString("fa-IR");
}

// Filter tab a notification belongs to.
export function groupOf(type) {
  return type === "request_received" ? "requests" : "updates";
}
