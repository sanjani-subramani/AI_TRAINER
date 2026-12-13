import { Box } from "@mui/material";

import  LeadDashboardSection  from "./LeadDashboardSection";

const MemberDashboardDetailView = () => {
  return (
    <Box
      component="main"
      sx={{
        width: "75%",
        bgcolor: "grey.100",
        display: "flex",
        flexDirection: "column",
      }}
    >      
      <LeadDashboardSection />
    </Box>
  );
};

export default MemberDashboardDetailView;
