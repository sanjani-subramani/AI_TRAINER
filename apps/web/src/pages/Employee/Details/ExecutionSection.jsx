import { Box, Divider, Typography } from "@mui/material";

const fieldData = {
  label: "Working Location",
  required: true,
};

const ExecutionSection = () => {
  return (
    <Box component="section" width="100%">
      <Box minHeight={70} display="flex" alignItems="center" py={1.25}>
        <Typography
          component="h2"
          variant="body1"
          color="text.primary"
          whiteSpace="nowrap"
        >
          {fieldData.label}
          {fieldData.required ? "*" : ""}
        </Typography>
      </Box>
      <Divider />
    </Box>
  );
};

export default ExecutionSection;
