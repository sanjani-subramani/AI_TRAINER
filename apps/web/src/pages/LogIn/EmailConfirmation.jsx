import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  InputAdornment,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { authService } from "../../services/auth/authService";
import bgImage from "../../assets/images/download.png";

export const EmailConfirmationView = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailUniqueCode = searchParams.get("emailUniqueCode");

  const [loadingCode, setLoadingCode] = useState(true);
  const [userName, setUserName] = useState("");
  const [codeError, setCodeError] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const verifyCode = async () => {
      if (!emailUniqueCode) {
        setCodeError("Invalid or missing email unique code.");
        setLoadingCode(false);
        return;
      }

      try {
        const response = await authService.confirmEmail(emailUniqueCode);
        // The old UI expects response.data.userName, but apiClient might return data directly or just the object
        const extractedUserName = response?.data?.userName || response?.userName || "";
        if (extractedUserName) {
          setUserName(extractedUserName);
        } else {
          setCodeError("Passcode expired or invalid.");
        }
      } catch (err) {
        console.error("Failed to confirm email code:", err);
        setCodeError("Passcode expired or invalid.");
      } finally {
        setLoadingCode(false);
      }
    };

    verifyCode();
  }, [emailUniqueCode]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (!newPassword) {
      setSubmitError("Password is required.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    // Password validation based on old UI
    const minLength = newPassword.length >= 8;
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    const hasSpecialChar = /[@$!%*?&#]/.test(newPassword);

    if (!minLength || !hasUpperCase || !hasLowerCase || !hasNumber || !hasSpecialChar) {
      setSubmitError(
        "Password must be at least 8 characters long, and contain an uppercase letter, a lowercase letter, a number, and a special character."
      );
      return;
    }

    setSubmitError("");
    setIsSubmitting(true);

    try {
      await authService.resetPassword(userName, newPassword);
      authService.logout();
      setSuccess("Password changed successfully. Redirecting to login...");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);
    } catch (err) {
      setSubmitError(err.message || "Failed to reset password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        height: "calc(100vh - 64px)",
        overflow: "hidden",
        bgcolor: "#fafbfc",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        component="main"
        sx={{
          position: "relative",
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: 2,
          py: { xs: 6, md: 10 },
          overflow: "hidden",
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            bgcolor: "rgba(255,255,255,0.9)",
            height: "100vh",
            width: "100vw",
            backgroundImage: `url(${bgImage})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: "40%",
            backgroundPosition: "center 28%",
            filter: "blur(4px)",
            opacity: 0.09,
          }}
        />

        <Paper
          elevation={3}
          sx={{
            position: "relative",
            zIndex: 1,
            width: "100%",
            maxWidth: 400,
            bgcolor: "rgba(255,255,255,0.35)",
            backgroundImage: "none",
            borderRadius: 1.5,
            px: { xs: 3, sm: 6 },
            py: { xs: 4, sm: 5 },
            border: "1px solid #d8d8d8",
          }}
        >
          <Stack spacing={3}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <LockIcon sx={{ color: "#ff4a4a", fontSize: 18 }} />
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, color: "#111111", letterSpacing: 0.2 }}
              >
                HIGH SECURED LOGIN
              </Typography>
            </Stack>

            {loadingCode ? (
              <Typography variant="body1">Verifying secure link...</Typography>
            ) : codeError ? (
              <Stack spacing={2}>
                <Alert severity="error">{codeError}</Alert>
                <Button
                  variant="outlined"
                  onClick={() => navigate("/login")}
                  fullWidth
                >
                  Back to Login
                </Button>
              </Stack>
            ) : (
              <Box component="form" noValidate onSubmit={handleSubmit}>
                <Stack spacing={2.75}>
                  <Box>
                    <Typography
                      variant="h5"
                      sx={{ fontWeight: 700, color: "#11223F" }}
                    >
                      Create a strong password
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "text.secondary", mt: 0.5 }}
                    >
                      Reset your password
                    </Typography>
                  </Box>

                  {submitError ? <Alert severity="error">{submitError}</Alert> : null}
                  {success ? <Alert severity="success">{success}</Alert> : null}

                  <TextField
                    fullWidth
                    variant="outlined"
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    label="New password"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword((prev) => !prev)}
                            onMouseDown={(event) => event.preventDefault()}
                            edge="end"
                            size="small"
                            sx={{ color: "#7a7a7a" }}
                          >
                            {showPassword ? (
                              <VisibilityOutlinedIcon sx={{ fontSize: 20 }} />
                            ) : (
                              <VisibilityOffOutlinedIcon sx={{ fontSize: 20 }} />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                      sx: { bgcolor: "common.white" },
                    }}
                    sx={{
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#d9d9d9",
                      },
                    }}
                  />

                  <TextField
                    fullWidth
                    variant="outlined"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    label="Confirm new password"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            onMouseDown={(event) => event.preventDefault()}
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
                      sx: { bgcolor: "common.white" },
                    }}
                    sx={{
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#d9d9d9",
                      },
                    }}
                  />

                  <Button
                    type="submit"
                    disabled={isSubmitting || !!success}
                    fullWidth
                    variant="contained"
                    sx={{
                      height: 45,
                      bgcolor: "#ff5a00",
                      color: "common.white",
                      textTransform: "none",
                      boxShadow: "0px 4px 6px rgba(0,0,0,0.25)",
                      "&:hover": {
                        bgcolor: "#f25500",
                        boxShadow: "0px 4px 6px rgba(0,0,0,0.25)",
                      },
                    }}
                  >
                    {isSubmitting ? "Updating..." : "Submit"}
                  </Button>

                  <Typography
                    variant="body2"
                    sx={{ color: "#333333", fontSize: 14 }}
                  >
                    Do you have a login issue ? call 080-23571795 .
                  </Typography>

                  <Link
                    component="button"
                    type="button"
                    underline="always"
                    onClick={() => navigate("/login")}
                    sx={{ alignSelf: "flex-start", color: "#5d88b3", fontSize: 14 }}
                  >
                    Back to Login
                  </Link>
                </Stack>
              </Box>
            )}
          </Stack>
        </Paper>
      </Box>

      <Box
        component="footer"
        sx={{ bgcolor: "#e9e9e9", borderTop: "1px solid #d5d5d5" }}
      >
        <Container maxWidth={false} sx={{ px: { xs: 1, sm: 2 } }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={1}
            sx={{ minHeight: 42, py: 1 }}
          >
            <Typography variant="body2" sx={{ color: "#1f1f1f", fontSize: 14 }}>
              Copyright© 2023 KCPL | All Rights Reserved.
            </Typography>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              divider={<Divider orientation="vertical" flexItem />}
            >
              <Typography variant="body2" sx={{ color: "#1f1f1f", fontSize: 14 }}>
                Disclaimer
              </Typography>
              <Typography variant="body2" sx={{ color: "#1f1f1f", fontSize: 14 }}>
                Privacy Policy
              </Typography>
            </Stack>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
};
