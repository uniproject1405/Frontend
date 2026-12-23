// Stable IDs also stored in Project.cover_id. Never reorder existing entries.
export const covers = [
  "برنامه‌نویسی", "استارتاپ", "آموزش", "هوش مصنوعی", "پژوهش", "مالی",
  "عکاسی", "سفر", "موسیقی", "محیط زیست", "معماری", "سلامت",
];

export function coverIndex(id) {
  return Number.isInteger(id) && id >= 0 && id < covers.length ? id : null;
}

export function coverUrl(id) {
  return import.meta.env.BASE_URL + (id == null ? "project-covers/default.webp" : `project-covers/${id}.webp`);
}
