// Real project API adapter. All protected calls go through apiClient so JWT
// attachment, refresh-token rotation, and concurrent-401 handling are shared.
import { request } from "./apiClient.js";

const PROJECTS_PATH = "/api/projects";

export async function getMyProjects({ signal } = {}) {
  return request(`${PROJECTS_PATH}/my/`, { signal });
}

export async function createProject(projectData) {
  return request(`${PROJECTS_PATH}/`, { method: "POST", body: projectData });
}

export async function getProjectById(projectId) {
  return request(`${PROJECTS_PATH}/${encodeURIComponent(projectId)}/`);
}

export async function updateProject(projectId, updates) {
  return request(`${PROJECTS_PATH}/${encodeURIComponent(projectId)}/`, {
    method: "PATCH",
    body: updates,
  });
}

export async function closeProject(projectId) {
  return updateProject(projectId, { status: "closed" });
}

export async function getProjectRequests(projectId) {
  const query = new URLSearchParams({ project: projectId });
  return request(`/api/applications/requests/incoming/?${query.toString()}`);
}

export async function updateRequestStatus(requestId, status) {
  return request(`/api/applications/requests/${encodeURIComponent(requestId)}/`, {
    method: "PATCH",
    body: { status },
  });
}
