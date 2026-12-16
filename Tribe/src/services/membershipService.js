import { useEffect, useState } from "react";
import currentUser, { getProfile } from "./currentUser";
import owners, { directory } from "../mocks/owners";
import { getProjectById, getMyProjects } from "./mockProjectService";
import { emitChange, subscribe, useStoredJson } from "./store";
import { addNotification } from "./notificationService";
import { ApiError, request as apiRequest } from "./apiClient";
import { getToken, readStored } from "../utils/tokenStorage";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const REQUESTS_KEY = "tribe_project_requests";

const asList = (data) =>
  Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];

function normalizeBackendProject(data) {
  const rawSkills = data?.skills || data?.requiredSkills || data?.required_skills || [];
  const requiredSkills = Array.isArray(rawSkills)
    ? rawSkills.map((s) => (typeof s === "string" ? s : s?.name || "")).filter(Boolean)
    : [];
  const capacity = Number(data?.capacity) || 0;
  const acceptedCount = Number(data?.accepted_count ?? data?.accepted ?? 0) || 0;
  const remainingCapacity =
    data?.remaining_capacity != null
      ? Math.max(Number(data.remaining_capacity) || 0, 0)
      : Math.max(capacity - acceptedCount, 0);

  return {
    id: data?.public_id || data?.id,
    title: data?.title || "",
    goal: data?.goal || "",
    description: data?.description || "",
    requiredSkills,
    capacity,
    accepted_count: acceptedCount,
    remaining_capacity: remainingCapacity,
    status: data?.status || "open",
    type: data?.project_type || data?.type || "",
    customType: data?.custom_project_type || data?.customType || "",
    createdAt: data?.created_at || data?.createdAt || null,
    creator: data?.creator || null,
    role: data?.role || null,
  };
}

function ownerFromCreator(creator) {
  if (!creator || typeof creator !== "object") {
    return { id: "owner", username: "", name: "مالک پروژه", headline: "", bio: "" };
  }
  const name = String(creator.name || "").trim();
  const username = String(creator.username || "").trim();
  return {
    id: creator.public_id || username || "owner",
    chatTargetId: creator.public_id || "",
    username,
    name: name || (username ? `@${username}` : "مالک پروژه"),
    headline: "",
    bio: "",
  };
}

function extractFirstError(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;
  if (typeof data.message === "string") return data.message;
  for (const val of Object.values(data)) {
    if (Array.isArray(val) && val.length) return String(val[0]);
    if (typeof val === "string") return val;
  }
  return "";
}

function toFriendlyError(error, fallback) {
  if (error instanceof ApiError) {
    if (error.status === 404) return new Error("پروژه یا درخواست موردنظر پیدا نشد.");
    if (error.status === 401) return new Error("برای انجام این کار باید وارد حساب کاربری شوید.");
    const raw = extractFirstError(error.data);
    if (error.status === 403 || /profile/i.test(raw)) {
      const err = new Error(
        "برای ارسال درخواست عضویت ابتدا پروفایل خود را تکمیل کنید (نام، عنوان شغلی و حداقل یک مهارت)."
      );
      err.profileIncomplete = true;
      return err;
    }
    const lower = raw.toLowerCase();
    if (lower.includes("closed")) return new Error("این پروژه بسته شده است.");
    if (lower.includes("own project")) return new Error("شما مالک این پروژه هستید.");
    if (lower.includes("already a member")) return new Error("شما همین حالا عضو این تیم هستید.");
    if (lower.includes("pending request")) return new Error("قبلاً درخواست فرستاده‌اید.");
    if (lower.includes("capacity")) return new Error("ظرفیت این پروژه تکمیل است.");
    if (raw) return new Error(raw);
  }
  return new Error(error?.message || fallback);
}

export function readRequests() {
  try {
    return JSON.parse(localStorage.getItem(REQUESTS_KEY)) || [];
  } catch {
    return [];
  }
}

export function writeRequests(requests) {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  emitChange();
}

export function getOwner(projectId) {
  return owners[projectId] || currentUser;
}

function nameOf(request) {
  return request.applicantName || request.userName || request.applicant?.name || "نامشخص";
}

function matchesCurrentUser(person, me) {
  if (!me || !person) return false;
  if (person.public_id && me.profile_public_id && String(person.public_id) === String(me.profile_public_id)) {
    return true;
  }
  if (person.id && me.profile_public_id && String(person.id) === String(me.profile_public_id)) {
    return true;
  }
  if (person.username && me.username && person.username.toLowerCase() === me.username.toLowerCase()) {
    return true;
  }
  return false;
}

async function fetchCurrentBackendUser() {
  const stored = readStored().user;
  if (stored?.username && stored?.profile_public_id) return stored;
  if (!getToken()) return null;
  try {
    return await apiRequest("/api/users/me/");
  } catch {
    return stored || null;
  }
}

// relation: owner | member | pending | none
export async function getProjectDetails(projectId) {
  if (!USE_MOCK) {
    const hasAuth = Boolean(getToken());
    let projectRaw;
    try {
      projectRaw = await apiRequest(`/api/projects/${encodeURIComponent(projectId)}/`, {
        auth: hasAuth,
      });
    } catch (error) {
      throw toFriendlyError(error, "بارگذاری این پروژه ممکن نشد.");
    }

    const [membersRaw, sentRaw, me] = await Promise.all([
      apiRequest(`/api/projects/${encodeURIComponent(projectId)}/members/`, {
        auth: hasAuth,
      }).catch(() => []),
      hasAuth
        ? apiRequest(`/api/applications/requests/sent/?project=${encodeURIComponent(projectId)}`).catch(() => [])
        : Promise.resolve([]),
      hasAuth ? fetchCurrentBackendUser() : Promise.resolve(null),
    ]);

    const project = normalizeBackendProject(projectRaw);
    const owner = ownerFromCreator(projectRaw.creator);
    const members = asList(membersRaw).map((m) => {
      const u = m.user || {};
      const display = String(u.name || "").trim() || (u.username ? `@${u.username}` : "عضو تیم");
      return {
        id: u.public_id || u.username || m.joined_at,
        username: u.username || "",
        name: display,
        headline: "",
        joinedAt: m.joined_at,
      };
    });

    const sentForProject = asList(sentRaw).filter(
      (r) => String(r.project) === String(project.id)
    );

    let relation = "none";
    if (me) {
      if (matchesCurrentUser(projectRaw.creator, me)) relation = "owner";
      else if (members.some((m) => matchesCurrentUser(m, me))) relation = "member";
      else if (sentForProject.some((r) => r.status === "pending")) relation = "pending";
      else if (sentForProject.some((r) => r.status === "accepted")) relation = "member";
    }

    const acceptedCount = Math.max(project.accepted_count, members.length);
    const spotsLeft =
      projectRaw.remaining_capacity != null
        ? project.remaining_capacity
        : Math.max(project.capacity - acceptedCount, 0);

    return { project, owner, members, spotsLeft, relation };
  }

  const project = await getProjectById(projectId);
  const owner = getOwner(project.id);
  const forProject = readRequests().filter((r) => String(r.projectId) === String(project.id));
  const members = forProject
    .filter((r) => r.status === "accepted")
    .map((r) => ({
      id: r.userId || r.id,
      name: nameOf(r),
      headline: directory[r.userId]?.headline || (r.userId === currentUser.id ? getProfile().headline : ""),
      joinedAt: r.createdAt,
    }));
  const mine = forProject.filter((r) => r.userId === currentUser.id);

  let relation = "none";
  if (owner.id === currentUser.id) relation = "owner";
  else if (mine.some((r) => r.status === "accepted")) relation = "member";
  else if (mine.some((r) => r.status === "pending")) relation = "pending";

  return {
    project,
    owner,
    members,
    spotsLeft: Math.max(project.capacity - members.length, 0),
    relation,
  };
}

export async function getJoinedProjects() {
  if (!USE_MOCK) {
    if (!getToken()) return [];
    const [myRaw, sentAcceptedRaw] = await Promise.all([
      apiRequest("/api/projects/my/"),
      apiRequest("/api/applications/requests/sent/?status=accepted").catch(() => []),
    ]);
    const joinedAtByProject = new Map(
      asList(sentAcceptedRaw).map((r) => [String(r.project), r.updated_at || r.created_at])
    );
    return asList(myRaw)
      .filter((p) => p.role === "member")
      .map((p) => {
        const project = normalizeBackendProject(p);
        return {
          project,
          owner: ownerFromCreator(p.creator),
          memberCount: project.accepted_count,
          joinedAt: joinedAtByProject.get(String(project.id)) || project.createdAt,
        };
      });
  }

  const all = readRequests();
  const accepted = all.filter((r) => r.userId === currentUser.id && r.status === "accepted");
  const projects = await getMyProjects();
  return accepted
    .map((r) => {
      const project = projects.find((p) => String(p.id) === String(r.projectId));
      if (!project) return null;
      const memberCount = all.filter((x) => String(x.projectId) === String(project.id) && x.status === "accepted").length;
      return { project, owner: getOwner(project.id), memberCount, joinedAt: r.createdAt };
    })
    .filter(Boolean);
}

export async function getMyRequests() {
  if (!USE_MOCK) {
    if (!getToken()) return [];
    const sentRaw = await apiRequest("/api/applications/requests/sent/");
    const rows = asList(sentRaw);
    const projectIds = [...new Set(rows.map((r) => r.project).filter(Boolean).map(String))];
    const projectEntries = await Promise.all(
      projectIds.map(async (id) => {
        try {
          const p = await apiRequest(`/api/projects/${encodeURIComponent(id)}/`);
          return [id, normalizeBackendProject(p)];
        } catch {
          return [id, null];
        }
      })
    );
    const projectMap = new Map(projectEntries);

    return rows
      .map((r) => {
        const proj = projectMap.get(String(r.project));
        return {
          request: {
            id: r.public_id,
            projectId: r.project,
            status: r.status,
            message: r.message || "",
            responseMessage: r.response_message || "",
            createdAt: r.created_at,
          },
          project: proj || { id: r.project, title: r.project_title || "پروژه" },
          owner: proj ? ownerFromCreator(proj.creator) : { name: "مالک پروژه" },
        };
      })
      .sort((a, b) => String(b.request.createdAt).localeCompare(String(a.request.createdAt)));
  }

  const projects = await getMyProjects();
  return readRequests()
    .filter((r) => r.userId === currentUser.id)
    .map((request) => ({
      request,
      project: projects.find((p) => String(p.id) === String(request.projectId)),
    }))
    .filter((x) => x.project)
    .map((x) => ({ ...x, owner: getOwner(x.project.id) }))
    .sort((a, b) => String(b.request.createdAt).localeCompare(String(a.request.createdAt)));
}

export async function createJoinRequest(projectId, message = "") {
  if (!USE_MOCK) {
    try {
      const data = await apiRequest("/api/applications/requests/", {
        method: "POST",
        body: {
          project: projectId,
          message: message.trim().slice(0, 300),
        },
      });
      emitChange();
      return {
        id: data.public_id,
        projectId,
        status: data.status || "pending",
        message: data.message || "",
        createdAt: data.created_at || new Date().toISOString(),
      };
    } catch (error) {
      throw toFriendlyError(error, "ارسال درخواست انجام نشد. لطفاً دوباره تلاش کنید.");
    }
  }

  const { project, relation, spotsLeft } = await getProjectDetails(projectId);
  if (relation === "owner") throw new Error("شما مالک این پروژه هستید.");
  if (relation === "member") throw new Error("شما همین حالا عضو این تیم هستید.");
  if (relation === "pending") throw new Error("قبلاً درخواست فرستاده‌اید.");
  if (project.status !== "open") throw new Error("این پروژه بسته شده است.");
  if (spotsLeft === 0) throw new Error("ظرفیت این پروژه تکمیل است.");

  const request = {
    id: crypto.randomUUID(),
    projectId: project.id,
    userId: currentUser.id,
    applicantName: currentUser.name,
    message: message.trim().slice(0, 300),
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  writeRequests([...readRequests(), request]);
  addNotification({
    type: "request_sent",
    title: `درخواست عضویت به «${project.title}» ارسال شد`,
    body: `در انتظار پاسخ از ${getOwner(project.id).name}`,
    link: "/my-projects?tab=requests",
  });
  return request;
}

export async function withdrawRequest(requestId) {
  if (!USE_MOCK) {
    try {
      await apiRequest(`/api/applications/requests/${encodeURIComponent(requestId)}/cancel/`, {
        method: "DELETE",
      });
      emitChange();
      return;
    } catch (error) {
      throw toFriendlyError(error, "لغو درخواست امکان‌پذیر نبود.");
    }
  }

  const all = readRequests();
  const target = all.find((r) => String(r.id) === String(requestId) && r.userId === currentUser.id);
  if (!target) throw new Error("درخواست پیدا نشد.");
  if (target.status !== "pending") throw new Error("فقط درخواست‌های در انتظار را می‌توان پس گرفت.");
  writeRequests(all.filter((r) => r !== target));
}

const NONE = [];
const EMPTY_STATS = {
  created: 0,
  joined: 0,
  waiting: 0,
  notAccepted: 0,
  toReview: 0,
  byProject: [],
};

function useBackendMyStats() {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (USE_MOCK) return undefined;
    return subscribe(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    if (USE_MOCK || !getToken()) return undefined;
    let cancelled = false;
    Promise.all([
      apiRequest("/api/applications/requests/stats/").catch(() => null),
      apiRequest("/api/projects/my/").catch(() => []),
    ]).then(([s, myProjectsRaw]) => {
      if (cancelled) return;
      const statsData = s || {};
      const myProjects = asList(myProjectsRaw);
      const created = myProjects.filter((p) => p.role === "creator").length;
      const joined = myProjects.filter((p) => p.role === "member").length;
      const byProject = (statsData.projects_to_review || []).map((item) => ({
        project: { id: item.project_public_id, title: item.project_title },
        count: item.pending_count || 0,
      }));
      setStats({
        created,
        joined,
        waiting: statsData.sent?.pending ?? 0,
        notAccepted: statsData.sent?.rejected ?? 0,
        toReview: statsData.received?.pending ?? 0,
        byProject,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  return stats;
}

// Counts shown on the profile page and the account menu.
export function useMyStats() {
  const projects = useStoredJson("tribe_projects", NONE);
  const requests = useStoredJson(REQUESTS_KEY, NONE);
  const backendStats = useBackendMyStats();

  if (!USE_MOCK) {
    return getToken() ? backendStats : EMPTY_STATS;
  }

  const mineIds = projects.filter((p) => getOwner(p.id).id === currentUser.id).map((p) => String(p.id));
  const toReview = requests.filter((q) => q.status === "pending" && mineIds.includes(String(q.projectId)));
  const byProject = mineIds
    .map((id) => ({
      project: projects.find((p) => String(p.id) === id),
      count: toReview.filter((q) => String(q.projectId) === id).length,
    }))
    .filter((x) => x.count > 0);
  const mine = requests.filter((q) => q.userId === currentUser.id);
  return {
    created: mineIds.length,
    joined: mine.filter((q) => q.status === "accepted").length,
    waiting: mine.filter((q) => q.status === "pending").length,
    notAccepted: mine.filter((q) => q.status === "rejected").length,
    toReview: toReview.length,
    byProject,
  };
}
