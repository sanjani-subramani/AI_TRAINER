import ClearIcon from "@mui/icons-material/Clear";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { Box, Button, Stack, Typography } from "@mui/material";

const footerActions = [
  {
    label: "Cancel",
    variant: "outlined",
    icon: <ClearIcon fontSize="small" />,
  },
  {
    label: "Save",
    variant: "contained",
    icon: <SaveOutlinedIcon fontSize="small" />,
  },
];

const FormFooterSection = () => {
  return (
    <Box component="footer" width="100%" py={1.25}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
        width="100%"
        minHeight={50}
      >
        <Typography variant="body2" color="warning.main" whiteSpace="nowrap">
          All fields are mandatory
        </Typography>
        <Stack direction="row" spacing={2.75} alignItems="center">
          {footerActions.map((action) => (
            <Button
              key={action.label}
              variant={action.variant}
              color={action.variant === "contained" ? "warning" : "primary"}
              endIcon={action.icon}
              size="medium"
              sx={{
                minWidth: "auto",
                px: 2.5,
                py: 1.5,
                borderRadius: 1,
                textTransform: "none",
                whiteSpace: "nowrap",
              }}
            >
              {action.label}
            </Button>
          ))}
        </Stack>
      </Stack>
    </Box>
  );
};

export default FormFooterSection;
