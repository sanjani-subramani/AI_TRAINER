import { Box } from "@mui/material";
import BranchListSection from "./sections/BranchListSection";

const BranchList = () => {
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
      <BranchListSection />
    </Box>
  );
};

export default BranchList;
