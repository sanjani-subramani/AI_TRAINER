import { companyStore } from '../../stores/companyStore';
import { useSyncExternalStore } from 'react';
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import AppsIcon from "@mui/icons-material/Apps";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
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


const dateTime = "11.20.00, 20/11/2023";
const userName = "Visvesvaraya Madh...";

const MemberDashboardShellSection = () => {
  const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
  return (
    <Box
      component="header"
      sx={{
        width: "100%",
        minHeight: 64,
        border: "3px solid #ff00ff",
        bgcolor: "#f36a06",
        overflow: "hidden",
      }}
    >
      <Stack
        direction="row"
        alignItems="stretch"
        sx={{ width: "100%", minHeight: 58 }}
      >
        <Box
          component="section"
          sx={{
            width: { xs: "auto", md: 430 },
            minWidth: { xs: 220, sm: 280, md: 430 },
            bgcolor: "#ece7fb",
            clipPath: {
              md: "polygon(0 0, 88% 0, 100% 100%, 0 100%)",
            },
            px: 3,
            display: "flex",
            alignItems: "center",
            flexShrink: 0,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Avatar
              src="https://mui.com/static/images/avatar/1.jpg"
              alt={companyName}
              sx={{ width: 42, height: 42 }}
            />
            <Typography
              variant="body2"
              sx={{
                color: "#004c8f",
                fontWeight: 700,
                lineHeight: 1.2,
                whiteSpace: "nowrap",
              }}
            >
              {companyName}
            </Typography>
          </Stack>
        </Box>
        <Box
          component="section"
          sx={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            px: { xs: 1, sm: 2 },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={{ xs: 0.5, sm: 1.5 }}
            sx={{ minWidth: 0 }}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.75}
              sx={{ display: { xs: "none", md: "flex" } }}
            >
              <AccessTimeOutlinedIcon sx={{ color: "#fff", fontSize: 20 }} />
              <Typography
                variant="body2"
                sx={{ color: "#fff", whiteSpace: "nowrap" }}
              >
                {dateTime}
              </Typography>
            </Stack>
            <IconButton size="small" aria-label="favorites">
              <StarIcon sx={{ color: "#fff", fontSize: 22 }} />
            </IconButton>
            <IconButton size="small" aria-label="help">
              <HelpOutlineIcon sx={{ color: "#fff", fontSize: 22 }} />
            </IconButton>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                bgcolor: "#e95a00",
                borderRadius: 1,
                px: 1,
                py: 0.5,
                minWidth: 0,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <Badge
                  overlap="circular"
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  variant="dot"
                  sx={{
                    "& .MuiBadge-badge": {
                      bgcolor: "#35c759",
                      boxShadow: "0 0 0 2px #e95a00",
                    },
                  }}
                >
                  <Avatar
                    src="https://mui.com/static/images/avatar/2.jpg"
                    alt={userName}
                    sx={{ width: 32, height: 32 }}
                  />
                </Badge>
                <Typography
                  variant="body2"
                  sx={{
                    color: "#fff",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    display: { xs: "none", sm: "block" },
                  }}
                >
                  {userName}
                </Typography>
                <KeyboardArrowDownIcon sx={{ color: "#fff", fontSize: 20 }} />
              </Stack>
            </Box>
            <IconButton size="small" aria-label="notifications">
              <NotificationsNoneOutlinedIcon
                sx={{ color: "#fff", fontSize: 22 }}
              />
            </IconButton>
            <IconButton size="small" aria-label="applications">
              <AppsIcon sx={{ color: "#fff", fontSize: 22 }} />
            </IconButton>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};

export default MemberDashboardShellSection;
