import { Box } from "@mui/material";
import EmployeeCreationSearchSection from "./EmployeeCreationSearchSection";
import EmployeeCreationWidgetsSection from "./EmployeeCreationWidgetsSection";

const EmployeeCreation = () => {
  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        bgcolor: "grey.100",
        display: "flex",
        flexDirection: "column",
        px: 2,
        pb: 2,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "stretch",
          gap: 2,
          flexWrap: { xs: "wrap", lg: "nowrap" },
        }}
      >
        <Box sx={{ flex: "1 1 68%", minWidth: 0 }}>
          <EmployeeCreationSearchSection />
        </Box>
        <Box sx={{ flex: "1 1 30%", minWidth: 280, maxWidth: { lg: 420 } }}>
          <EmployeeCreationWidgetsSection />
        </Box>
      </Box>
    </Box>
  );
};

export default EmployeeCreation;
