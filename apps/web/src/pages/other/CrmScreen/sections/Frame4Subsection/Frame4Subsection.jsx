import { companyStore } from '../../../../../stores/companyStore';
import { useSyncExternalStore } from 'react';
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import AppsIcon from "@mui/icons-material/Apps";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import {
  Avatar,
  Badge,
  Box,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

const profileName = "Visvesvaraya Madh...";

const dateTimeText = "11.20.00, 20/11/2023";

export const Frame4Subsection = () => {
  const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
  return (
    <Box
      component="header"
      sx={{
        width: "100%",
        position: "relative",
        bgcolor: "#f5f5f5",
      }}
    >
      <Stack
        direction="row"
        alignItems="stretch"
        sx={{ width: "100%", minHeight: 36 }}
      >
        <Box
          sx={{
            width: { xs: "100%", md: 420 },
            maxWidth: { md: 420 },
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            bgcolor: "#ffffff",
            borderTop: "3px solid #ff5a00",
            borderLeft: "3px solid #ff5a00",
            borderBottom: "3px solid #ff5a00",
            borderRight: { xs: "3px solid #ff5a00", md: 0 },
            borderTopRightRadius: { md: 26 },
            borderBottomRightRadius: { md: 26 },
            px: 2,
            py: 0.5,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              component="img"
              src="/img/mask-group-4.svg"
              alt={companyName}
              sx={{
                width: 50,
                height: 48,
                objectFit: "contain",
                flexShrink: 0,
              }}
            />
            <Typography
              variant="body1"
              sx={{
                color: "#004c8f",
                fontWeight: 700,
                whiteSpace: "nowrap",
                lineHeight: 1.2,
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
            bgcolor: "#ff5a00",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            px: { xs: 1.5, sm: 2, md: 3 },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={{ xs: 0.5, sm: 1, md: 1.5 }}
            sx={{ minWidth: 0 }}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.75}
              sx={{ color: "#ffffff", display: { xs: "none", sm: "flex" } }}
            >
              <AccessTimeOutlinedIcon sx={{ fontSize: 18 }} />
              <Typography
                variant="body2"
                sx={{ color: "#ffffff", whiteSpace: "nowrap", lineHeight: 1 }}
              >
                {dateTimeText}
              </Typography>
            </Stack>
            <IconButton
              size="small"
              aria-label="favorites"
              sx={{ color: "#ffffff" }}
            >
              <StarBorderOutlinedIcon sx={{ fontSize: 20 }} />
            </IconButton>
            <IconButton
              size="small"
              aria-label="notifications"
              sx={{ color: "#ffffff" }}
            >
              <NotificationsNoneOutlinedIcon sx={{ fontSize: 20 }} />
            </IconButton>
            <Paper
              elevation={0}
              sx={{
                bgcolor: "transparent",
                color: "#ffffff",
                px: 0.5,
                py: 0.25,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <Badge
                  overlap="circular"
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  badgeContent={
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        bgcolor: "#2ecc71",
                        border: "2px solid #ffffff",
                        borderRadius: "50%",
                      }}
                    />
                  }
                >
                  <Avatar
                    src="/img/anastasia-cruickshank-5.png"
                    alt={profileName}
                    sx={{ width: 32, height: 32 }}
                  />
                </Badge>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#ffffff",
                    fontWeight: 600,
                    letterSpacing: "0.27px",
                    whiteSpace: "nowrap",
                    display: { xs: "none", sm: "block" },
                    maxWidth: 150,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {profileName}
                </Typography>
                <ChevronRightIcon sx={{ color: "#ffffff", fontSize: 20 }} />
              </Stack>
            </Paper>
            <IconButton
              size="small"
              aria-label="apps"
              sx={{ color: "#ffffff" }}
            >
              <AppsIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};
