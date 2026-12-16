// Single service boundary used by pages/components — always backed by real API.
export {
  getMyProjects,
  createProject,
  getProjectById,
  updateProject,
  closeProject,
  deleteProject,
  getProjectRequests,
  updateRequestStatus,
  getIncomingRequestCounts,
} from "./apiProjectService";
