import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import SearchIcon from "@mui/icons-material/Search";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  IconButton,
  Paper,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { Frame2Subsection } from "../Active/sections/Frame2Subsection";
import { Frame3Subsection } from "../Active/sections/Frame3Subsection";
import { SidebarCloseHover1Subsection } from "../Active/sections/SidebarCloseHover1Subsection";
import { DivSubsection } from "../Crm/sections/DivSubsection";
import { DivWrapperSubsection } from "../Crm/sections/DivWrapperSubsection";
import { SidebarCloseHoverSubsection } from "../Crm/sections/SidebarCloseHoverSubsection";
import { Frame4Subsection } from "../CrmScreen/sections/Frame4Subsection";
import { Frame5Subsection } from "../CrmScreen/sections/Frame5Subsection";
import { Frame6Subsection } from "../CrmScreen/sections/Frame6Subsection";
import { SidebarCloseHover2Subsection } from "../CrmScreen/sections/SidebarCloseHover2Subsection";
import { FrameSubsection } from "../UnAllocated/sections/FrameSubsection";
import { FrameWrapperSubsection } from "../UnAllocated/sections/FrameWrapperSubsection";
import { Frame1Subsection } from "../Void/sections/Frame1Subsection";
import { SectionComponentNodeSubsection } from "../Void/sections/SectionComponentNodeSubsection";
import { SidebarCloseHoverWrapperSubsection } from "../Void/sections/SidebarCloseHoverWrapperSubsection";
import { Frame7Subsection } from "./sections/Frame7Subsection";
import { Frame8Subsection } from "./sections/Frame8Subsection";

const sidebarMainItems = [
  { icon: <DashboardOutlinedIcon fontSize="small" />, selected: false },
  { icon: <AssignmentOutlinedIcon fontSize="small" />, selected: false },
  { icon: <DescriptionOutlinedIcon fontSize="small" />, selected: false },
  { icon: <PeopleOutlineIcon fontSize="small" />, selected: false },
  { icon: <ShoppingBagOutlinedIcon fontSize="small" />, selected: false },
  { icon: <LocalShippingOutlinedIcon fontSize="small" />, selected: false },
];

export const CrmWrapper = () => {
  return (
    <Box
      component="main"
      data-model-id="73110:153329"
      sx={{ minHeight: "100vh", bgcolor: "#f3f3f3" }}
    >
      <AppBar
        position="sticky"
        elevation={0}
        sx={{ bgcolor: "#f85a00", color: "common.white" }}
      >
        <Toolbar sx={{ minHeight: 48, px: 2 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            width="100%"
          >
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                dashboard / reports page
              </Typography>
            </Stack>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconButton size="small" sx={{ color: "common.white" }}>
                <SearchIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" sx={{ color: "common.white" }}>
                <NotificationsNoneOutlinedIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" sx={{ color: "common.white" }}>
                <SettingsOutlinedIcon fontSize="small" />
              </IconButton>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Avatar
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: "#ffb74d",
                    fontSize: 11,
                  }}
                >
                  A
                </Avatar>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  Anonymous User
                </Typography>
                <KeyboardArrowDownIcon sx={{ fontSize: 16 }} />
              </Stack>
            </Stack>
          </Stack>
        </Toolbar>
      </AppBar>
      <Stack direction="row" alignItems="stretch">
        <Box
          component="aside"
          sx={{
            width: 92,
            bgcolor: "common.white",
            borderRight: "1px solid rgba(0,0,0,0.1)",
            flexShrink: 0,
            minHeight: "calc(100vh - 48px)",
          }}
        >
          <Stack
            justifyContent="space-between"
            sx={{ minHeight: "calc(100vh - 48px)", py: 3 }}
          >
            <Stack alignItems="center" spacing={2}>
              <Stack alignItems="center" spacing={0.5}>
                <Box
                  component="img"
                  alt="Element"
                  src="https://via.placeholder.com/44x44.png?text=%20"
                  sx={{ width: 44, height: 44, objectFit: "cover" }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color: "#f85a00",
                    fontSize: 14,
                    lineHeight: "20px",
                  }}
                >
                  Operation
                </Typography>
              </Stack>
              <Divider flexItem sx={{ bgcolor: "#f6f6f6" }} />
              <Typography
                variant="caption"
                sx={{
                  color: "#757575",
                  fontSize: 10,
                  letterSpacing: "0.4px",
                  fontWeight: 500,
                }}
              >
                MAIN
              </Typography>
              {sidebarMainItems.map((item, index) => (
                <IconButton
                  key={index}
                  size="small"
                  sx={{
                    width: 44,
                    height: 40,
                    borderRadius: 2,
                    color: "#666",
                  }}
                >
                  {item.icon}
                </IconButton>
              ))}
            </Stack>
            <Stack alignItems="center" spacing={2}>
              <Divider flexItem sx={{ bgcolor: "#f6f6f6" }} />
              <IconButton
                size="small"
                sx={{
                  width: 44,
                  height: 40,
                  borderRadius: 2,
                  color: "#666",
                }}
              >
                <LogoutOutlinedIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Frame7Subsection />
          <Box sx={{ px: 3.5, py: 0.5 }}>
            <Stack spacing={2}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ minHeight: 70 }}
              >
                <Stack direction="row" alignItems="center" spacing={1}>
                  <MenuOpenIcon sx={{ color: "text.primary", fontSize: 22 }} />
                  <Typography
                    variant="body1"
                    sx={{ color: "text.primary", fontWeight: 500 }}
                  >
                    Report
                  </Typography>
                </Stack>
                <Box />
              </Stack>
              <Paper
                elevation={0}
                sx={{
                  border: "1px solid #e6e6e6",
                  borderRadius: 1,
                  overflow: "hidden",
                  bgcolor: "#fff",
                }}
              >
                <Frame8Subsection />
                <Frame1Subsection />
                <Frame2Subsection />
                <Frame3Subsection />
                <Frame4Subsection />
                <Frame5Subsection />
                <Frame6Subsection />
                <DivSubsection />
                <DivWrapperSubsection />
                <FrameSubsection />
                <FrameWrapperSubsection />
                <SectionComponentNodeSubsection />
                <SidebarCloseHoverSubsection />
                <SidebarCloseHover1Subsection />
                <SidebarCloseHover2Subsection />
                <SidebarCloseHoverWrapperSubsection />
              </Paper>
              <Paper
                elevation={0}
                sx={{
                  border: "1px solid #e6e6e6",
                  borderRadius: 1,
                  overflow: "hidden",
                  bgcolor: "#fff",
                }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ px: 2, py: 1.5, borderBottom: "1px solid #ededed" }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Activity logs
                  </Typography>
                  <IconButton size="small">
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Stack>
                <Box sx={{ p: 2 }}>
                  <Frame8Subsection />
                </Box>
              </Paper>
            </Stack>
          </Box>
        </Box>
      </Stack>
    </Box>
  );
};
