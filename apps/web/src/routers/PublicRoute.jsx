import { Navigate } from "react-router-dom";
import { authService } from "../services/auth/authService";
import { ROUTES, isDialerRole } from "../utils/constants";

export const PublicRoute = ({ children }) => {
  if (authService.isAuthenticated()) {
    const profile = authService.getProfile();
    const isDialer = isDialerRole(profile?.role, profile?.userName);
    return <Navigate to={isDialer ? (ROUTES.execution || "/execution") : (ROUTES.dashboard || "/dashboard")} replace />;
  }

  return children;
};
