import { companyStore } from '../../../../../stores/companyStore';
import { useSyncExternalStore } from 'react';
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import StarIcon from "@mui/icons-material/Star";
import {
  Avatar,
  Badge,
  Box,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

export const Frame7Subsection = () => {
  const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
  const timestamp = "11.20.00, 20/11/2023";
  const userName = "Visvesvaraya Madh...";

  return (
    <Box component="section" sx={{ width: "100%", position: "relative" }}>
      <Stack
        direction="row"
        alignItems="stretch"
        sx={{
          width: "100%",
          minHeight: 64,
          bgcolor: "#f95d00",
          overflow: "hidden",
        }}
      >
        <Box
          component="header"
          sx={{
            width: { xs: "100%", md: 448 },
            maxWidth: { md: 448 },
            flexShrink: 0,
            border: "3px solid",
            borderColor: "#f95d00",
            bgcolor: "#ffffff",
            px: 3,
            py: 1,
            display: "flex",
            alignItems: "center",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <Box
              component="img"
              src="/img/mask-group-5.svg"
              alt={companyName}
              sx={{ width: 50, height: 48, objectFit: "contain" }}
            />
            <Typography
              variant="body1"
              sx={{
                color: "#004c8f",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {companyName}
            </Typography>
          </Stack>
        </Box>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            px: { xs: 2, md: 6 },
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={{ xs: 1.5, md: 3 }}
            sx={{ minWidth: 0 }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <AccessTimeOutlinedIcon sx={{ color: "#ffffff", fontSize: 22 }} />
              <Typography
                variant="body1"
                sx={{ color: "#ffffff", whiteSpace: "nowrap" }}
              >
                {timestamp}
              </Typography>
            </Stack>
            <IconButton
              aria-label="favorites"
              size="small"
              sx={{ color: "#ffffff" }}
            >
              <StarIcon sx={{ fontSize: 26 }} />
            </IconButton>
            <IconButton
              aria-label="notifications"
              size="small"
              sx={{ color: "#ffffff" }}
            >
              <NotificationsNoneOutlinedIcon sx={{ fontSize: 26 }} />
            </IconButton>
            <Stack
              component="button"
              type="button"
              direction="row"
              alignItems="center"
              spacing={1.5}
              sx={{
                minWidth: 0,
                px: 1,
                py: 0.5,
                border: 0,
                bgcolor: "transparent",
                color: "inherit",
                cursor: "pointer",
              }}
            >
              <Badge
                overlap="circular"
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                variant="dot"
                sx={{
                  "& .MuiBadge-badge": {
                    bgcolor: "#34c759",
                    color: "#34c759",
                    boxShadow: "0 0 0 1.5px #fff",
                    width: 12,
                    height: 12,
                    minWidth: 12,
                    borderRadius: "50%",
                    right: 2,
                    bottom: 2,
                  },
                }}
              >
                <Avatar
                  src="/img/anastasia-cruickshank-5.png"
                  alt={userName}
                  sx={{ width: 40, height: 40 }}
                />
              </Badge>
              <Typography
                variant="body1"
                sx={{
                  color: "#ffffff",
                  fontWeight: 600,
                  letterSpacing: "0.27px",
                  whiteSpace: "nowrap",
                }}
              >
                {userName}
              </Typography>
              <ChevronRightIcon sx={{ color: "#ffffff", fontSize: 24 }} />
            </Stack>
            <IconButton
              aria-label="more notifications"
              size="small"
              sx={{ color: "#ffffff" }}
            >
              <NotificationsNoneOutlinedIcon sx={{ fontSize: 26 }} />
            </IconButton>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};
