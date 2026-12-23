export const PROJECT_TYPES = [
  { value: "startup", label: "استارتاپ" },
  { value: "learning", label: "یادگیری" },
  { value: "research", label: "پژوهش" },
  { value: "personal", label: "پروژه شخصی" },
  { value: "other", label: "سایر" },
];

export const PERSONAL_AND_OTHER = "personal,other";

export function projectTypeLabel(type, custom = "") {
  if (type === "other" && custom.trim()) return custom.trim();
  return PROJECT_TYPES.find(option => option.value === type)?.label || "مشخص نشده";
}

export function validateCustomProjectType(type, custom = "") {
  if (type !== "other") return "";
  const value = custom.trim();
  if (!value) return "نوع پروژه را مشخص کنید.";
  if (value.length > 100 || !/^[A-Za-z0-9][A-Za-z0-9 .+#/&()_-]*$/.test(value)) {
    return "نوع پروژه باید حداکثر ۱۰۰ نویسه و با حروف انگلیسی، اعداد یا نمادهای مجاز باشد.";
  }
  return "";
}

export function exploreTypeUrl(type) {
  return `/explore?${new URLSearchParams({ project_type: type })}`;
}
