import React from "react";
import { hasPermission } from "../utils/permissionUtils";
import { AccessDenied } from "./AccessDenied";

export const PermissionRoute = ({ permission, children }) => {
  if (permission && !hasPermission(permission)) {
    return <AccessDenied />;
  }

  return children;
};
