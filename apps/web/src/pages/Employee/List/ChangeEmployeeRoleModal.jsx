import React, { useState, useEffect } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CancelIcon from "@mui/icons-material/Cancel";
import SaveIcon from "@mui/icons-material/Save";
import { permissionService } from "../../../services/permissionService";
import { apiClient } from "../../../services/api/client";
import { endpoints } from "../../../services/api/endpoints";

export const ChangeEmployeeRoleModal = ({ open, onClose, employee, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [employeeDto, setEmployeeDto] = useState(null);

  useEffect(() => {
    if (open && employee) {
      setSelectedRole(null);
      setError("");
      setEmployeeDto(null);
      setLoading(true);

      const fetchData = async () => {
        try {
          const fetchedRoles = await permissionService.getAllRoles();
          setRoles(fetchedRoles);
          
          const res = await apiClient(endpoints.employeeById(employee.id));
          const dto = res?.data ?? null;
          if (dto) {
            setEmployeeDto(dto);
            const currentRole = dto.rolesAndPermission || dto.rolesPermissions || "";
            if (currentRole && fetchedRoles.includes(currentRole)) {
              setSelectedRole(currentRole);
            } else if (currentRole) {
              setRoles(prev => [...prev, currentRole]);
              setSelectedRole(currentRole);
            }
          }
        } catch (err) {
          setError(err?.message || "Failed to load details.");
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [open, employee]);

  const handleClose = () => {
    onClose();
  };

  const handleSave = async () => {
    if (!employeeDto) return;
    setError("");
    setLoading(true);

    try {
      const updatedDto = {
        ...employeeDto,
        rolesAndPermission: selectedRole,
        rolesPermissions: selectedRole,
      };

      await apiClient(endpoints.employeesUpdate, {
        method: "POST",
        body: JSON.stringify(updatedDto),
      });

      onSuccess();
      handleClose();
    } catch (err) {
      setError(err?.message || "Failed to update role. Please check again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          width: "500px",
          maxWidth: "90vw",
          borderRadius: "10px",
          bgcolor: "#ffffff",
          overflow: "hidden",
          boxShadow:
            "0px 11px 15px -7px rgba(0,0,0,0.2), 0px 24px 38px 3px rgba(0,0,0,0.14), 0px 9px 46px 8px rgba(0,0,0,0.12)",
        },
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ px: 3, py: 2.5 }}
      >
        <Typography
          variant="h5"
          sx={{
            fontSize: "20px",
            fontWeight: 600,
            color: "#222B45",
          }}
        >
          Add New Role
        </Typography>
        <IconButton
          aria-label="close"
          onClick={handleClose}
          sx={{
            color: "grey.500",
            "&:hover": { color: "#222B45" },
          }}
        >
          <CloseIcon />
        </IconButton>
      </Stack>
      <Divider sx={{ borderColor: "#222B4533" }} />

      <DialogContent sx={{ p: 3, pt: 3 }}>
        <Stack spacing={3}>
          {error && (
            <Alert severity="error">
              {error}
            </Alert>
          )}

          <Box>
            <Autocomplete
              options={roles}
              value={selectedRole}
              onChange={(_, newValue) => setSelectedRole(newValue)}
              disabled={loading}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Roles"
                  placeholder="Select Role"
                  InputLabelProps={{ shrink: true }}
                />
              )}
            />
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2.5, justifyContent: "flex-end", gap: 2 }}>
        <Button
          variant="outlined"
          type="button"
          endIcon={<CancelIcon />}
          onClick={handleClose}
          disabled={loading}
          sx={{
            border: "1px solid #072E77 !important",
            color: "#072E77 !important",
            height: "46px",
            borderRadius: "5px",
            padding: "12px 24px",
            fontSize: "14px",
            fontWeight: 600,
            textTransform: "capitalize",
            bgcolor: "#FFFFFF",
            "&:hover": {
              bgcolor: "rgba(7, 46, 119, 0.04)",
              border: "1px solid #072E77 !important",
            },
          }}
        >
          Cancel
        </Button>
        <Button
          variant="outlined"
          type="button"
          endIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={loading || !selectedRole}
          sx={{
            border: "1px solid #072E77 !important",
            color: "#072E77 !important",
            height: "46px",
            borderRadius: "5px",
            padding: "12px 24px",
            fontSize: "14px",
            fontWeight: 600,
            textTransform: "capitalize",
            bgcolor: "#FFFFFF",
            "&:hover": {
              bgcolor: "rgba(7, 46, 119, 0.04)",
              border: "1px solid #072E77 !important",
            },
            "&.Mui-disabled": {
              border: "1px solid #A7A7A7 !important",
              color: "#A7A7A7 !important",
              cursor: "not-allowed",
            },
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};
