import { Box } from "@mui/material";
import BranchViewSection from "./sections/BranchViewSection";

const BranchView = () => {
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
      <BranchViewSection />
    </Box>
  );
};

export default BranchView;
