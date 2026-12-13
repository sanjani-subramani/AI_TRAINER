import AddIcon from "@mui/icons-material/Add";
import { Avatar, Box, IconButton, Stack, Typography } from "@mui/material";

const TRENDING_CARDS = [
  { name: "Siddarth", department: "Digital Sales", branch: "CNG" },
  { name: "Siddarth", department: "Document Collec...", branch: "CNG" },
  { name: "Siddarth", department: "Advisor Sales", branch: "CNG" },
];

const formatWidgetDate = (date) => {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
};

const widgetCardSx = {
  bgcolor: "background.paper",
  borderRadius: "12px",
  boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
  px: 1,
  py: 1.25,
};

const widgetTitleSx = {
  color: "#072E77",
  fontSize: 14,
  fontWeight: 600,
};

const TrendingCard = ({ name, department, branch }) => (
  <Box
    sx={{
      width: 110,
      bgcolor: "background.paper",
      borderRadius: "10px",
      boxShadow: "2px 2px 6px 2px rgba(0, 0, 0, 0.08)",
      border: "1px solid #d9d8d8",
      px: 1.25,
      py: 1.5,
      textAlign: "center",
    }}
  >
    <Box
      sx={{
        width: 72,
        height: 72,
        borderRadius: "50%",
        border: "2px solid #a6a4a4",
        mx: "auto",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      <Avatar sx={{ width: 69, height: 69, bgcolor: "grey.400" }} />
      <Box
        sx={{
          position: "absolute",
          bottom: -10,
          bgcolor: "#072E77",
          color: "common.white",
          px: 0.75,
          borderRadius: "20px",
          fontSize: 6,
          fontWeight: 600,
          lineHeight: 1.6,
        }}
      >
        Congratulations
      </Box>
    </Box>
    <Typography
      sx={{
        mt: 1.75,
        fontSize: 10,
        fontWeight: 600,
        color: "#072E77",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      {name}
    </Typography>
    <Typography
      sx={{
        fontSize: 10,
        fontWeight: 600,
        color: "#676767",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      {department}
    </Typography>
    <Typography sx={{ fontSize: 8, color: "#9E9E9E", fontWeight: 600 }}>
      {branch}
    </Typography>
  </Box>
);

export const EmployeeCreationWidgetsSection = () => {
  return (
    <Stack spacing={2.75} sx={{ width: "100%", py: 1.25, pr: { xs: 1, md: 2 } }}>
      <Box sx={widgetCardSx}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5, mb: 1 }}>
          <Typography sx={widgetTitleSx}>Celebration Wall</Typography>
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            {formatWidgetDate(new Date())}
          </Typography>
        </Stack>
      </Box>

      <Box sx={widgetCardSx}>
        <Typography sx={{ ...widgetTitleSx, px: 0.5, mb: 1.25 }}>Trending Now</Typography>
        <Stack direction="row" spacing={1.5} justifyContent="center">
          {TRENDING_CARDS.map((card) => (
            <TrendingCard key={`${card.department}-${card.branch}`} {...card} />
          ))}
        </Stack>
        <Stack direction="row" spacing={0.5} justifyContent="center" sx={{ mt: 1.25 }}>
          {[0, 1, 2].map((dot) => (
            <Box
              key={dot}
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                bgcolor: dot === 0 ? "#072E77" : "grey.400",
              }}
            />
          ))}
        </Stack>
      </Box>

      <Box sx={widgetCardSx}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5 }}>
          <Typography sx={widgetTitleSx}>Monthly Achievers</Typography>
          <IconButton
            aria-label="Add monthly achiever"
            size="small"
            sx={{
              bgcolor: "#072E77",
              color: "common.white",
              borderRadius: "12px",
              width: 28,
              height: 28,
              "&:hover": { bgcolor: "#072E77" },
            }}
          >
            <AddIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Stack>
      </Box>
    </Stack>
  );
};

export default EmployeeCreationWidgetsSection;
