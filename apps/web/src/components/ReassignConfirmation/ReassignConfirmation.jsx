import { Autocomplete, Box, Stack, TextField } from "@mui/material";
import ReassignConfirmationActionsSection from "./ReassignConfirmationActionsSection";
import ReassignConfirmationHeaderSection from "./ReassignConfirmationHeaderSection";
import ReassignUserSelectionSection from "./ReassignUserSelectionSection";

const searchOptions = [];

const FrameScreen = () => {
  return (
    <Box
      component="main"
      sx={{
        bgcolor: "background.default",
        px: 3,
        py: 3,
        width: "100%",
      }}
    >
      <Stack spacing={4} width="100%">
        <Box component="section">
          <ReassignConfirmationHeaderSection />
        </Box>
        <Box component="section" sx={{ width: "100%" }}>
          <Autocomplete
            freeSolo
            options={searchOptions}
            fullWidth
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Search"
                variant="outlined"
                size="small"
              />
            )}
          />
        </Box>
        <Box component="section" sx={{ width: "100%", maxWidth: "60%" }}>
          <ReassignUserSelectionSection />
        </Box>
        <Box component="section">
          <ReassignConfirmationActionsSection />
        </Box>
      </Stack>
    </Box>
  );
};

export default FrameScreen;
