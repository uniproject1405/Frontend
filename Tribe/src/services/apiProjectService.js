import { ApiError, request as apiRequest } from "./apiClient";
import { emitChange } from "./store";

const PROJECTS_API_URL = (import.meta.env.VITE_PROJECTS_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

function projectsEndpoint(suffix = "") {
  const base = PROJECTS_API_URL || "/api/projects";
  return `${base}${suffix}`;
}

function asList(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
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

function toFriendlyProjectError(error, fallback, { profileOnForbidden = false } = {}) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return new Error("برای انجام این کار ابتدا وارد حساب کاربری شوید.");
    }
    if (error.data?.avatar) {
      return new Error("تصویر معتبر JPG، PNG یا WebP با حداکثر حجم ۵ مگابایت و ابعاد مجاز انتخاب کنید.");
    }
    const raw = extractFirstError(error.data);
    const lower = raw.toLowerCase();
    if (error.status === 403) {
      if (profileOnForbidden || lower.includes("profile")) {
        return new Error(
          "برای ساخت پروژه ابتدا پروفایل خود را تکمیل کنید (نام، عنوان شغلی و حداقل یک مهارت)."
        );
      }
      return new Error("شما اجازه انجام این عملیات را ندارید.");
    }
    if (error.status === 404) {
      return new Error("پروژه یا درخواست موردنظر پیدا نشد.");
    }
    if (lower.includes("english characters only")) {
      return new Error("نام مهارت‌ها باید با حروف انگلیسی نوشته شود (مثلاً React یا Django).");
    }
    if (lower.includes("duplicate skills")) {
      return new Error("مهارت‌های تکراری مجاز نیست.");
    }
    if (lower.includes("capacity is full") || lower.includes("capacity")) {
      return new Error("ظرفیت این پروژه تکمیل است یا مقدار ظرفیت نامعتبر است.");
    }
    if (lower.includes("already accepted") || lower.includes("already rejected")) {
      return new Error("وضعیت این درخواست قبلاً ثبت شده است.");
    }
    if (lower.includes("closed project")) {
      return new Error("امکان پذیرش درخواست برای پروژه بسته‌شده وجود ندارد.");
    }
    if (raw) return new Error(raw);
  }
  return new Error(error?.message || fallback);
}

function normalizeProject(p) {
  const rawSkills = p?.skills || p?.requiredSkills || p?.required_skills || [];
  const requiredSkills = Array.isArray(rawSkills)
    ? rawSkills.map((s) => (typeof s === "string" ? s : s?.name || "")).filter(Boolean)
    : String(rawSkills || "")
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean);

  const capacity = Number(p?.capacity) || 0;
  const accepted = Number(p?.accepted_count ?? p?.accepted ?? 0) || 0;

  return {
    id: p?.public_id || p?.id,
    title: p?.title || "",
    image: p?.avatar || null,
    cover_id: p?.cover_id ?? null,
    goal: p?.goal || "",
    description: p?.description || "",
    requiredSkills,
    capacity,
    accepted,
    accepted_count: accepted,
    remaining_capacity:
      p?.remaining_capacity != null
        ? Math.max(Number(p.remaining_capacity) || 0, 0)
        : Math.max(capacity - accepted, 0),
    status: p?.status || "open",
    project_type: p?.project_type || "",
    custom_project_type: p?.custom_project_type || "",
    role: p?.role || null,
    creator: p?.creator || null,
    createdAt: p?.created_at || p?.createdAt || null,
    updatedAt: p?.updated_at || p?.updatedAt || null,
  };
}

function normalizeRequest(r) {
  return {
    id: r?.public_id || r?.id,
    projectId: r?.project,
    projectTitle: r?.project_title || "",
    projectImage: r?.project_image || null,
    status: r?.status || "pending",
    message: r?.message || "",
    responseMessage: r?.response_message || "",
    applicantUsername: r?.applicant_username || "",
    applicantPublicId: r?.applicant_public_id || "",
    createdAt: r?.created_at || r?.createdAt || null,
    updatedAt: r?.updated_at || r?.updatedAt || null,
  };
}

function toProjectPayload(data) {
  const payload = {};
  if (data.title !== undefined) payload.title = String(data.title).trim();
  if (data.goal !== undefined) payload.goal = String(data.goal).trim();
  if (data.description !== undefined) payload.description = String(data.description).trim();
  if (data.capacity !== undefined) payload.capacity = Number(data.capacity);
  if (data.status !== undefined) payload.status = data.status;
  if (data.project_type !== undefined) payload.project_type = data.project_type;
  if (data.custom_project_type !== undefined) payload.custom_project_type = data.custom_project_type;

  const rawSkills = data.skills ?? data.requiredSkills;
  if (rawSkills !== undefined) {
    payload.skills = Array.isArray(rawSkills)
      ? rawSkills.map((s) => String(s).trim()).filter(Boolean)
      : String(rawSkills || "")
          .split(/[,،]/)
          .map((s) => s.trim())
          .filter(Boolean);
  }
  // undefined preserves the current selection. null restores automatic mode.
  if (data.image === null) {
    payload.avatar = null;
    payload.cover_id = null;
  } else if (Number.isInteger(data.image)) {
    payload.avatar = null;
    payload.cover_id = data.image;
  }
  if (data.image instanceof File) {
    const form = new FormData();
    for (const [key, value] of Object.entries(payload)) {
      if (Array.isArray(value)) {
        value.forEach((item, index) => form.append(`${key}[${index}]`, item));
      } else {
        form.append(key, value);
      }
    }
    form.append("cover_id", "");
    form.append("avatar", data.image);
    return form;
  }
  return payload;
}

export async function getMyProjects() {
  try {
    const data = await apiRequest(projectsEndpoint("/my/"));
    return asList(data).map(normalizeProject);
  } catch (error) {
    throw toFriendlyProjectError(error, "بارگذاری پروژه‌های شما انجام نشد.");
  }
}

export async function getIncomingRequestCounts() {
  try {
    const stats = await apiRequest("/api/applications/requests/stats/");
    const map = {};
    for (const item of stats?.projects_to_review || []) {
      if (item?.project_public_id) {
        map[String(item.project_public_id)] = Number(item.pending_count) || 0;
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function createProject(projectData) {
  try {
    const res = await apiRequest(projectsEndpoint("/"), {
      method: "POST",
      body: toProjectPayload(projectData),
    });
    emitChange();
    return normalizeProject(res);
  } catch (error) {
    throw toFriendlyProjectError(error, "ایجاد پروژه انجام نشد.", { profileOnForbidden: true });
  }
}

export async function getProjectById(projectId) {
  try {
    const res = await apiRequest(projectsEndpoint(`/${encodeURIComponent(projectId)}/`));
    return normalizeProject(res);
  } catch (error) {
    throw toFriendlyProjectError(error, "بارگذاری پروژه انجام نشد.");
  }
}

export async function updateProject(projectId, updates) {
  try {
    const res = await apiRequest(projectsEndpoint(`/${encodeURIComponent(projectId)}/`), {
      method: "PATCH",
      body: toProjectPayload(updates),
    });
    emitChange();
    return normalizeProject(res);
  } catch (error) {
    throw toFriendlyProjectError(error, "به‌روزرسانی پروژه انجام نشد.");
  }
}

export async function closeProject(projectId) {
  return updateProject(projectId, { status: "closed" });
}

export async function deleteProject(projectId) {
  try {
    await apiRequest(projectsEndpoint(`/${encodeURIComponent(projectId)}/`), {
      method: "DELETE",
    });
    emitChange();
  } catch (error) {
    throw toFriendlyProjectError(error, "حذف پروژه انجام نشد.");
  }
}

export async function getProjectRequests(projectId) {
  try {
    const data = await apiRequest(
      `/api/applications/requests/incoming/?project=${encodeURIComponent(projectId)}`
    );
    return asList(data).map(normalizeRequest);
  } catch (error) {
    throw toFriendlyProjectError(error, "بارگذاری درخواست‌های عضویت انجام نشد.");
  }
}

export async function updateRequestStatus(requestId, status) {
  try {
    const res = await apiRequest(`/api/applications/requests/${encodeURIComponent(requestId)}/`, {
      method: "PATCH",
      body: { status },
    });
    emitChange();
    const normalized = normalizeRequest(res);
    return {
      ...normalized,
      id: normalized.id || requestId,
      status: normalized.status || status,
    };
  } catch (error) {
    throw toFriendlyProjectError(error, "ثبت تصمیم انجام نشد.");
  }
}
