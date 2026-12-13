import { Box, Button, Stack, Typography } from "@mui/material";

const content = {
  title: "Are you sure you want to continue?",
  messageStart: "Please ensure you have ",
  messageEnd: ". This action cannot be undone once you proceed.",
};

export const AssignLeadsContinueView = ({
  onClose,
  onProceed,
  selectedCount = 0,
  totalCount = 0,
}) => {
  return (
    <Box
      component="section"
      sx={{
        bgcolor: "#FFFFFF",
        borderRadius: 3,
        boxShadow: "0px 2px 8px rgba(16, 24, 40, 0.18)",
        px: { xs: 3, sm: 4.5 },
        py: { xs: 3, sm: 4.5 },
        width: "100%",
      }}
    >
      <Stack spacing={4}>
        <Stack spacing={2}>
          <Typography
            component="h1"
            sx={{
              color: "#111827",
              fontSize: { xs: 24, sm: 28 },
              lineHeight: 1.2,
              fontWeight: 600,
              letterSpacing: "-0.01em",
            }}
          >
            {content.title}
          </Typography>
          <Typography
            component="p"
            sx={{
              color: "#475467",
              fontSize: 16,
              lineHeight: 1.5,
            }}
          >
            {content.messageStart}
            <Box component="span" sx={{ fontWeight: 700, color: "#344054" }}>
              {`selected ${selectedCount} employees out of ${totalCount}`}
            </Box>
            {content.messageEnd}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          spacing={2}
          justifyContent="flex-end"
          alignItems="center"
        >
          <Button
            type="button"
            variant="outlined"
            sx={{
              minWidth: 108,
              px: 2.5,
              py: 1.25,
              borderRadius: 1.5,
              borderColor: "#D0D5DD",
              color: "#344054",
              bgcolor: "#FFFFFF",
              fontSize: 16,
              fontWeight: 600,
              textTransform: "none",
              "&:hover": {
                borderColor: "#C6CBD3",
                bgcolor: "#F9FAFB",
              },
            }}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="contained"
            disabled={selectedCount === 0}
            sx={{
              minWidth: 120,
              px: 2.75,
              py: 1.25,
              borderRadius: 1.5,
              background: selectedCount === 0 ? "#E0E0E0" : "linear-gradient(180deg, #FF5B14 0%, #F6B556 100%)",
              color: selectedCount === 0 ? "#9E9E9E" : "#FFFFFF",
              fontSize: 16,
              fontWeight: 600,
              textTransform: "none",
              "&:hover": {
                background: selectedCount === 0 ? "#E0E0E0" : "linear-gradient(180deg, #F25410 0%, #E9AB4E 100%)",
              },
              "&.Mui-disabled": {
                background: "#E0E0E0",
                color: "#9E9E9E",
              },
            }}
            onClick={onProceed}
          >
            Proceed
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};
