import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import StarIcon from "@mui/icons-material/Star";
import StarHalfIcon from "@mui/icons-material/StarHalf";
import { Box, Chip, Stack, Typography } from "@mui/material";

const ratingIcons = [
  { id: 1, type: "full" },
  { id: 2, type: "full" },
  { id: 3, type: "full" },
  { id: 4, type: "full" },
  { id: 5, type: "half" },
];

export const ProfileHeaderSection = () => {
  return (
    <Box component="section" width="100%">
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
        width="100%"
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          minWidth={0}
          flex={1}
        >
          <Typography
            component="h2"
            variant="h6"
            noWrap
            sx={{
              color: "#222b45",
              fontSize: 24,
              lineHeight: 1.2,
              fontWeight: 500,
              minWidth: 0,
            }}
          >
            Sir M. Visvesvaraya Madhvacharya Bangalore
          </Typography>
          <Chip
            label="E"
            size="small"
            sx={{
              height: 24,
              borderRadius: 1,
              bgcolor: "rgba(255, 145, 0, 0.2)",
              color: "#212b36",
              fontSize: 14,
              fontWeight: 500,
              "& .MuiChip-label": {
                px: 1,
              },
            }}
          />
        </Stack>
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          flexShrink={0}
        >
          <Typography
            variant="body2"
            sx={{
              color: "success.main",
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            4.0
          </Typography>
          <Stack direction="row" alignItems="center" spacing={0.25}>
            {ratingIcons.map((icon) =>
              icon.type === "half" ? (
                <StarHalfIcon
                  key={icon.id}
                  sx={{ fontSize: 16, color: "success.main" }}
                />
              ) : (
                <StarIcon
                  key={icon.id}
                  sx={{ fontSize: 16, color: "success.main" }}
                />
              ),
            )}
          </Stack>
          <ArrowBackIosNewIcon sx={{ fontSize: 16, color: "text.secondary" }} />
        </Stack>
      </Stack>
    </Box>
  );
};

export default ProfileHeaderSection;
