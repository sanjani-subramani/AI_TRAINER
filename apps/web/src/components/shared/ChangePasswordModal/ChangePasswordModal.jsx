import { useState, useEffect } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { authService } from "../../../services/auth/authService";
import { userStore } from "../../../stores/userStore";
import { storage } from "../../../services/storage/localStorage";

const DEFAULT_COMPANY_LOGO =
  "https://media.licdn.com/dms/image/C4D0BAQHWv-o0pPj_ZQ/company-logo_200_200/0/1633354473586?e=2147483647&v=beta&t=1dgyLZsBRe9kgXxFvIdwOm3TFdBhaYiZ2aG5PJ2UM70";

export const ChangePasswordModal = ({
  open,
  onClose,
  userName,
  logoSrc = DEFAULT_COMPANY_LOGO,
}) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setError("");
      setSuccess("");
      setIsSubmitting(false);
    }
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting || success) return;

    if (!newPassword) {
      setError("Password is required.");
      return;
    }

    if (!confirmPassword) {
      setError("Please confirm your password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const minLength = newPassword.length >= 8;
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    const hasSpecialChar = /[@$!%*?&#]/.test(newPassword);

    if (!minLength || !hasUpperCase || !hasLowerCase || !hasNumber || !hasSpecialChar) {
      setError(
        "Password must be at least 8 characters long, and contain an uppercase letter, a lowercase letter, a number, and a special character."
      );
      return;
    }

    const resolvedUserName =
      userName ||
      userStore.getState().profile?.userName ||
      authService.getProfile()?.userName ||
      storage.get("auth.profile")?.userName ||
      localStorage.getItem("userName") ||
      "";

    if (!resolvedUserName) {
      setError("Unable to identify current user. Please log in again.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      await authService.resetPassword(resolvedUserName, newPassword);
      setSuccess("Password changed successfully.");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        onClose?.();
      }, 1500);
    } catch (err) {
      setError(err.message || "Failed to reset password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open)}
      onClose={(event, reason) => {
        if (isSubmitting) return;
        onClose?.(event, reason);
      }}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          width: "100%",
          maxWidth: 540,
          borderRadius: "12px",
          border: "1px solid rgba(34, 43, 69, 0.2)",
          boxShadow: "0px 10px 30px rgba(0, 0, 0, 0.12)",
          position: "relative",
          m: 2,
        },
      }}
    >
      <IconButton
        aria-label="close"
        onClick={onClose}
        disabled={isSubmitting}
        sx={{
          position: "absolute",
          right: 14,
          top: 14,
          color: (theme) => theme.palette.grey[500],
        }}
      >
        <CloseIcon fontSize="small" />
      </IconButton>

      <DialogContent sx={{ p: { xs: 3, sm: "36px 52px" } }}>
        <Stack spacing={0} alignItems="center" sx={{ mb: 2.5 }}>
          <Box
            component="img"
            src={logoSrc}
            alt="Company Logo"
            sx={{
              width: 36,
              height: 35,
              objectFit: "contain",
              mb: 1.5,
            }}
          />
          <Typography
            component="h2"
            sx={{
              fontWeight: 700,
              fontSize: "22px",
              color: "#11223F",
              textAlign: "center",
              lineHeight: 1.3,
            }}
          >
            Create a strong password.
          </Typography>
          <Typography
            sx={{
              color: "text.secondary",
              textAlign: "center",
              fontSize: "14px",
              mt: 0.5,
            }}
          >
            Keep your personal info safe
          </Typography>
        </Stack>

        <Box component="form" noValidate onSubmit={handleSubmit}>
          <Stack spacing={2.25}>
            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}

            <TextField
              fullWidth
              autoFocus
              variant="outlined"
              label="New password"
              placeholder="New password"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (error) setError("");
              }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showNewPassword ? "hide new password" : "show new password"}
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      onMouseDown={(e) => e.preventDefault()}
                      edge="end"
                      size="small"
                      sx={{ color: "#7a7a7a" }}
                    >
                      {showNewPassword ? (
                        <VisibilityOutlinedIcon sx={{ fontSize: 20 }} />
                      ) : (
                        <VisibilityOffOutlinedIcon sx={{ fontSize: 20 }} />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "4px",
                  bgcolor: "common.white",
                },
                "& input::-ms-reveal, & input::-ms-clear": {
                  display: "none !important",
                  width: "0 !important",
                  height: "0 !important",
                },
              }}
            />

            <TextField
              fullWidth
              variant="outlined"
              label="Confirm New password"
              placeholder="New password"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError("");
              }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showConfirmPassword ? "hide confirm password" : "show confirm password"}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      onMouseDown={(e) => e.preventDefault()}
                      edge="end"
                      size="small"
                      sx={{ color: "#7a7a7a" }}
                    >
                      {showConfirmPassword ? (
                        <VisibilityOutlinedIcon sx={{ fontSize: 20 }} />
                      ) : (
                        <VisibilityOffOutlinedIcon sx={{ fontSize: 20 }} />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "4px",
                  bgcolor: "common.white",
                },
                "& input::-ms-reveal, & input::-ms-clear": {
                  display: "none !important",
                  width: "0 !important",
                  height: "0 !important",
                },
              }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isSubmitting || !!success}
              sx={{
                height: 44,
                bgcolor: "#004c8f",
                color: "common.white",
                textTransform: "none",
                fontWeight: 600,
                fontSize: "14px",
                borderRadius: "6px",
                boxShadow: "none",
                mt: 1,
                "&:hover": {
                  bgcolor: "#00386b",
                  boxShadow: "none",
                },
                "&.Mui-disabled": {
                  bgcolor: "#d1d5db",
                  color: "#9ca3af",
                },
              }}
            >
              {isSubmitting ? "Updating..." : "Change password"}
            </Button>

            <Typography
              variant="body2"
              sx={{
                color: "#333333",
                fontSize: "13px",
                textAlign: "center",
                pt: 0.5,
              }}
            >
              Do you have an login issue call{" "}
              <Box component="span" sx={{ fontWeight: 600 }}>
                080-23571795
              </Box>{" "}
              .
            </Typography>
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
