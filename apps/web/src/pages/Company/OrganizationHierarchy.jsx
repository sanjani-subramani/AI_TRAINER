import { Box } from "@mui/material";
import CompanyOrgHierarchySection from "./sections/CompanyOrgHierarchySection";

const OrganizationHierarchy = () => {
  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        bgcolor: "grey.100",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        component="section"
        sx={{
          width: "100%",
          px: { xs: 2, md: 3 },
          py: 2,
          bgcolor: "background.default",
        }}
      >
        <CompanyOrgHierarchySection />
      </Box>
    </Box>
  );
};

export default OrganizationHierarchy;
