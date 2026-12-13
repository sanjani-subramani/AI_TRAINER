import React, { useState, useEffect } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { authService } from "../../../services/auth/authService";

export const ResetPasswordModal = ({ open, onClose, employee }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      setSuccess("");
    }
  }, [open, employee]);

  const handleConfirm = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const payloadEmail = employee?.rawEmailId || employee?.emailId || employee?.email || employee?.username || "";
      if (!payloadEmail) {
        throw new Error("User email is not available");
      }
      const response = await authService.forgotPassword(payloadEmail);
      setSuccess(response?.message || "Email sent successfully");
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      setError(err?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  if (!employee) {
    return null;
  }

  const displayEmail = employee?.emailId || employee?.email || employee?.username || "";

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h6" component="div" sx={{ fontWeight: 600, color: "#1a1a1a" }}>
          Password reset
        </Typography>
        <IconButton
          aria-label="close"
          onClick={onClose}
          disabled={loading}
          sx={{
            color: (theme) => theme.palette.grey[500],
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      
      <Divider />

      <DialogContent sx={{ p: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}
        
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" sx={{ color: "#4a4a4a", mb: 1 }}>
            Are you sure you want to reset password?
          </Typography>
          <Typography variant="body1" sx={{ color: "#007bff", wordBreak: "break-all" }}>
            {displayEmail}
          </Typography>
        </Box>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2, justifyContent: "flex-end" }}>
        <Button onClick={onClose} disabled={loading} sx={{ color: "#d32f2f" }}>
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          variant="contained"
          disabled={loading || !!success}
          sx={{
            bgcolor: "#072e77",
            "&:hover": {
              bgcolor: "#05225c",
            },
          }}
        >
          {loading ? "Processing..." : "Submit"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
