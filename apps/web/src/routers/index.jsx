import { createBrowserRouter } from "react-router-dom";
import { Layout } from "../components/shared/Layout";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicRoute } from "./PublicRoute";
import { PermissionRoute } from "./PermissionRoute";
import { routeConfig } from "./routeConfig";                                                            

const guardMap = {
  protected: ProtectedRoute,
  public: PublicRoute,
};

export const appRouter = createBrowserRouter(
  routeConfig.map(({
    path,
    element,
    guard,
    permission,
    showTopbar = true,
    showSidebar = true,
    showFooter = true,
  }) => {
    const GuardComponent = guard ? guardMap[guard] : null;
    // Permission is checked inside the auth guard so logged-out users are redirected to login, not shown Access Denied.
    const guarded = permission ? <PermissionRoute permission={permission}>{element}</PermissionRoute> : element;
    const content = GuardComponent ? <GuardComponent>{guarded}</GuardComponent> : guarded;

    return {
      path,
      element: <Layout showTopbar={showTopbar} showSidebar={showSidebar} showFooter={showFooter}>{content}</Layout>,
    };
  }),
);