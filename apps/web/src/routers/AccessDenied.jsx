import React from "react";
import { Box, Stack, Typography, Button } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../utils/constants";

export const AccessDenied = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        width: "100%",
        minHeight: "75vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 3,
      }}
      data-testid="access-denied-container"
    >
      <Stack
        alignItems="center"
        spacing={2.5}
        sx={{
          p: 5,
          bgcolor: "#fff",
          borderRadius: 3,
          boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.06)",
          border: "1px solid #E5E7EB",
          maxWidth: 480,
          textAlign: "center",
        }}
      >
        <Box
          sx={{
            p: 2,
            borderRadius: "50%",
            bgcolor: "rgba(239, 68, 68, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LockOutlinedIcon sx={{ fontSize: 56, color: "#EF4444" }} />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "#1F2937" }}>
          Access Denied
        </Typography>
        <Typography variant="body2" color="text.secondary">
          You do not have permission to access this screen. Please contact your administrator if you believe this is an error.
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate(ROUTES.dashboard || "/dashboard")}
          sx={{
            bgcolor: "#072E77",
            "&:hover": { bgcolor: "#051f52" },
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            px: 3,
            py: 1,
            mt: 1,
          }}
        >
          Back to Dashboard
        </Button>
      </Stack>
    </Box>
  );
};
