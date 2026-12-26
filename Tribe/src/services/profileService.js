import { useEffect, useState } from "react";
import { ApiError, request as apiRequest } from "./apiClient";
import { emitChange, subscribe } from "./store";
import { getToken, readStored, updateStoredUser } from "../utils/tokenStorage";

const API_PROFILE_KEY = "tribe_api_profile";
const ENGLISH_SKILL_RE = /^[A-Za-z0-9][A-Za-z0-9 .+#/&()_-]*$/;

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

function toFriendlyProfileError(error, fallback) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return new Error("برای مشاهده یا ویرایش پروفایل باید وارد حساب کاربری شوید.");
    }
    const raw = extractFirstError(error.data);
    const lower = raw.toLowerCase();
    if (lower.includes("already taken")) {
      return new Error("این نام کاربری قبلاً انتخاب شده است.");
    }
    if (lower.includes("english characters only")) {
      return new Error("نام مهارت‌ها باید با حروف انگلیسی نوشته شود (مثلاً React یا Django).");
    }
    if (lower.includes("at least one skill")) {
      return new Error("حداقل یک مهارت انگلیسی وارد کنید.");
    }
    if (lower.includes("at least one mentoring skill")) {
      return new Error("وقتی «آماده‌ی کمک به دیگران هستم» فعال است، حداقل یک مهارت انگلیسی در بخش کمک‌ها وارد کنید.");
    }
    if (lower.includes("job title") && lower.includes("required")) {
      return new Error("وارد کردن عنوان شغلی (عنوان کوتاه) الزامی است.");
    }
    if (lower.includes("job title") && lower.includes("2 characters")) {
      return new Error("عنوان شغلی باید حداقل ۲ کاراکتر باشد.");
    }
    if (lower.includes("username") && lower.includes("3 characters")) {
      return new Error("نام کاربری باید حداقل ۳ کاراکتر باشد.");
    }
    if (raw) return new Error(raw);
  }
  return new Error(error?.message || fallback);
}

function emptyApiProfile(user, exists = false) {
  const username = user?.username || "";
  return {
    exists,
    public_id: user?.profile_public_id || null,
    name: username || user?.email || "کاربر",
    username,
    headline: "",
    bio: "",
    summary: "",
    about: "",
    avatarUrl: "",
    skills: [],
    skillsDescription: "",
    mentoringSkills: [],
    helpTopics: [],
    links: {
      github: "",
      linkedin: "",
      email: user?.email || ""
    },
    openToCollab: { enabled: false, note: "" },
    availableToHelp: { enabled: false, note: "" },
  };
}

function normalizeBackendProfile(data, user) {
  const links = data?.contact_links || {};
  const mentoringSkills = Array.isArray(data?.mentoring_skills)
    ? data.mentoring_skills
    : [];

  return {
    exists: true,
    public_id: data?.public_id || user?.profile_public_id || null,
    name: data?.name || user?.username || "کاربر",
    username: data?.username || user?.username || "",
    headline: data?.job_title || "",
    bio: data?.bio || "",
    summary: "",
    about: data?.bio || "",
    avatarUrl:
      data?.avatar && !String(data.avatar).includes("default-avatar")
        ? data.avatar
        : "",
    skills: Array.isArray(data?.skills) ? data.skills : [],
    skillsDescription: data?.skills_description || "",
    mentoringSkills,
    helpTopics: data?.additional_information
      ? String(data.additional_information).split("\n").filter(Boolean)
      : [],
    links: {
      github: links.github || "",
      linkedin: links.linkedin || "",
      email: links.email || "",
    },
    openToCollab: {
      enabled: Boolean(data?.open_to_collaboration),
      note: data?.collaboration_description || "",
    },
    availableToHelp: {
      enabled: Boolean(data?.open_to_mentoring),
      note: mentoringSkills.join("\n"),
    },
  };
}

function ownerKey(user) {
  return String(
    user?.email || user?.username || ""
  ).toLowerCase();
}

function readCachedApiProfile(user) {
  try {
    const raw = JSON.parse(
      localStorage.getItem(API_PROFILE_KEY)
    );

    if (!raw || typeof raw !== "object") return null;

    if (user && raw.owner && raw.owner !== ownerKey(user)) {
      return null;
    }

    return raw.profile || null;
  } catch {
    return null;
  }
}

function writeCachedApiProfile(profile, user) {
  try {
    localStorage.setItem(
      API_PROFILE_KEY,
      JSON.stringify({
        owner: ownerKey(user),
        profile
      })
    );

    emitChange();
  } catch {
    /* ignore storage failures */
  }
}

export function clearCachedApiProfile() {
  try {
    localStorage.removeItem(API_PROFILE_KEY);
    emitChange();
  } catch {
    /* ignore */
  }
}

let inflightProfileFetch = null;

export async function fetchMyProfile(authUser) {
  const user = authUser || readStored().user;

  if (!getToken()) {
    return emptyApiProfile(user, false);
  }

  if (!inflightProfileFetch) {
    inflightProfileFetch = (async () => {
      try {
        const data = await apiRequest("/api/users/me/");
        const profileData = data?.profile;

        if (!profileData) {
          const starter = emptyApiProfile(user, false);
          writeCachedApiProfile(starter, user);
          return starter;
        }

        const normalized = normalizeBackendProfile(profileData, user);
        writeCachedApiProfile(normalized, user);

        return normalized;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          const starter = emptyApiProfile(user, false);

          writeCachedApiProfile(starter, user);

          return starter;
        }

        throw toFriendlyProfileError(
          error,
          "دریافت پروفایل با خطا مواجه شد."
        );
      } finally {
        inflightProfileFetch = null;
      }
    })();
  }

  return inflightProfileFetch;
}

export async function saveMyProfile(values, previousProfile) {
  const stored = readStored();
  const authUser = stored.user;

  const cleanName = (values.name || "").trim();
  const cleanHeadline = (values.headline || "").trim();

  const cleanUsername = (values.username || "")
    .trim()
    .replace(/^@/, "");

  const cleanSkills = (
    Array.isArray(values.skills) ? values.skills : []
  )
    .map((s) => String(s).trim())
    .filter(Boolean);

  const mentoringEnabled = Boolean(
    values.availableToHelp?.enabled
  );

  const nextMentoring = (
    Array.isArray(values.mentoringSkills) ? values.mentoringSkills : []
  )
    .map((s) => String(s).trim())
    .filter(Boolean);

  if (cleanName.length < 2) {
    throw new Error(
      "نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد."
    );
  }

  if (cleanHeadline.length < 2) {
    throw new Error(
      "عنوان شغلی (عنوان کوتاه) باید حداقل ۲ کاراکتر باشد."
    );
  }

  if (cleanSkills.length === 0) {
    throw new Error("حداقل یک مهارت انگلیسی اضافه کنید.");
  }
  if (cleanSkills.length > 20) {
    throw new Error("حداکثر می‌توانید ۲۰ مهارت اضافه کنید.");
  }
  if (mentoringEnabled && nextMentoring.length === 0) {
    throw new Error(
      "وقتی «آماده‌ی کمک به دیگران هستم» فعال است، حداقل یک مهارت انگلیسی وارد کنید."
    );
  }

  const body = {
    name: cleanName,
    job_title: cleanHeadline,
    bio: (values.about || values.summary || "")
      .trim()
      .slice(0, 300),

    skills: cleanSkills,
    skills_description: (values.skillsDescription || "")
      .trim()
      .slice(0, 1000),

    contact_links: {
      email: (values.links?.email || "").trim(),
      linkedin: (values.links?.linkedin || "").trim(),
      github: (values.links?.github || "").trim(),
    },

    open_to_collaboration: Boolean(
      values.openToCollab?.enabled
    ),

    collaboration_description: (
      values.openToCollab?.note || ""
    )
      .trim()
      .slice(0, 500),

    open_to_mentoring: mentoringEnabled,

    additional_information: (
      Array.isArray(values.helpTopics)
        ? values.helpTopics.join("\n")
        : String(values.helpTopics || "")
    )
      .trim()
      .slice(0, 1000),
  };

  if (cleanUsername) {
    body.username = cleanUsername;
  }

  const exists = Boolean(previousProfile?.exists);

  if (exists) {
    const prevList = Array.isArray(
      previousProfile?.mentoringSkills
    )
      ? previousProfile.mentoringSkills
      : [];

    const prevSet = new Map(
      prevList.map((s) => [s.toLowerCase(), s])
    );

    const nextSet = new Map(
      nextMentoring.map((s) => [s.toLowerCase(), s])
    );

    const addMentoring = [...nextSet.entries()]
      .filter(([k]) => !prevSet.has(k))
      .map(([, v]) => v);

    const removeMentoring = [...prevSet.entries()]
      .filter(([k]) => !nextSet.has(k))
      .map(([, v]) => v);

    if (addMentoring.length) {
      body.add_mentoring_skills = addMentoring;
    }

    if (removeMentoring.length) {
      body.remove_mentoring_skills = removeMentoring;
    }

    if (
      !values.avatarFile &&
      !values.avatarUrl &&
      previousProfile?.avatarUrl
    ) {
      body.avatar = null;
    }
  } else {
    body.mentoring_skills = nextMentoring;
  }

  let savedRaw;

  try {
    if (exists) {
      savedRaw = await apiRequest("/api/users/me/", { method: "PATCH", body });
      savedRaw = await apiRequest("/api/users/profile/", {
        method: "PATCH",
        body,
      });
    } else {
      const res = await apiRequest("/api/users/me/profile/", {
        method: "POST",
        body,
      });

      savedRaw = res?.profile || res;
    }

    if (values.avatarFile) {
      const formData = new FormData();

      formData.append("avatar", values.avatarFile);
      savedRaw = await apiRequest("/api/users/me/", { method: "PATCH", body: formData });
      savedRaw = await apiRequest("/api/users/profile/", {
        method: "PATCH",
        body: formData,
      });
    }
  } catch (error) {
    throw toFriendlyProfileError(
      error,
      "ذخیره‌ی تغییرات پروفایل انجام نشد."
    );
  }

  const nextUser = {
    ...(authUser || {}),

    username:
      savedRaw?.username ||
      cleanUsername ||
      authUser?.username ||
      "",

    profile_public_id:
      savedRaw?.public_id ||
      authUser?.profile_public_id ||
      null,
  };

  if (stored.token) {
    updateStoredUser(nextUser);
  }
  const profileData = savedRaw.profile ?? savedRaw;
  const normalized = normalizeBackendProfile(profileData, nextUser);

  writeCachedApiProfile(normalized, nextUser);

  return normalized;
}

export function useHeaderIdentity(authUser) {
  const [, setTick] = useState(0);

  useEffect(
    () => subscribe(() => setTick((t) => t + 1)),
    []
  );

  useEffect(() => {
    if (!getToken()) return undefined;

    const cached = readCachedApiProfile(authUser);

    if (!cached) {
      fetchMyProfile(authUser).catch(() => {});
    }

    return undefined;
  }, [authUser]);

  const cached = readCachedApiProfile(authUser);

  if (cached) return cached;

  return emptyApiProfile(
    authUser,
    Boolean(authUser?.profile_public_id)
  );
}

export async function fetchPublicProfile(publicId) {
  try {
    const data = await apiRequest(
      `/api/users/${encodeURIComponent(publicId)}/profile/`,
      { auth: false }
    );

    return normalizeBackendProfile(data, null);
  } catch (error) {
    throw new Error(
      error?.message || "دریافت پروفایل کاربر با خطا مواجه شد."
    );
  }
}

export async function deleteMyAccount() {
  try {
    await apiRequest("/api/users/account/delete/", {
      method: "DELETE",
    });
    clearCachedApiProfile();
  } catch (error) {
    throw toFriendlyProfileError(
      error,
      "حذف حساب کاربری با خطا مواجه شد. لطفاً دوباره تلاش کنید."
    );
  }
}

export async function searchUsers(query) {
  const clean = String(query || "").trim().replace(/^@/, "");
  if (clean.length < 2) return [];
  const data = await apiRequest(
    `/api/users/explore/?search=${encodeURIComponent(clean)}`
  );
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
    ? data.results
    : [];

  return list.map((item) => normalizeBackendProfile(item, null));
}
