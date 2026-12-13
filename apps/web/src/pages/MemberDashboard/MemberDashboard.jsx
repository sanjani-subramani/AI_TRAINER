import { Box, Stack } from "@mui/material";
import  AppHeaderSection  from "./AppHeaderSection";
import  DashboardContentSection  from "./DashboardContentSection";
import  NavigationSidebarSection  from "./NavigationSidebarSection";

const MemberDashboardView = () => {
  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        minWidth: 1420,
        minHeight: "100vh",
        bgcolor: "grey.100",
      }}
    >
      <DashboardContentSection />
      
    </Box>
  );
};

export default MemberDashboardView;
