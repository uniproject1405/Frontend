import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth.js";

// Signed-out visitors on private routes are sent to the landing page first.
export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
