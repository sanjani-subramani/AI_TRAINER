import { Stack, Typography } from "@mui/material";

const title = "Are you sure you want Reassign to Another User?";
const description =
  "Please select the correct option. Once submitted, this action cannot be undone.";

const ReassignConfirmationHeaderSection = () => {
  return (
    <Stack component="header" spacing={1} width="100%">
      <Typography
        component="h2"
        variant="h4"
        sx={{
          fontWeight: 600,
          lineHeight: 1.2,
          color: "text.primary",
        }}
      >
        {title}
      </Typography>
      <Typography
        component="p"
        variant="body1"
        sx={{
          lineHeight: 1.5,
          color: "text.secondary",
        }}
      >
        {description}
      </Typography>
    </Stack>
  );
};

export default ReassignConfirmationHeaderSection;
