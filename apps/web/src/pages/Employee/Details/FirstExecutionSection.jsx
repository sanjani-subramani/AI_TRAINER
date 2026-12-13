import AddIcon from "@mui/icons-material/Add";
import { Box, Button, Stack, Typography } from "@mui/material";

const actionButtons = [
  {
    label: "Add Execution",
    icon: <AddIcon fontSize="small" />,
  },
];

const FirstExecutionSection = () => {
  return (
    <section>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
        sx={{
          width: "100%",
          minHeight: 70,
          py: 1.25,
        }}
      >
        <Typography
          component="h2"
          variant="body1"
          sx={{
            color: "text.primary",
            whiteSpace: "nowrap",
          }}
        >
          Execution for
        </Typography>
        <Box>
          {actionButtons.map((action) => (
            <Button
              key={action.label}
              variant="outlined"
              color="primary"
              endIcon={action.icon}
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
        </Box>
      </Stack>
    </section>
  );
};

export default FirstExecutionSection;
