import { ApiError, request } from "./apiClient";
import { emitChange } from "./store";
import { getToken } from "../utils/tokenStorage";
import { getProfile } from "./currentUser";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const ENTRIES_KEY = "tribe_skillswap_entries";

const SEED_ENTRIES = [
  {
    public_id: "ss-entry-1",
    skill_name: "Django",
    title: "مرور معماری API و احراز هویت JWT",
    description: "می‌خوام ساختار سریالایزرها و تست‌نویسی در جنگو رو با یک بک‌اندکار با‌تجربه یاد بگیرم.",
    is_active: true,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

const SEED_PEOPLE = [
  {
    public_id: "user-sara",
    username: "sara_m",
    name: "سارا محمدی",
    job_title: "مهندس بک‌اند و پایتون",
    bio: "۴ سال تجربه طراحی API با Django REST Framework و PostgreSQL. خوشحال می‌شم در ازای یادگیری طراحی UI کمک کنم.",
    types: ["mentor", "seeker"],
    mentoring_skills: ["Django", "PostgreSQL", "Docker"],
    learning_needs: [
      {
        public_id: "ln-1",
        skill_name: "Figma",
        title: "اصول طراحی سیستم دیزاین در فیگما",
        description: "دنبال یادگیری ساخت کامپوننت‌های منظم و متغیرهای رنگ هستم.",
      },
    ],
    avatar: null,
    open_to_mentoring: true,
    additional_information: "عصرهای سه‌شنبه و پنج‌شنبه آزادم.",
  },
  {
    public_id: "user-ali",
    username: "ali_r",
    name: "علی رضایی",
    job_title: "طراح محصول و UI/UX",
    bio: "تمرکز روی تجربه کاربری ساده، وایرفریمینگ و دیزاین سیستم در فیگما.",
    types: ["mentor"],
    mentoring_skills: ["Figma", "UI/UX", "Design Systems"],
    learning_needs: [],
    avatar: null,
    open_to_mentoring: true,
    additional_information: "",
  },
  {
    public_id: "user-mina",
    username: "mina_k",
    name: "مینا کریمی",
    job_title: "توسعه‌دهنده فرانت‌اند",
    bio: "توسعه رابط‌های وب با React و TypeScript و تست‌نویسی.",
    types: ["seeker"],
    mentoring_skills: [],
    learning_needs: [
      {
        public_id: "ln-2",
        skill_name: "TypeScript",
        title: "تایپ‌گذاری پیشرفته در هوک‌های ری‌اکت",
        description: "در مدیریت جنریک‌ها و تایپ فرم‌ها نیاز به راهنمایی عملی دارم.",
      },
    ],
    avatar: null,
    open_to_mentoring: false,
    additional_information: "",
  },
  {
    public_id: "user-kian",
    username: "kian_b",
    name: "کیان بهرامی",
    job_title: "متخصص DevOps و کلود",
    bio: "راه‌اندازی CI/CD، لینوکس و کانتینرها برای پروژه‌های دانشجویی و استارتاپی.",
    types: ["mentor", "seeker"],
    mentoring_skills: ["Linux", "GitHub Actions", "Nginx"],
    learning_needs: [
      {
        public_id: "ln-3",
        skill_name: "React",
        title: "ساخت داشبورد مانیتورینگ ساده با ری‌اکت",
        description: "می‌خوام یک رابط سبک برای دیدن لاگ سرورها بسازم.",
      },
    ],
    avatar: null,
    open_to_mentoring: true,
    additional_information: "",
  },
];

function asList(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
}

function readLocalEntries() {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(SEED_ENTRIES));
      return SEED_ENTRIES;
    }
    return JSON.parse(raw) || [];
  } catch {
    return SEED_ENTRIES;
  }
}

function writeLocalEntries(list) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(list));
  emitChange();
}

function extractMsg(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;
  for (const val of Object.values(data)) {
    if (Array.isArray(val) && val.length) return String(val[0]);
    if (typeof val === "string") return val;
  }
  return "";
}

function toFriendlyError(error, fallback) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      const err = new Error("برای دسترسی به بخش تبادل مهارت ابتدا وارد حساب کاربری شوید.");
      err.authRequired = true;
      return err;
    }
    if (error.status === 404) {
      const err = new Error("سرویس تبادل مهارت هنوز روی سرور فعال نشده است.");
      err.notDeployed = true;
      return err;
    }
    const raw = extractMsg(error.data);
    if (raw.toLowerCase().includes("already have an entry")) {
      return new Error("درخواستی با همین مهارت و عنوان از قبل ثبت کرده‌اید.");
    }
    if (raw) return new Error(raw);
  }
  return new Error(error?.message || fallback);
}

export async function getSkillSwapPeople({ search = "", skill = "", type = "all" } = {}) {
  if (!USE_MOCK) {
    if (!getToken()) {
      const err = new Error("برای مشاهده هم‌تیمی‌های تبادل مهارت ابتدا وارد شوید.");
      err.authRequired = true;
      throw err;
    }
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (skill.trim()) params.set("skill", skill.trim());
    if (type && type !== "all") params.set("type", type);
    const query = params.toString();
    try {
      const data = await request(`/api/skillswap/people/${query ? `?${query}` : ""}`);
      return asList(data);
    } catch (error) {
      throw toFriendlyError(error, "دریافت فهرست تبادل مهارت انجام نشد.");
    }
  }

  const profile = getProfile();
  const myEntries = readLocalEntries().filter((e) => e.is_active);
  const myCard = {
    public_id: "user-niusha",
    username: "niusha",
    name: profile.name || "نیوشا گیلانی",
    job_title: profile.headline || "توسعه‌دهنده فرانت‌اند",
    bio: profile.bio || "",
    types: [
      ...(profile.skills?.length ? ["mentor"] : []),
      ...(myEntries.length ? ["seeker"] : []),
    ],
    mentoring_skills: profile.skills || [],
    learning_needs: myEntries,
    avatar: profile.avatarUrl || null,
    open_to_mentoring: Boolean(profile.skills?.length),
    additional_information: "",
  };

  const all = [myCard, ...SEED_PEOPLE].filter((p) => p.types.length > 0);
  const q = search.trim().toLowerCase();
  const s = skill.trim().toLowerCase();

  return all.filter((person) => {
    const matchesType = type === "all" || person.types.includes(type);
    const matchesSkill =
      !s ||
      person.mentoring_skills.some((k) => k.toLowerCase().includes(s)) ||
      person.learning_needs.some((e) => e.skill_name.toLowerCase().includes(s));
    const matchesSearch =
      !q ||
      [
        person.name,
        person.username,
        person.job_title,
        person.bio,
        ...person.mentoring_skills,
        ...person.learning_needs.flatMap((e) => [e.skill_name, e.title, e.description]),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    return matchesType && matchesSkill && matchesSearch;
  });
}

export async function getMySkillSwapEntries() {
  if (!USE_MOCK) {
    if (!getToken()) return [];
    try {
      const data = await request("/api/skillswap/my-entries/");
      return asList(data);
    } catch (error) {
      throw toFriendlyError(error, "دریافت درخواست‌های یادگیری شما انجام نشد.");
    }
  }
  return readLocalEntries();
}

export async function createSkillSwapEntry({ skill_name, title, description = "", is_active = true }) {
  const payload = {
    skill_name: skill_name.trim(),
    title: title.trim(),
    description: description.trim(),
    is_active: Boolean(is_active),
  };

  if (!USE_MOCK) {
    try {
      const created = await request("/api/skillswap/my-entries/", {
        method: "POST",
        body: payload,
      });
      emitChange();
      return created;
    } catch (error) {
      throw toFriendlyError(error, "ثبت درخواست مهارت انجام نشد.");
    }
  }

  const list = readLocalEntries();
  if (
    list.some(
      (e) =>
        e.skill_name.toLowerCase() === payload.skill_name.toLowerCase() &&
        e.title.toLowerCase() === payload.title.toLowerCase()
    )
  ) {
    throw new Error("درخواستی با همین مهارت و عنوان از قبل ثبت کرده‌اید.");
  }
  const now = new Date().toISOString();
  const entry = {
    public_id: crypto.randomUUID(),
    ...payload,
    created_at: now,
    updated_at: now,
  };
  writeLocalEntries([entry, ...list]);
  return entry;
}

export async function updateSkillSwapEntry(publicId, patch) {
  if (!USE_MOCK) {
    try {
      const updated = await request(`/api/skillswap/my-entries/${encodeURIComponent(publicId)}/`, {
        method: "PATCH",
        body: patch,
      });
      emitChange();
      return updated;
    } catch (error) {
      throw toFriendlyError(error, "به‌روزرسانی درخواست انجام نشد.");
    }
  }

  const list = readLocalEntries();
  const next = list.map((item) =>
    item.public_id === publicId ? { ...item, ...patch, updated_at: new Date().toISOString() } : item
  );
  writeLocalEntries(next);
  return next.find((item) => item.public_id === publicId);
}

export async function deleteSkillSwapEntry(publicId) {
  if (!USE_MOCK) {
    try {
      await request(`/api/skillswap/my-entries/${encodeURIComponent(publicId)}/`, {
        method: "DELETE",
      });
      emitChange();
      return;
    } catch (error) {
      throw toFriendlyError(error, "حذف درخواست انجام نشد.");
    }
  }

  writeLocalEntries(readLocalEntries().filter((item) => item.public_id !== publicId));
}
