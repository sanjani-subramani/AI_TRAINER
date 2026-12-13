import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DoNotDisturbAltOutlinedIcon from "@mui/icons-material/DoNotDisturbAltOutlined";
import Groups2OutlinedIcon from "@mui/icons-material/Groups2Outlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

const summaryCards = [
  {
    label: "All",
    value: "125",
    percent: "05.46%",
    icon: CampaignOutlinedIcon,
    iconBg: "#FFF2E8",
    active: false,
  },
  {
    label: "Active",
    value: "25",
    percent: "05.46%",
    icon: Groups2OutlinedIcon,
    iconBg: "#FFF2E8",
    active: true,
  },
  {
    label: "Converted",
    value: "25",
    percent: "05.46%",
    icon: CheckCircleOutlineIcon,
    iconBg: "#FFF2E8",
    active: false,
  },
  {
    label: "Void",
    value: "25",
    percent: "05.46%",
    icon: DoNotDisturbAltOutlinedIcon,
    iconBg: "#FFF2E8",
    active: false,
  },
  {
    label: "Inactive",
    value: "25",
    percent: "05.46%",
    icon: PersonOffOutlinedIcon,
    iconBg: "#FDE7D6",
    active: false,
  },
];

const trendLegend = [
  { label: "Un-allocated", color: "#B779F2" },
  { label: "Active", color: "#22C55E" },
  { label: "Converted", color: "#FB923C" },
  { label: "Inactive", color: "#2563EB" },
  { label: "Void", color: "#EAB308" },
];

const campaignLegend = [
  { label: "Facebook", color: "#B779F2" },
  { label: "DSR", color: "#2563EB" },
  { label: "Instagram", color: "#22C55E" },
  { label: "Online", color: "#FB923C" },
  { label: "Online", color: "#FB923C" },
];

const campaignRows = [
  {
    name: "Facebook",
    subtext: "00-00-0000, Campaign category",
    all: "15",
    hot: "5",
    warm: "5",
    cold: "5",
  },
  {
    name: "DSR",
    subtext: "00-00-0000, Campaign category",
    all: "15",
    hot: "5",
    warm: "5",
    cold: "5",
  },
  {
    name: "Whatsapp",
    subtext: "00-00-0000, Campaign category",
    all: "15",
    hot: "5",
    warm: "5",
    cold: "5",
  },
  {
    name: "Instagram",
    subtext: "00-00-0000, Campaign category",
    all: "15",
    hot: "5",
    warm: "5",
    cold: "5",
  },
  {
    name: "Online",
    subtext: "00-00-0000, Campaign category",
    all: "15",
    hot: "5",
    warm: "5",
    cold: "5",
  },
  {
    name: "Snapchat",
    subtext: "00-00-0000, Campaign category",
    all: "15",
    hot: "5",
    warm: "5",
    cold: "5",
  },
];

const xLabels = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"];
const yLabels = ["40", "30", "20", "10", "00"];

function StatIcon({ IconComponent }) {
  return (
    <Avatar
      sx={{
        width: 40,
        height: 40,
        bgcolor: "#FDE7D6",
        color: "#F28C38",
      }}
      variant="circular"
    >
      <IconComponent sx={{ fontSize: 22 }} />
    </Avatar>
  );
}

function MultiLineChart() {
  const width = 100;
  const height = 170;

  const lines = [
    {
      color: "#B779F2",
      points:
        "2,158 12,128 22,126 32,116 42,118 52,92 62,104 72,86 82,78 92,84 98,58",
    },
    {
      color: "#22C55E",
      points:
        "2,162 10,112 18,100 28,120 38,102 48,104 58,66 68,94 78,102 88,58 98,82",
    },
    {
      color: "#FB923C",
      points:
        "2,164 12,146 22,138 32,132 42,126 52,114 62,122 72,116 82,94 92,92 98,90",
    },
    {
      color: "#2563EB",
      points:
        "2,160 12,140 22,142 32,144 42,122 52,116 62,106 72,72 82,66 92,70 98,68",
    },
    {
      color: "#EAB308",
      points:
        "2,166 12,156 22,150 32,146 42,138 52,130 62,134 72,128 82,126 92,124 98,96",
    },
  ];

  return (
    <Box sx={{ width: "100%" }}>
      <Box sx={{ height: 190, position: "relative" }}>
        <Stack spacing={2} sx={{ position: "absolute", inset: 0 }}>
          {yLabels.map((label) => (
            <Stack key={label} spacing={0.5} sx={{ flex: 1 }}>
              <Typography
                variant="caption"
                sx={{ color: "text.secondary", lineHeight: 1 }}
              >
                {label}
              </Typography>
              <Divider sx={{ borderStyle: "dashed", borderColor: "#E5E7EB" }} />
            </Stack>
          ))}
        </Stack>
        <Box
          component="svg"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          sx={{
            position: "absolute",
            left: 28,
            right: 0,
            top: 14,
            bottom: 18,
            width: "calc(100% - 28px)",
            height: "calc(100% - 32px)",
            overflow: "visible",
          }}
        >
          {lines.map((line, index) => (
            <polyline
              key={index}
              fill="none"
              stroke={line.color}
              strokeWidth="1.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={line.points}
            />
          ))}
        </Box>
      </Box>
      <Stack
        direction="row"
        justifyContent="space-between"
        sx={{ pl: 3.5, pr: 0.5, mt: 1 }}
      >
        {xLabels.map((label) => (
          <Typography
            key={label}
            variant="caption"
            sx={{ color: "text.secondary" }}
          >
            {label}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

function DonutChart() {
  const size = 190;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { color: "#B779F2", value: 26 },
    { color: "#2563EB", value: 30 },
    { color: "#FB923C", value: 22 },
    { color: "#22C55E", value: 14 },
    { color: "#F59E0B", value: 8 },
  ];

  let offsetAccumulator = 0;

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        py: 1,
      }}
    >
      <Box
        component="svg"
        viewBox={`0 0 ${size} ${size}`}
        sx={{ width: 190, height: 190, transform: "rotate(-90deg)" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F3F4F6"
          strokeWidth={strokeWidth}
        />
        {segments.map((segment, index) => {
          const segmentLength = (segment.value / 100) * circumference;
          const circle = (
            <circle
              key={index}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
              strokeDashoffset={-offsetAccumulator}
              strokeLinecap="butt"
            />
          );
          offsetAccumulator += segmentLength;
          return circle;
        })}
      </Box>
    </Box>
  );
}

function MetricChip({ value }) {
  return (
    <Chip
      label={value}
      size="small"
      sx={{
        height: 20,
        borderRadius: "8px",
        bgcolor: "#F0F2F3",
        color: "text.primary",
        fontSize: 10,
        "& .MuiChip-label": {
          px: 0.75,
        },
      }}
    />
  );
}

export default function DashboardContentSection() {
  return (
    <Box component="section" sx={{ width: "100%" }}>
      <Stack spacing={2.5}>
        <Box component="header" sx={{ py: 1 }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <ArrowBackIosNewIcon
              sx={{ fontSize: 18, color: "text.secondary" }}
            />
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, color: "text.primary" }}
            >
              Karthik
            </Typography>
          </Stack>
        </Box>
        <Stack spacing={2.5}>
          <Card
            elevation={0}
            sx={{
              borderRadius: 3,
              boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
            }}
          >
            <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                >
                  <Typography
                    variant="body1"
                    sx={{ color: "text.primary", fontWeight: 400 }}
                  >
                    Active
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={
                      <CalendarTodayOutlinedIcon sx={{ fontSize: 16 }} />
                    }
                    sx={{
                      textTransform: "none",
                      color: "text.secondary",
                      borderColor: "#D1D5DB",
                      borderRadius: 2,
                      bgcolor: "#fff",
                      fontSize: 12,
                      px: 1.25,
                      py: 0.5,
                      minWidth: "auto",
                      flexDirection: "row-reverse",
                      "& .MuiButton-startIcon": { ml: 1, mr: 0 },
                    }}
                  >
                    This month till day
                  </Button>
                </Stack>
                <Divider />
                <Grid container spacing={2}>
                  {summaryCards.map((card) => {
                    const IconComponent = card.icon;
                    return (
                      <Grid key={card.label} item xs={12} sm={6} md={2.4}>
                        <Card
                          elevation={0}
                          sx={{
                            height: "100%",
                            borderRadius: 2.5,
                            border: "1px solid",
                            borderColor: "#E5E7EB",
                            bgcolor: card.active ? "#FBF7F4" : "#FFFFFF",
                          }}
                        >
                          <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                            <Stack spacing={2}>
                              <Stack
                                direction="row"
                                spacing={1.75}
                                alignItems="center"
                              >
                                <StatIcon IconComponent={IconComponent} />
                                <Stack spacing={0.25}>
                                  <Typography
                                    variant="h6"
                                    sx={{
                                      fontSize: 24,
                                      fontWeight: 600,
                                      lineHeight: 1.2,
                                    }}
                                  >
                                    {card.value}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    sx={{ color: "text.secondary" }}
                                  >
                                    {card.label}
                                  </Typography>
                                </Stack>
                              </Stack>
                              <MetricChip value={card.percent} />
                            </Stack>
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              </Stack>
            </CardContent>
          </Card>
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={6}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
                }}
              >
                <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2 } }}>
                  <Stack spacing={2}>
                    <Box>
                      <Typography
                        variant="subtitle2"
                        sx={{ fontWeight: 600, color: "#111827" }}
                      >
                        All campaign
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        All campaign performance over the last 7 days
                      </Typography>
                    </Box>
                    <MultiLineChart />
                    <Stack
                      direction="row"
                      spacing={3}
                      flexWrap="wrap"
                      useFlexGap
                    >
                      {trendLegend.map((item) => (
                        <Stack
                          key={item.label}
                          direction="row"
                          spacing={1}
                          alignItems="center"
                        >
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              bgcolor: item.color,
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{ color: "#4B5563", fontWeight: 500 }}
                          >
                            {item.label}
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
                }}
              >
                <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2 } }}>
                  <Stack spacing={2}>
                    <Box>
                      <Typography
                        variant="subtitle2"
                        sx={{ fontWeight: 600, color: "#111827" }}
                      >
                        Campaign list
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        Sales breakdown by marketing channel
                      </Typography>
                    </Box>
                    <DonutChart />
                    <Stack
                      direction="row"
                      spacing={3}
                      flexWrap="wrap"
                      useFlexGap
                    >
                      {campaignLegend.map((item, index) => (
                        <Stack
                          key={`${item.label}-${index}`}
                          direction="row"
                          spacing={1}
                          alignItems="center"
                        >
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              bgcolor: item.color,
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{ color: "#4B5563", fontWeight: 500 }}
                          >
                            {item.label}
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          <Card
            elevation={0}
            sx={{
              borderRadius: 3,
              boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
            }}
          >
            <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={2}
                  flexWrap="wrap"
                  useFlexGap
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar
                      sx={{
                        width: 40,
                        height: 40,
                        bgcolor: "#FFF2E8",
                        color: "#F28C38",
                      }}
                    >
                      <Groups2OutlinedIcon sx={{ fontSize: 22 }} />
                    </Avatar>
                    <Typography variant="body1" sx={{ fontWeight: 400 }}>
                      Karthik&apos;s Active campaign list
                    </Typography>
                  </Stack>
                  <Button
                    variant="outlined"
                    size="small"
                    endIcon={<ChevronRightIcon sx={{ fontSize: 14 }} />}
                    sx={{
                      textTransform: "none",
                      borderRadius: 10,
                      borderColor: "#D1D5DB",
                      color: "text.secondary",
                      px: 1.25,
                      py: 0.25,
                      minWidth: "auto",
                      fontSize: 10,
                    }}
                  >
                    View Leads
                  </Button>
                </Stack>
                <Divider />
                <TableContainer>
                  <Table sx={{ minWidth: 900 }}>
                    <TableHead>
                      <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                        <TableCell
                          sx={{
                            fontWeight: 600,
                            color: "#212B36",
                            width: "28%",
                            py: 1.5,
                          }}
                        >
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: 600 }}
                            >
                              Campaign Name
                            </Typography>
                            <MoreVertIcon
                              sx={{ fontSize: 16, color: "#727E84" }}
                            />
                          </Stack>
                        </TableCell>
                        {["All", "Hot", "Warm", "Cold"].map((header) => (
                          <TableCell
                            key={header}
                            sx={{ fontWeight: 600, color: "#212B36", py: 1.5 }}
                          >
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 600 }}
                              >
                                {header}
                              </Typography>
                              <MoreVertIcon
                                sx={{ fontSize: 16, color: "#727E84" }}
                              />
                            </Stack>
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {campaignRows.map((row) => (
                        <TableRow key={row.name} hover>
                          <TableCell sx={{ py: 1.25 }}>
                            <Stack spacing={0.25}>
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 600,
                                  color: "#111827",
                                  lineHeight: 1.2,
                                }}
                              >
                                {row.name}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ color: "#9CA3AF", lineHeight: 1.2 }}
                              >
                                {row.subtext}
                              </Typography>
                            </Stack>
                          </TableCell>
                          {[
                            { count: row.all, pct: "05.46%" },
                            { count: row.hot, pct: "05.46%" },
                            { count: row.warm, pct: "05.46%" },
                            { count: row.cold, pct: "05.46%" },
                          ].map((cell, index) => (
                            <TableCell
                              key={`${row.name}-${index}`}
                              sx={{ py: 1.25 }}
                            >
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                              >
                                <Typography
                                  component="button"
                                  type="button"
                                  sx={{
                                    p: 0,
                                    border: 0,
                                    background: "transparent",
                                    color: "#3B82F6",
                                    textDecoration: "underline",
                                    cursor: "pointer",
                                    fontSize: 14,
                                    fontFamily: "inherit",
                                  }}
                                >
                                  {cell.count}
                                </Typography>
                                <MetricChip value={cell.pct} />
                              </Stack>
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Stack>
    </Box>
  );
}
