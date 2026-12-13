import { Box } from "@mui/material";
import { CampaignLeadsListSection } from "./CampaignLeadsListSection";

export const CampaignLeadsListView = () => {
  return (
    <Box
      component="main"
      sx={{
        display: "flex",
        alignItems: "stretch",
        width: "100%",
        overflow: "hidden",
        bgcolor: "#f5f6fa",
      }}
    >
      <Box
        component="section"
        sx={{
          display: "flex",
          flex: 1,
          minWidth: 0,
          width: "100%",
          p: 3,
        }}
      >
        <CampaignLeadsListSection />
      </Box>
    </Box>
  );
};
