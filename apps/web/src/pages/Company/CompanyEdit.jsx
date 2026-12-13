import { Box } from "@mui/material";
import CompanyEditFormSection from "./sections/CompanyEditFormSection";

const CompanyEdit = () => {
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
      <CompanyEditFormSection />
    </Box>
  );
};

export default CompanyEdit;
