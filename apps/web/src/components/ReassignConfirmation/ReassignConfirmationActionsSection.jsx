import ArrowBack from "@mui/icons-material/ArrowBack";
import { Box, Button, Stack } from "@mui/material";

const actionButtons = [
  {
    key: "reassign",
    label: "Reassign",
    variant: "contained",
  },
  {
    key: "back",
    label: "Back",
    variant: "outlined",
    icon: <ArrowBack fontSize="small" />,
  },
];

const ReassignConfirmationActionsSection = () => {
  return (
    <Box component="section" sx={{ width: "100%" }}>
      <Stack
        direction="row"
        spacing={2}
        justifyContent="flex-end"
        alignItems="center"
        useFlexGap
      >
        {actionButtons.map((action) =>
          action.variant === "contained" ? (
            <Button
              key={action.key}
              variant="contained"
              disableElevation
              sx={{
                minWidth: "auto",
                px: 3.5,
                py: 1.25,
                borderRadius: 1,
                textTransform: "none",
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "20px",
                color: "#FFFFFF",
                background:
                  "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                boxShadow: 1,
                "&:hover": {
                  background:
                    "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                  boxShadow: 2,
                },
              }}
            >
              {action.label}
            </Button>
          ) : (
            <Button
              key={action.key}
              variant="outlined"
              startIcon={action.icon}
              sx={{
                minWidth: "auto",
                px: 3,
                py: 1.25,
                borderRadius: 1,
                textTransform: "none",
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "20px",
                color: "text.primary",
                borderColor: "divider",
                backgroundColor: "background.paper",
                boxShadow: 1,
                "&:hover": {
                  borderColor: "text.secondary",
                  backgroundColor: "background.paper",
                  boxShadow: 2,
                },
                "& .MuiButton-startIcon": {
                  mr: 1,
                },
              }}
            >
              {action.label}
            </Button>
          ),
        )}
      </Stack>
    </Box>
  );
};

export default ReassignConfirmationActionsSection;
