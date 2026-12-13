import { companyStore } from '../../../../../stores/companyStore';
import { useSyncExternalStore } from 'react';
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import AppsIcon from "@mui/icons-material/Apps";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";


const currentDateTime = "11.20.00, 20/11/2023";
const userName = "Visvesvaraya Madh...";

export const DivWrapperSubsection = () => {
  const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
  return (
    <AppBar
      position="relative"
      color="transparent"
      elevation={0}
      sx={{
        width: "100%",
        bgcolor: "#f75c03",
        overflow: "hidden",
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          minHeight: 36,
          px: 0,
          display: "flex",
          alignItems: "stretch",
          justifyContent: "space-between",
        }}
      >
        <Box
          component="section"
          sx={{
            bgcolor: "#ffffff",
            color: "#004c8f",
            px: 2,
            pr: 4,
            display: "flex",
            alignItems: "center",
            minWidth: { xs: 240, sm: 320, md: 430 },
            maxWidth: { xs: "60%", md: 450 },
            borderTopRightRadius: 24,
            borderBottomRightRadius: 24,
            border: "3px solid",
            borderColor: "#f75c03",
            borderLeft: 0,
            boxSizing: "border-box",
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              component="img"
              src="/img/mask-group-1.svg"
              alt={companyName}
              sx={{
                width: 50,
                height: 48,
                objectFit: "contain",
                flexShrink: 0,
              }}
            />
            <Typography
              variant="body2"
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
          spacing={{ xs: 0.5, sm: 1, md: 2 }}
          sx={{
            pr: { xs: 1, sm: 2 },
            minWidth: 0,
            color: "#ffffff",
          }}
        >
          <Stack direction="row" spacing={0.75} alignItems="center">
            <AccessTimeOutlinedIcon sx={{ fontSize: 18 }} />
            <Typography
              variant="body2"
              sx={{
                fontSize: 12,
                whiteSpace: "nowrap",
              }}
            >
              {currentDateTime}
            </Typography>
          </Stack>
          <IconButton
            size="small"
            sx={{ color: "#ffffff" }}
            aria-label="favorites"
          >
            <StarBorderOutlinedIcon sx={{ fontSize: 20 }} />
          </IconButton>
          <IconButton
            size="small"
            sx={{ color: "#ffffff" }}
            aria-label="notifications"
          >
            <NotificationsNoneOutlinedIcon sx={{ fontSize: 20 }} />
          </IconButton>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              px: 0.5,
              minWidth: 0,
            }}
          >
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              badgeContent={
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: "#34c759",
                    border: "1.5px solid #ffffff",
                  }}
                />
              }
            >
              <Avatar
                src="/img/anastasia-cruickshank-5.png"
                alt={userName}
                sx={{ width: 28, height: 28 }}
              />
            </Badge>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                color: "#ffffff",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: { xs: 90, sm: 140, md: 170 },
              }}
            >
              {userName}
            </Typography>
            <IconButton
              size="small"
              sx={{ color: "#ffffff", p: 0.25 }}
              aria-label="open user menu"
            >
              <ChevronRightIcon
                sx={{ fontSize: 18, transform: "rotate(90deg)" }}
              />
            </IconButton>
          </Stack>
          <IconButton size="small" sx={{ color: "#ffffff" }} aria-label="apps">
            <AppsIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
