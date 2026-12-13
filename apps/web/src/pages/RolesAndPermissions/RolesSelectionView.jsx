import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Autocomplete,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SecurityOutlinedIcon from "@mui/icons-material/SecurityOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { permissionService } from "../../services/permissionService";
import { CreateRoleModal } from "./components/CreateRoleModal";
import { hasPermission } from "../../utils/permissionUtils";
import { ROUTES } from "../../utils/constants";

export const RolesSelectionView = () => {
  const navigate = useNavigate();
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const canCreateRole = hasPermission("rolespermission-add");
  const canDeleteRole = hasPermission("rolespermission-delete");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notification, setNotification] = useState(null);

  const fetchRoles = async (preferredRole = null) => {
    setLoading(true);
    try {
      const data = await permissionService.getAllRoles();
      const roleList = Array.isArray(data) ? data : [];
      setRoles(roleList);
      if (preferredRole && roleList.includes(preferredRole)) {
        setSelectedRole(preferredRole);
      } else if (roleList.length > 0 && !selectedRole) {
        setSelectedRole(roleList[0]);
      } else if (roleList.length === 0) {
        setSelectedRole(null);
      }
    } catch (err) {
      console.error("Failed to load roles", err);
      setRoles([]);
      setSelectedRole(null);
      setNotification({
        type: "error",
        message: "Failed to load roles from server.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const handleProceed = () => {
    if (!selectedRole) return;
    navigate(`/roles-permission/${encodeURIComponent(selectedRole)}`);
  };

  const handleRoleCreated = (newRole) => {
    navigate(`/roles-permission/${encodeURIComponent(newRole)}`);
  };

  const handleDeleteRole = async () => {
    if (!selectedRole || !canDeleteRole) return;
    setDeleting(true);
    try {
      await permissionService.deleteRole(selectedRole);
      setDeleteConfirmOpen(false);
      setNotification({
        type: "success",
        message: `Role "${selectedRole}" has been deleted.`,
      });
      setSelectedRole(null);
      await fetchRoles();
    } catch (err) {
      console.error("Failed to delete role", err);
      setNotification({
        type: "error",
        message: err.message || "Failed to delete role",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box sx={{ width: "100%", px: { xs: 2, md: 3 }, pt: 2, pb: 3 }}>
      {notification && (
        <Alert
          severity={notification.type}
          onClose={() => setNotification(null)}
          sx={{ mb: 3 }}
        >
          {notification.message}
        </Alert>
      )}

      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: "1px solid #E5E7EB",
          boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.05)",
          bgcolor: "#fff",
        }}
      >
        <CardContent sx={{ p: { xs: 3, md: 5 } }}>
          {/* Header */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
            sx={{ mb: 4 }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 2,
                  bgcolor: "rgba(7, 46, 119, 0.08)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <SecurityOutlinedIcon sx={{ color: "#072E77", fontSize: 28 }} />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: "#1F2937" }}>
                  Roles & Permission Management
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Select a role to view and configure its screen-level and action-level access.
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <Tooltip title="Refresh roles list">
                <span>
                  <IconButton
                    onClick={() => fetchRoles(selectedRole)}
                    disabled={loading}
                    data-testid="btn-refresh-roles"
                    sx={{
                      color: "#072E77",
                      border: "1px solid #D1D5DB",
                      borderRadius: 2,
                      p: 1,
                      "&:hover": { bgcolor: "rgba(7, 46, 119, 0.04)" },
                    }}
                  >
                    <RefreshIcon />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip
                title={
                  !canCreateRole
                    ? "You do not have permission to create roles"
                    : ""
                }
              >
                <span>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => {
                      if (canCreateRole) setCreateModalOpen(true);
                    }}
                    data-testid="btn-create-new-role"
                    disabled={!canCreateRole}
                    sx={{
                      bgcolor: "#FF4A00",
                      "&:hover": { bgcolor: "#e04200" },
                      textTransform: "none",
                      fontWeight: 600,
                      borderRadius: 2,
                      px: 2.5,
                      py: 1,
                      "&.Mui-disabled": {
                        bgcolor: "#E5E7EB",
                        color: "#9CA3AF",
                      },
                    }}
                  >
                    Create New Role
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          <Divider sx={{ mb: 4 }} />

          {/* Role Selection Form */}
          {loading ? (
            <Stack alignItems="center" py={6}>
              <CircularProgress size={36} sx={{ color: "#072E77" }} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Loading roles...
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={4}>
              <Box>
                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 600, color: "#374151", mb: 1 }}
                >
                  Select Existing Role:
                </Typography>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={2}
                  alignItems="stretch"
                >
                  <Autocomplete
                    value={selectedRole}
                    onChange={(_, newValue) => setSelectedRole(newValue)}
                    options={roles}
                    fullWidth
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder="Choose or search a role..."
                        variant="outlined"
                        data-testid="role-autocomplete-input"
                      />
                    )}
                  />

                  {selectedRole && (
                    <Tooltip
                      title={
                        !canDeleteRole
                          ? "You do not have permission to delete roles"
                          : ""
                      }
                    >
                      <span>
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteOutlineIcon />}
                          onClick={() => {
                            if (canDeleteRole) setDeleteConfirmOpen(true);
                          }}
                          data-testid="btn-delete-role"
                          disabled={
                            !canDeleteRole ||
                            selectedRole === "Admin" ||
                            selectedRole === "Default"
                          }
                          sx={{
                            textTransform: "none",
                            borderRadius: 2,
                            minWidth: 120,
                            px: 2,
                          }}
                        >
                          Delete
                        </Button>
                      </span>
                    </Tooltip>
                  )}
                </Stack>
              </Box>

              {/* Action Buttons */}
              <Stack direction="row" justifyContent="flex-end" spacing={2} pt={2}>
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardIcon />}
                  onClick={handleProceed}
                  disabled={!selectedRole}
                  data-testid="btn-proceed"
                  sx={{
                    bgcolor: "#072E77",
                    "&:hover": { bgcolor: "#051f52" },
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 2,
                    px: 4,
                    py: 1.2,
                    fontSize: 15,
                  }}
                >
                  Proceed to Permissions
                </Button>
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Create Role Modal */}
      <CreateRoleModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onRoleCreated={handleRoleCreated}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Delete Role?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to delete the role <strong>"{selectedRole}"</strong>?
            This will permanently remove all assigned screen permissions.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setDeleteConfirmOpen(false)}
            variant="outlined"
            disabled={deleting}
            sx={{ textTransform: "none", borderRadius: 1.5 }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteRole}
            variant="contained"
            color="error"
            disabled={deleting}
            sx={{ textTransform: "none", borderRadius: 1.5 }}
          >
            {deleting ? "Deleting..." : "Yes, Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
