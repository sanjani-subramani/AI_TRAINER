import { Box } from "@mui/material";
import DepartmentInfoSection from "./sections/DepartmentInfoSection";

const Department = () => {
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
      <DepartmentInfoSection />
    </Box>
  );
};

export default Department;
