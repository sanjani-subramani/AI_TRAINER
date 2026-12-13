import { Box, Button, Stack, Typography } from "@mui/material";

const content = {
  title: "Are you sure you want continue?",
  descriptionPrefix: "Please ensure you have ",
  descriptionHighlight: "selected 200 leads out of 200",
  descriptionSuffix: ". This action cannot be undone once you proceed.",
};

export const FrameScreen = () => {
  return (
    <Box
      component="main"
      data-model-id="74971:42398"
      sx={{
        bgcolor: "background.paper",
        borderRadius: 3,
        boxShadow: 3,
        p: 3,
        width: "100%",
      }}
    >
      <Stack spacing={6}>
        <Stack spacing={1}>
          <Typography
            component="h1"
            variant="h4"
            fontWeight={700}
            color="text.primary"
          >
            {content.title}
          </Typography>
          <Typography
            component="p"
            variant="body1"
            color="text.secondary"
            sx={{ maxWidth: "1000px", fontSize: 16, lineHeight: 1.6 }}
          >
            {content.descriptionPrefix}
            <Box
              component="span"
              sx={{ fontWeight: 700, color: "text.secondary" }}
            >
              {content.descriptionHighlight}
            </Box>
            {content.descriptionSuffix}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={2} justifyContent="flex-end">
          <Button
            type="button"
            variant="outlined"
            color="inherit"
            sx={{
              minWidth: 108,
              height: 56,
              px: 2.5,
              borderColor: "divider",
              color: "text.primary",
              fontWeight: 600,
              textTransform: "none",
              fontSize: 16,
              boxShadow: 1,
            }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="contained"
            sx={{
              minWidth: 120,
              height: 56,
              px: 2.5,
              fontWeight: 600,
              textTransform: "none",
              fontSize: 16,
              color: "#fff",
              boxShadow: 1,
              background:
                "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
              "&:hover": {
                background:
                  "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                boxShadow: 2,
              },
            }}
          >
            Proceed
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};
