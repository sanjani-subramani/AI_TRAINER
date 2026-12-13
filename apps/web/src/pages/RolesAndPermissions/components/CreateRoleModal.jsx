import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Alert,
} from "@mui/material";
import { permissionService } from "../../../services/permissionService";

export const CreateRoleModal = ({ open, onClose, onRoleCreated }) => {
  const [roleName, setRoleName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setRoleName("");
    setError("");
    onClose();
  };

  const handleCreate = async () => {
    const trimmed = roleName.trim();
    if (!trimmed) {
      setError("Please enter a role name.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await permissionService.createRole(trimmed);
      setRoleName("");
      onClose();
      if (onRoleCreated) {
        onRoleCreated(trimmed);
      }
    } catch (err) {
      setError(err.message || "Failed to create role");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 600, fontSize: 18 }}>
        Create New Role
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Enter a unique role name to configure its permissions.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          autoFocus
          margin="dense"
          id="new-role-name"
          label="Role Name"
          type="text"
          fullWidth
          variant="outlined"
          value={roleName}
          onChange={(e) => {
            setRoleName(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreate();
            }
          }}
          placeholder="e.g. Sales Executive, Team Lead"
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          onClick={handleClose}
          variant="outlined"
          sx={{ textTransform: "none", borderRadius: 1.5 }}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button
          onClick={handleCreate}
          variant="contained"
          sx={{
            bgcolor: "#FF4A00",
            "&:hover": { bgcolor: "#e04200" },
            textTransform: "none",
            borderRadius: 1.5,
          }}
          disabled={submitting || !roleName.trim()}
        >
          {submitting ? "Creating..." : "Create Role"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
