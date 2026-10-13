/**
 * Route guard — redirects to /login when no JWT token is stored.
 *
 * Wrap protected routes with this component via a layout route
 * in the router configuration.
 */

import { Navigate, Outlet } from "react-router-dom";
import { apiClient } from "../api/client";

export default function ProtectedRoute() {
  if (!apiClient.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
