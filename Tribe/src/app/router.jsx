import { createBrowserRouter, Navigate } from "react-router";

import PublicLayout from "../layouts/PublicLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import PublicOnlyRoute from "../components/PublicOnlyRoute.jsx";
import Login from "../pages/Login.jsx";
import Signup from "../pages/Signup.jsx";
import ForgotPassword from "../pages/ForgotPassword.jsx";
import ResetPassword from "../pages/ResetPassword.jsx";
import TermsPage from "../pages/TermsPage.jsx";
import NotFound from "../pages/NotFound.jsx";

import Home from "../pages/Home";
import ExploreProjects from "../pages/ExploreProjects";
import ProjectDetails from "../pages/ProjectDetails";
import MyProjects from "../pages/MyProjects";
import ProjectRequests from "../pages/ProjectRequests";
import EditProject from "../pages/EditProject";
import Notifications from "../pages/Notifications";
import Profile from "../pages/Profile";
import PublicProfile from "../pages/PublicProfile.jsx";
import Chat from "../pages/Chat";
import SkillSwap from "../pages/SkillSwap";
import SiteInfoPage from "../pages/SiteInfoPage";
import FeedbackPage from "../pages/FeedbackPage";



// The ONE route table. Add a page here and nowhere else.
const router = createBrowserRouter([
  // Public pages: site header + footer
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/explore", element: <ExploreProjects /> },
      { path: "/users/:publicId/profile", element: <PublicProfile /> },
      { path: "/projects/:projectId", element: <ProjectDetails /> },
      { path: "/skill-swap", element: <SkillSwap /> },
      { path: "/story", element: <SiteInfoPage key="our-story" slug="our-story" /> },
      { path: "/guide", element: <SiteInfoPage key="user-guide" slug="user-guide" /> },
      { path: "/help", element: <SiteInfoPage key="help-center" slug="help-center" /> },
      { path: "/privacy", element: <SiteInfoPage key="privacy" slug="privacy" /> },
      { path: "/contact", element: <FeedbackPage key="contact" category="contact" /> },
      { path: "/feedback", element: <FeedbackPage key="feedback" category="feedback" /> },
    ],
  },

  // Login / signup: only for signed-out visitors (signed-in users are sent on)
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: "/login", element: <Login /> },
      { path: "/signup", element: <Signup /> },
    ],
  },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/reset-password", element: <ResetPassword /> },
  { path: "/terms", element: <TermsPage /> },

  // Signed-in pages: need a login, otherwise redirected to landing page (/)
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/dashboard", element: <Navigate to="/my-projects" replace /> },
      { path: "/my-projects", element: <DashboardLayout><MyProjects /></DashboardLayout> },
      { path: "/my-projects/:projectId/requests", element: <DashboardLayout><ProjectRequests /></DashboardLayout> },
      { path: "/my-projects/:projectId/edit", element: <DashboardLayout><EditProject /></DashboardLayout> },
      { path: "/create-project", element: <DashboardLayout><MyProjects initialCreateOpen /></DashboardLayout> },
      { path: "/chat", element: <DashboardLayout><Chat /></DashboardLayout> },
      { path: "/notifications", element: <DashboardLayout><Notifications /></DashboardLayout> },
      { path: "/profile", element: <DashboardLayout><Profile /></DashboardLayout> },
    ],
  },

  { path: "*", element: <NotFound /> },
]);

export default router;
