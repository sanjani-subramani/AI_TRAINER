import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import SpaceDashboardOutlinedIcon from "@mui/icons-material/SpaceDashboardOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import { ROUTES } from "../../utils/constants";

export const navigationItems = [
  {
    id: "nav-login",
    label: "Login",
    path: ROUTES.login,
    icon: <VpnKeyOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  {
    id: "nav-register",
    label: "Register",
    path: ROUTES.register,
    icon: <MenuRoundedIcon sx={{ fontSize: 18 }} />,
  },
  {
    id: "nav-dashboard",
    label: "Dashboard",
    path: ROUTES.dashboard,
    icon: <SpaceDashboardOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  {
    id: "nav-profile",
    label: "Profile",
    path: ROUTES.profile,
    icon: <PersonOutlineRoundedIcon sx={{ fontSize: 18 }} />,
  },
  {
    id: "action-add-campaign",
    label: "Add Campaign",
    action: "openAddCampaignModal",
    icon: <CampaignOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  {
    id: "nav-calendar",
    label: "Calendar",
    path: ROUTES.calendarPopover,
    icon: <CalendarMonthOutlinedIcon sx={{ fontSize: 18 }} />,
  },
  {
    id: "nav-success",
    label: "Success",
    path: ROUTES.success,
    icon: <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 18 }} />,
  },
];