import { getToken } from "../utils/tokenStorage";
import { request } from "./apiClient";

export async function getPublicStats() {
  return request("/api/projects/public-stats/", { auth: false });
}

export async function getSitePage(slug) {
  return request(`/api/site/pages/${encodeURIComponent(slug)}/`, { auth: false });
}

export async function submitFeedback({ category = "feedback", name, email, subject = "", message }) {
  return request("/api/site/feedback/", {
    method: "POST",
    auth: Boolean(getToken()),
    body: {
      category,
      name: String(name || "").trim(),
      email: String(email || "").trim(),
      subject: String(subject || "").trim(),
      message: String(message || "").trim(),
    },
  });
}
