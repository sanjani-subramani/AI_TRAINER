import AddIcon from "@mui/icons-material/Add";
import { Box, Button, Typography } from "@mui/material";

const sectionData = {
  title: "Supervisor for",
  actionLabel: "Add Supervision",
};

const FirstSupervisorSection = () => {
  return (
    <>
      <Typography variant="body2" color="text.primary" sx={{ mb: 1 }}>
        I see a full-width horizontal section with the label “Supervisor for”
        aligned to the left and a small outlined “Add Supervision” button
        aligned to the right, all inside a compact row with subtle vertical
        padding.
      </Typography>
      <Box component="section" sx={{ width: "100%", py: 1.25 }}>
        <Box
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          gap={2}
          width="100%"
        >
          <Typography
            component="h2"
            variant="body1"
            color="text.primary"
            sx={{ whiteSpace: "nowrap" }}
          >
            {sectionData.title}
          </Typography>
          <Button
            variant="outlined"
            color="primary"
            size="small"
            endIcon={<AddIcon fontSize="small" />}
            sx={{
              minWidth: "auto",
              px: 2.5,
              py: 1,
              borderRadius: 1,
              textTransform: "none",
              whiteSpace: "nowrap",
            }}
          >
            {sectionData.actionLabel}
          </Button>
        </Box>
      </Box>
    </>
  );
};

export default FirstSupervisorSection;
