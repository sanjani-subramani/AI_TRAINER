import { Box } from "@mui/material";
import CompanyViewInfoSection from "./sections/CompanyViewInfoSection";

const CompanyView = () => {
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
      <CompanyViewInfoSection />
    </Box>
  );
};

export default CompanyView;
