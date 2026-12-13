import AppsOutlinedIcon from "@mui/icons-material/AppsOutlined";
import ContentPasteSearchOutlinedIcon from "@mui/icons-material/ContentPasteSearchOutlined";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import SecurityOutlinedIcon from "@mui/icons-material/SecurityOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import {
  Box,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

const menuItems = [
  { id: "apps", icon: <AppsOutlinedIcon fontSize="small" />, label: "Apps" },
  { id: "tune", icon: <TuneOutlinedIcon fontSize="small" />, label: "Tune" },
  {
    id: "content",
    icon: <ContentPasteSearchOutlinedIcon fontSize="small" />,
    label: "Content",
  },
  {
    id: "security",
    icon: <SecurityOutlinedIcon fontSize="small" />,
    label: "Security",
  },
];

const bottomItems = [
  {
    id: "favorite",
    icon: <StarBorderOutlinedIcon fontSize="small" />,
    label: "Favorite",
  },
];

const ActiveOperationIcon = () => (
  <Box
    aria-hidden="true"
    sx={{
      width: 24,
      height: 24,
      borderRadius: 1,
      position: "relative",
      border: "1.5px solid currentColor",
      color: "inherit",
      boxSizing: "border-box",
      "&::before": {
        content: '""',
        position: "absolute",
        left: 4,
        top: 4,
        width: 8,
        height: 8,
        borderRadius: "50%",
        border: "1.5px solid currentColor",
        boxSizing: "border-box",
      },
      "&::after": {
        content: '""',
        position: "absolute",
        right: 3,
        bottom: 4,
        width: 9,
        height: 6,
        borderLeft: "1.5px solid currentColor",
        borderBottom: "1.5px solid currentColor",
        transform: "skewX(-20deg)",
        boxSizing: "border-box",
      },
    }}
  />
);

export const OperationsSidebarSection = () => {
  return (
    <Box
      component="aside"
      aria-label="Operations sidebar"
      sx={{
        width: 92,
        minWidth: 92,
        height: "100%",
        bgcolor: "common.white",
        borderRight: 1,
        borderColor: "rgba(0, 0, 0, 0.1)",
        py: 3,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
      }}
    >
      <Stack
        spacing={3}
        alignItems="center"
        justifyContent="space-between"
        sx={{ flex: 1, minHeight: 0 }}
      >
        <Stack spacing={1} alignItems="center" sx={{ width: "100%" }}>
          <Stack spacing={3} alignItems="center" sx={{ width: "100%" }}>
            <Stack
              spacing={0.5}
              alignItems="center"
              sx={{
                width: 68,
                py: 1,
                borderRadius: 1,
              }}
            >
              <Box
                sx={{
                  bgcolor: "#FF5A00",
                  color: "common.white",
                  borderRadius: 2,
                  px: 1.5,
                  py: 1.25,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ActiveOperationIcon />
              </Box>
              <Typography
                variant="caption"
                sx={{
                  color: "#FF5A00",
                  fontSize: 14,
                  lineHeight: "20px",
                  letterSpacing: "-0.28px",
                }}
              >
                Operation
              </Typography>
            </Stack>
            <Divider flexItem sx={{ borderColor: "#f6f6f6" }} />
            <Typography
              component="p"
              sx={{
                color: "#757575",
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "12px",
                letterSpacing: "0.4px",
              }}
            >
              MENU
            </Typography>
          </Stack>
          <Stack spacing={1} alignItems="center">
            {menuItems.map((item) => (
              <Tooltip key={item.id} title={item.label} placement="right">
                <IconButton
                  aria-label={item.label}
                  size="small"
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    color: "text.secondary",
                  }}
                >
                  {item.icon}
                </IconButton>
              </Tooltip>
            ))}
          </Stack>
        </Stack>
        <Stack spacing={3} alignItems="center" sx={{ width: "100%" }}>
          <Divider flexItem sx={{ borderColor: "#f6f6f6" }} />
          <Stack spacing={1} alignItems="center">
            {bottomItems.map((item) => (
              <Tooltip key={item.id} title={item.label} placement="right">
                <IconButton
                  aria-label={item.label}
                  size="small"
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    color: "text.secondary",
                  }}
                >
                  {item.icon}
                </IconButton>
              </Tooltip>
            ))}
          </Stack>
          <Tooltip title="Settings" placement="right">
            <IconButton
              aria-label="Settings"
              size="small"
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                color: "text.secondary",
              }}
            >
              <SettingsOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Operations" placement="right">
            <IconButton
              aria-label="Operations"
              size="small"
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                color: "text.secondary",
              }}
            >
              <HubOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Box>
  );
};

export default OperationsSidebarSection;
