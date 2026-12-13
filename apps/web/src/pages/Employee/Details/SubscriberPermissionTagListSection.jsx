import Add from "@mui/icons-material/Add";
import { Box, Button, Typography } from "@mui/material";

const actionButtons = [
  { label: "Add Beach List", icon: <Add fontSize="small" /> },
];

const SubscriberPermissionTagListSection = () => {
  return (
    <Box
      component="section"
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      py={1.25}
      width="100%"
      minHeight={70}
      gap={2}
    >
      <Typography
        component="h2"
        variant="body1"
        color="text.primary"
        sx={{ whiteSpace: "nowrap" }}
      >
        Subscriber views permission
      </Typography>
      <Box
        display="flex"
        alignItems="center"
        justifyContent="flex-end"
        gap={2.75}
        flex={1}
      >
        {actionButtons.map((action) => (
          <Button
            key={action.label}
            variant="outlined"
            color="primary"
            endIcon={action.icon}
            sx={{
              alignSelf: "center",
              borderRadius: 1,
              px: 2.5,
              py: 1.5,
              textTransform: "none",
              whiteSpace: "nowrap",
            }}
          >
            {action.label}
          </Button>
        ))}
      </Box>
    </Box>
  );
};

export default SubscriberPermissionTagListSection;
