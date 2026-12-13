import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Divider,
  Alert,
  Backdrop,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  IconButton,
  Tooltip,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import CancelIcon from "@mui/icons-material/Cancel";
import SaveIcon from "@mui/icons-material/Save";
import RefreshIcon from "@mui/icons-material/Refresh";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import { permissionService } from "../../services/permissionService";
import { TableAccordian } from "./components/TableAccordian";
import {
  CATEGORIES,
  SCREEN_DEFINITIONS,
  buildRolePermissionPayload,
} from "./data/screenPermissionDefinitions";
import { ROUTES } from "../../utils/constants";
import { hasPermission } from "../../utils/permissionUtils";
import { pageBreadcrumbBackHandler } from "../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { ToastMessage } from "../../components/shared/ToastMessage";

const SUCCESS_TOAST = {
  title: "Saved Successfully",
  body: "Your changes have been saved successfully",
};

export const PermissionMatrixView = () => {
  const { role } = useParams();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState("Operation");
  const [payload, setPayload] = useState([]);
  const [initialPayload, setInitialPayload] = useState([]);
  const [isEdit, setIsEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [successToast, setSuccessToast] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const canEditPermissions = hasPermission("rolespermission-edit");

  const loadRolePermissions = async () => {
    setLoading(true);
    try {
      const perms = await permissionService.getRolePermissions(role);
      setPayload(perms);
      setInitialPayload(perms);
    } catch (err) {
      console.error("Failed to load permissions", err);
      setSnackbar({
        open: true,
        message: "Failed to load permissions for this role",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role) {
      loadRolePermissions();
    }
  }, [role]);

  // Check if each category has any permissions assigned
  const categoryHasPermissions = useMemo(() => {
    const map = {};
    CATEGORIES.forEach((cat) => {
      const validPages = new Set(
        (SCREEN_DEFINITIONS[cat] || []).flatMap((g) =>
          g.pages.map((p) => p.name.toLowerCase().replace(/\s+/g, ""))
        )
      );
      map[cat] = payload.some(
        (p) =>
          p.category === cat &&
          validPages.has(String(p.page || "").toLowerCase().replace(/\s+/g, ""))
      );
    });
    return map;
  }, [payload]);

  const handleEdit = () => {
    if (!canEditPermissions) return;
    setIsEdit(true);
  };

  const handleCancelClick = () => {
    setCancelDialogOpen(true);
  };

  const handleConfirmCancel = () => {
    setPayload([...initialPayload]);
    setIsEdit(false);
    setCancelDialogOpen(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const toSave = buildRolePermissionPayload(payload);
      await permissionService.saveRolePermissions(role, toSave);
      setPayload(toSave);
      setInitialPayload([...toSave]);
      setIsEdit(false);
      setSuccessToast(SUCCESS_TOAST);
    } catch (err) {
      console.error("Failed to save permissions", err);
      setSnackbar({
        open: true,
        message: err.message || "Failed to save permissions",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleBackToRoles = () => {
    if (isEdit) {
      setCancelDialogOpen(true);
    } else {
      navigate(ROUTES.rolesPermission || "/roles-permission");
    }
  };

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }

    const timer = setTimeout(() => setSuccessToast(null), 5000);
    return () => clearTimeout(timer);
  }, [successToast]);

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBackToRoles);
    return () => {
      pageBreadcrumbBackHandler.clear();
    };
  }, [isEdit]);

  const activeGroups = SCREEN_DEFINITIONS[activeCategory] || [];

  return (
    <Box sx={{ width: "100%", px: { xs: 2, md: 3 }, pt: 2, pb: 3 }}>
      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: "1px solid #E5E7EB",
          boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.05)",
          bgcolor: "#fff",
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
          {/* Header Row */}
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
            spacing={2}
            sx={{ mb: 3 }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 2,
                  bgcolor: "rgba(255, 74, 0, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AdminPanelSettingsOutlinedIcon
                  sx={{ color: "#FF4A00", fontSize: 28 }}
                />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography
                    variant="h5"
                    sx={{ fontWeight: 700, color: "#1F2937" }}
                  >
                    Role: {role}
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {isEdit
                    ? "Editing enabled. Check or uncheck screen permissions and click Save."
                    : "Read-only view. Click Edit to modify permissions."}
                </Typography>
              </Box>
            </Stack>

            {/* Action Buttons */}
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<CancelIcon />}
                disabled={!isEdit || saving}
                onClick={handleCancelClick}
                data-testid="btn-cancel-permissions"
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                  borderColor: "#D1D5DB",
                  color: "#374151",
                  fontWeight: 600,
                  px: 2.5,
                  py: 0.9,
                }}
              >
                Cancel
              </Button>

              <Tooltip
                title={
                  !canEditPermissions
                    ? "You do not have permission to edit role permissions"
                    : ""
                }
              >
                <span>
                  <Button
                    variant="outlined"
                    startIcon={<EditIcon />}
                    disabled={!canEditPermissions || isEdit || saving}
                    onClick={handleEdit}
                    data-testid="btn-edit-permissions"
                    sx={{
                      textTransform: "none",
                      borderRadius: 2,
                      borderColor: "#072E77",
                      color: "#072E77",
                      fontWeight: 600,
                      px: 2.5,
                      py: 0.9,
                      "&:hover": {
                        borderColor: "#051f52",
                        bgcolor: "rgba(7, 46, 119, 0.04)",
                      },
                    }}
                  >
                    Edit
                  </Button>
                </span>
              </Tooltip>

              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={!isEdit || saving}
                onClick={handleSave}
                data-testid="btn-save-permissions"
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                  bgcolor: "#FF4A00",
                  "&:hover": { bgcolor: "#e04200" },
                  fontWeight: 600,
                  px: 3,
                  py: 0.9,
                }}
              >
                {saving ? "Saving..." : "Save Permissions"}
              </Button>

              <Tooltip title="Refresh permissions from API">
                <span>
                  <IconButton
                    onClick={loadRolePermissions}
                    disabled={loading || saving}
                    data-testid="btn-refresh-permissions"
                    sx={{
                      color: "#072E77",
                      border: "1px solid #D1D5DB",
                      borderRadius: 2,
                      p: 0.9,
                      "&:hover": { bgcolor: "rgba(7, 46, 119, 0.04)" },
                    }}
                  >
                    <RefreshIcon />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          <Divider sx={{ mb: 3 }} />

          {/* Category Tabs Bar */}
          <Box sx={{ overflowX: "auto", pb: 1, mb: 3 }}>
            <Stack direction="row" spacing={1}>
              {CATEGORIES.map((cat) => {
                const isSelected = activeCategory === cat;
                const hasPerms = categoryHasPermissions[cat];

                return (
                  <Button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    data-testid={`tab-${cat}`}
                    sx={{
                      borderRadius: "20px",
                      px: 2.5,
                      py: 0.8,
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 13,
                      whiteSpace: "nowrap",
                      bgcolor: isSelected ? "#FF4A00" : "#E3E3E3",
                      color: isSelected ? "#fff" : "#072E77",
                      "&:hover": {
                        bgcolor: isSelected ? "#e04200" : "#D4D4D4",
                      },
                    }}
                    endIcon={
                      hasPerms ? (
                        <CheckRoundedIcon
                          fontSize="small"
                          sx={{
                            bgcolor: isSelected ? "#fff" : "#072E77",
                            color: isSelected ? "#FF4A00" : "#fff",
                            borderRadius: "50%",
                            p: 0.2,
                            fontSize: 14,
                          }}
                        />
                      ) : null
                    }
                  >
                    {cat}
                  </Button>
                );
              })}
            </Stack>
          </Box>

          {/* Permissions Matrix Content */}
          {loading ? (
            <Stack alignItems="center" py={8}>
              <CircularProgress size={36} sx={{ color: "#072E77" }} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Loading permissions matrix...
              </Typography>
            </Stack>
          ) : (
            <Box>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 600, color: "#1F2937", mb: 2 }}
              >
                {activeCategory} Permissions
              </Typography>

              {activeGroups.length === 0 ? (
                <Alert severity="info">
                  No screen configurations defined for {activeCategory}.
                </Alert>
              ) : (
                <TableAccordian
                  key={activeCategory}
                  category={activeCategory}
                  groups={activeGroups}
                  payload={payload}
                  setPayload={setPayload}
                  isEdit={isEdit}
                />
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={cancelDialogOpen}
        onClose={() => setCancelDialogOpen(false)}
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Discard Unsaved Changes?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            You have unsaved changes to this role's permissions. Are you sure you want to cancel?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setCancelDialogOpen(false)}
            variant="outlined"
            sx={{ textTransform: "none", borderRadius: 1.5 }}
          >
            No, Keep Editing
          </Button>
          <Button
            onClick={handleConfirmCancel}
            variant="contained"
            color="error"
            sx={{ textTransform: "none", borderRadius: 1.5 }}
          >
            Yes, Discard
          </Button>
        </DialogActions>
      </Dialog>

      {successToast ? (
        <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}>
          <ToastMessage
            messageTitle={successToast.title}
            messageBody={successToast.body}
          />
        </Backdrop>
      ) : null}

      {/* Snackbar Feedback (errors) */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{ width: "100%", borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
