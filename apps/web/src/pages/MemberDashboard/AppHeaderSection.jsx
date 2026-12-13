import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import AppsIcon from "@mui/icons-material/Apps";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import { companyStore } from '../../stores/companyStore';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { useState, useSyncExternalStore } from "react";

export const AppHeaderSection = () => {
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);

  const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
  const currentDateTime = "11.20.00, 20/11/2023";
  const userName = "Visvesvaraya Madh...";
  const isProfileMenuOpen = Boolean(profileAnchorEl);

  const handleProfileMenuOpen = (event) => {
    setProfileAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setProfileAnchorEl(null);
  };

  return (
    <Box component="section" sx={{ width: "100%", position: "relative" }}>
      <AppBar
        position="static"
        elevation={0}
        sx={{
          bgcolor: "#f97316",
          color: "common.white",
          borderRadius: 0,
          overflow: "hidden",
        }}
      >
        <Toolbar
          disableGutters
          sx={{
            minHeight: 64,
            px: 0,
            justifyContent: "space-between",
          }}
        >
          <Box
            sx={{
              width: { xs: 220, sm: 300, md: 360, lg: 430 },
              minHeight: 64,
              bgcolor: "common.white",
              color: "#004c8f",
              display: "flex",
              alignItems: "center",
              px: 3,
              position: "relative",
              borderTopRightRadius: 32,
              borderBottomRightRadius: 32,
              flexShrink: 0,
            }}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Avatar
                variant="square"
                alt={companyName}
                src={companyLogoSrc}
                sx={{ width: 50, height: 48, bgcolor: "transparent" }}
              />
              <Typography
                component="h1"
                variant="body1"
                sx={{
                  fontWeight: 700,
                  color: "#004c8f",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {companyName}
              </Typography>
            </Stack>
          </Box>
          <Stack
            direction="row"
            alignItems="center"
            spacing={{ xs: 1, sm: 1.5, md: 2 }}
            sx={{
              pr: { xs: 1, sm: 2 },
              pl: 2,
              minWidth: 0,
              flex: 1,
              justifyContent: "flex-end",
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ display: { xs: "none", sm: "flex" } }}
            >
              <AccessTimeOutlinedIcon
                sx={{ fontSize: 20, color: "common.white" }}
              />
              <Typography variant="body2" sx={{ color: "common.white" }}>
                {currentDateTime}
              </Typography>
            </Stack>
            <IconButton
              size="small"
              sx={{ color: "common.white" }}
              aria-label="favorites"
            >
              <StarBorderOutlinedIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              sx={{ color: "common.white" }}
              aria-label="notifications"
            >
              <NotificationsNoneOutlinedIcon fontSize="small" />
            </IconButton>
            <Box>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                onClick={handleProfileMenuOpen}
                role="button"
                tabIndex={0}
                aria-haspopup="menu"
                aria-expanded={isProfileMenuOpen ? "true" : undefined}
                aria-controls={isProfileMenuOpen ? "profile-menu" : undefined}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    handleProfileMenuOpen(event);
                  }
                }}
                sx={{
                  px: 1,
                  py: 0.5,
                  borderRadius: 1,
                  cursor: "pointer",
                  minWidth: 0,
                }}
              >
                <Badge
                  overlap="circular"
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  badgeContent={
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        bgcolor: "#22c55e",
                        border: "2px solid",
                        borderColor: "common.white",
                        borderRadius: "50%",
                      }}
                    />
                  }
                >
                  <Avatar
                    alt={userName}
                    src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80"
                    sx={{ width: 40, height: 40 }}
                  />
                </Badge>
                <Typography
                  variant="body2"
                  sx={{
                    color: "common.white",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    maxWidth: { xs: 100, sm: 140, md: 170 },
                  }}
                >
                  {userName}
                </Typography>
                <KeyboardArrowDownIcon
                  sx={{ color: "common.white", fontSize: 20 }}
                />
              </Stack>
              <Menu
                id="profile-menu"
                anchorEl={profileAnchorEl}
                open={isProfileMenuOpen}
                onClose={handleProfileMenuClose}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
              >
                <MenuItem onClick={handleProfileMenuClose}>{userName}</MenuItem>
              </Menu>
            </Box>
            <IconButton
              size="small"
              sx={{ color: "common.white" }}
              aria-label="apps"
            >
              <AppsIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Toolbar>
      </AppBar>
    </Box>
  );
};

export default AppHeaderSection;
