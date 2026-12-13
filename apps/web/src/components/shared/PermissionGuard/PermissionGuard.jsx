import React from "react";
import { Tooltip } from "@mui/material";
import { hasPermission } from "../../../utils/permissionUtils";

/**
 * Reusable permission wrapper that conditionally disables or hides child elements.
 *
 * @param {string} perm - Required permission string (e.g. "employee-add", "branch-edit").
 * @param {"disable"|"hide"} [mode="disable"] - Whether to disable or hide the child when unauthorized.
 * @param {string} [tooltip="You do not have permission to perform this action"] - Tooltip message shown when disabled.
 * @param {React.ReactNode} children - The button, icon, or control to protect.
 */
export const PermissionGuard = ({
  perm,
  mode = "disable",
  tooltip = "You do not have permission to perform this action",
  children,
}) => {
  const allowed = hasPermission(perm);

  if (allowed) {
    return <>{children}</>;
  }

  if (mode === "hide") {
    return null;
  }

  return (
    <Tooltip title={tooltip} arrow>
      <span style={{ display: "inline-flex", cursor: "not-allowed" }}>
        {React.isValidElement(children)
          ? React.cloneElement(children, {
              disabled: true,
              onClick: undefined,
              style: { pointerEvents: "none", ...(children.props.style || {}) },
            })
          : children}
      </span>
    </Tooltip>
  );
};

export default PermissionGuard;
