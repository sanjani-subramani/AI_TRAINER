import { Box } from "@mui/material";
import BranchCreationSection from "./sections/BranchCreationSection";

const BranchCreation = () => {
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
      <BranchCreationSection />
    </Box>
  );
};

export default BranchCreation;
