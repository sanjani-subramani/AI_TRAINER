import { Box, Stack, Typography } from "@mui/material";

const fields = [
  { label: "Grade", value: "UAN 101066352070" },
  { label: "ESIC IP", value: "4939334013" },
];

const LabeledValueField = ({ label, value }) => (
  <Box component="section" sx={{ flex: 1, minWidth: 0 }}>
    <Box sx={{ position: "relative", pt: 1 }}>
      <Box
        sx={{
          height: 56,
          border: 1,
          borderColor: "grey.400",
          borderRadius: 1,
          bgcolor: "background.paper",
          display: "flex",
          alignItems: "center",
          px: 2,
        }}
      >
        <Typography
          variant="body1"
          color="text.primary"
          noWrap
          sx={{ fontSize: 14, lineHeight: 1.2 }}
        >
          {value}
        </Typography>
      </Box>
      <Typography
        component="span"
        variant="caption"
        color="text.secondary"
        sx={{
          position: "absolute",
          top: 0,
          left: 12,
          px: 0.5,
          bgcolor: "background.paper",
          lineHeight: 1,
        }}
      >
        {label}
      </Typography>
    </Box>
  </Box>
);

const WorkingLocationSection = () => {
  return (
    <>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 1.5, visibility: "hidden", height: 0, overflow: "hidden" }}
      >
        Working location details
      </Typography>
      <Stack
        component="section"
        direction={{ xs: "column", sm: "row" }}
        spacing={2.5}
        width="100%"
      >
        {fields.map((field) => (
          <LabeledValueField
            key={field.label}
            label={field.label}
            value={field.value}
          />
        ))}
      </Stack>
    </>
  );
};

export default WorkingLocationSection;
