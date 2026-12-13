import React, { useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  IconButton,
  Paper,
  Stack,
  SvgIcon,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import GridViewOutlinedIcon from "@mui/icons-material/GridViewOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import PhoneInTalkOutlinedIcon from "@mui/icons-material/PhoneInTalkOutlined";
import StarOutlineIcon from "@mui/icons-material/StarOutline";
import AutorenewOutlinedIcon from "@mui/icons-material/AutorenewOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import CallMadeIcon from "@mui/icons-material/CallMade";

const sidebarMenu = [
  { key: "dashboard", icon: GridViewOutlinedIcon, active: false },
  { key: "campaign", icon: CampaignOutlinedIcon, active: false },
  { key: "leads", icon: DescriptionOutlinedIcon, active: false },
  { key: "calls", icon: PhoneInTalkOutlinedIcon, active: false },
];

const summaryCards = [
  {
    label: "All",
    value: "125",
    change: "05.46%",
    active: false,
    icon: AutorenewOutlinedIcon,
    iconBg: "#FFF1E6",
    iconColor: "#F2994A",
    bg: "#FFFFFF",
  },
  {
    label: "Active",
    value: "25",
    change: "05.46%",
    active: true,
    icon: CampaignOutlinedIcon,
    iconBg: "#FFF1E6",
    iconColor: "#F2994A",
    bg: "#FDF7F1",
  },
  {
    label: "Converted",
    value: "25",
    change: "05.46%",
    active: false,
    icon: CheckCircleOutlineOutlinedIcon,
    iconBg: "#FFF1E6",
    iconColor: "#F2994A",
    bg: "#FFFFFF",
  },
  {
    label: "Void",
    value: "25",
    change: "05.46%",
    active: false,
    icon: BlockOutlinedIcon,
    iconBg: "#FFF1E6",
    iconColor: "#F2994A",
    bg: "#FFFFFF",
  },
  {
    label: "Inactive",
    value: "25",
    change: "05.46%",
    active: false,
    icon: VisibilityOffOutlinedIcon,
    iconBg: "#FFF1E6",
    iconColor: "#F2994A",
    bg: "#FFFFFF",
  },
];

const lineLegend = [
  { label: "Un-allocated", color: "#BB86FC" },
  { label: "Active", color: "#22C55E" },
  { label: "Converted", color: "#FB923C" },
  { label: "Inactive", color: "#2563EB" },
  { label: "Void", color: "#F59E0B" },
];

const doughnutLegend = [
  { label: "Facebook", color: "#BB86FC" },
  { label: "DSR", color: "#2563EB" },
  { label: "Instagram", color: "#22C55E" },
  { label: "Online", color: "#FB923C" },
  { label: "Online", color: "#FB923C" },
];

const tableRows = [
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9876500001",
    customerName: "Deepak R",
    campaignName: "Facebook",
    campaignStatus: "Active",
    subStatus: "Hot",
    product: "3x30",
    branch: "SMG",
  },
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9876500004",
    customerName: "Arjun M",
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Hot",
    product: "4*40",
    branch: "YPR",
  },
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9876500004",
    customerName: "Deepak R",
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "RMN",
  },
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9876500001",
    customerName: "Arjun M",
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Pens & Pencils",
    branch: "DSH",
  },
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Cold",
    product: "Notebooks",
    branch: "SGR",
  },
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Hot",
    product: "Pens & Pencils",
    branch: "SGR",
  },
  {
    generatedDate: "31-01-2025  13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Cold",
    product: "Paper",
    branch: "SGR",
  },
];

const xLabels = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"];
const yLabels = ["40", "30", "20", "10", "00"];

const lineSeries = [
  {
    color: "#D1D5DB",
    points: [
      [0, 28],
      [1, 24],
      [2, 26],
      [3, 18],
      [4, 16],
      [5, 17],
      [6, 31],
      [7, 35],
      [8, 33],
      [9, 34],
    ],
  },
  {
    color: "#22C55E",
    points: [
      [0, 3],
      [1, 18],
      [2, 16],
      [3, 9],
      [4, 17],
      [5, 16],
      [6, 28],
      [7, 23],
      [8, 20],
      [9, 39],
    ],
  },
  {
    color: "#D1D5DB",
    points: [
      [0, 12],
      [1, 10],
      [2, 8],
      [3, 7],
      [4, 26],
      [5, 28],
      [6, 10],
      [7, 14],
      [8, 3],
      [9, 15],
    ],
  },
  {
    color: "#D1D5DB",
    points: [
      [0, 2],
      [1, 6],
      [2, 18],
      [3, 29],
      [4, 33],
      [5, 34],
      [6, 8],
      [7, 13],
      [8, 10],
      [9, 11],
    ],
  },
  {
    color: "#D1D5DB",
    points: [
      [0, 1],
      [1, 15],
      [2, 4],
      [3, 6],
      [4, 4],
      [5, 7],
      [6, 15],
      [7, 27],
      [8, 40],
      [9, 25],
    ],
  },
];

const donutSegments = [
  { value: 28, color: "#BB86FC" },
  { value: 20, color: "#2563EB" },
  { value: 14, color: "#22C55E" },
  { value: 19, color: "#FB923C" },
  { value: 19, color: "#FB923C" },
];

const getLinePath = (points, width, height, maxY) => {
  const stepX = width / (points.length - 1);
  return points
    .map(([x, y], index) => {
      const px = x * stepX;
      const py = height - (y / maxY) * height;
      return `${index === 0 ? "M" : "L"} ${px} ${py}`;
    })
    .join(" ");
};

const DonutChart = () => {
  const size = 160;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = donutSegments.reduce((sum, item) => sum + item.value, 0);
  let accumulated = 0;

  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 1 }}>
<Box sx={{ position: "relative", width: size, height: size }}>
<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
<g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
{donutSegments.map((segment, index) => {
              const dash = (segment.value / total) * circumference;
              const gap = circumference - dash;
              const offset = -((accumulated / total) * circumference);
              accumulated += segment.value;

              return (
                <circle
                  key={`${segment.color}-${index}`}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                />
);
            })}
          </g>
</svg>
<Box
          sx={{
            position: "absolute",
            inset: 0,
            m: "auto",
            width: 62,
            height: 62,
            borderRadius: "50%",
            bgcolor: "#fff",
            boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.04)",
          }}
        />
</Box>
</Box>
);
};

const LineChart = () => {
  const width = 520;
  const height = 120;
  const maxY = 40;

  return (
    <Stack spacing={1.5}>
<Box sx={{ display: "flex", alignItems: "stretch", gap: 1.5 }}>
<Stack justifyContent="space-between" sx={{ height }}>
{yLabels.map((label) => (
            <Typography
              key={label}
              variant="caption"
              sx={{ color: "#6D7280", lineHeight: 1 }}
            >
{label}
            </Typography>
))}
        </Stack>
<Box sx={{ position: "relative", flex: 1, height }}>
<svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
{[0, 1, 2, 3, 4].map((i) => {
              const y = (height / 4) * i;
              return (
                <line
                  key={i}
                  x1="0"
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeDasharray="3 4"
                />
);
            })}

            {lineSeries.map((series, index) => (
              <path
                key={index}
                d=
{getLinePath(series.points, width, height, maxY)}
                stroke={series.color}
                strokeWidth={index === 1 ? 2 : 1.4}
                opacity={index === 1 ? 1 : 0.95}
              />
))}
          </svg>
</Box>
</Box>
<Stack direction="row" justifyContent="space-between" sx={{ pl: 3.5, pr: 1 }}>
{xLabels.map((label) => (
          <Typography key={label} variant="caption" sx={{ color: "#6D7280", lineHeight: 1 }}>
{label}
          </Typography>
))}
      </Stack>
</Stack>
);
};

export const LeadDashboardSection = () => {
  const [selectedRows, setSelectedRows] = useState(Array(tableRows.length).fill(false));
  const [selectAll, setSelectAll] = useState(false);

  const allSelected = useMemo(
    () => selectedRows.length > 0 && selectedRows.every(Boolean),
    [selectedRows]
  );

  const handleSelectAll = (event) => {
    const checked = event.target.checked;
    setSelectAll(checked);
    setSelectedRows(Array(tableRows.length).fill(checked));
  };

  const handleSelectRow = (index) => (event) => {
    const updated = [...selectedRows];
    updated[index] = event.target.checked;
    setSelectedRows(updated);
    setSelectAll(updated.every(Boolean));
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        position: "relative",
        bgcolor: "#F5F5F5",
      }}
    >
<Stack direction="row" alignItems="stretch" spacing={0}>
<Box
          component="aside"
          sx={{
            width: 92,
            bgcolor: "#FFFFFF",
            borderRight: "1px solid rgba(0,0,0,0.1)",
            py: 3,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "100%",
            flexShrink: 0,
          }}
        >
<Stack spacing={3} alignItems="center">
<Stack spacing={3} alignItems="center" sx={{ width: "100%" }}>
<Stack spacing={0.5} alignItems="center">

<Typography
                  sx={{
                    color: "#F2994A",
                    fontSize: 14,
                    lineHeight: "20px",
                  }}
                >
Operation
                </Typography>
</Stack>
<Divider flexItem sx={{ borderColor: "#F0F0F0" }} />
<Typography
                sx={{
                  color: "#757575",
                  fontSize: 10,
                  fontWeight: 500,
                  letterSpacing: "0.4px",
                  lineHeight: "12px",
                }}
              >
MENU
              </Typography>
</Stack>
<Stack spacing={1.5} alignItems="center">
{sidebarMenu.map((item) => {
                const Icon = item.icon;
                return (
                  <IconButton
                    key={item.key}
                    aria-label={item.key}
                    size="small"
                    sx={{
                      borderRadius: 2,
                      width: 40,
                      height: 40,
                      color: "#4B5563",
                    }}
                  >
<Icon fontSize="small" />
</IconButton>
);
              })}
            </Stack>
<Divider flexItem sx={{ borderColor: "#F0F0F0" }} />
</Stack>
<Box sx={{ display: "flex", justifyContent: "center" }}>
<IconButton
              aria-label="favorites"
              size="small"
              sx={{ width: 40, height: 40, borderRadius: 2, color: "#4B5563" }}
            >
<StarOutlineIcon fontSize="small" />
</IconButton>
</Box>
</Box>
<Box sx={{ flex: 1, minWidth: 0 }}>
<Stack spacing={2.5} sx={{ px: 2.5, py: 1.5 }}>
<Box
              component="header"
              sx={{
                height: 46,
                display: "flex",
                alignItems: "center",
              }}
            >
<Stack direction="row" spacing={1.5} alignItems="center">
<ArrowBackIosNewIcon sx={{ fontSize: 14, color: "#4B5563" }} />
<Typography
                  sx={{
                    color: "#111827",
                    fontSize: 14,
                    fontWeight: 600,
                    lineHeight: "14px",
                  }}
                >
Mohan
                </Typography>
</Stack>
</Box>
<Card
              elevation={0}
              sx={{
                borderRadius: 3,
                boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
              }}
            >
<CardContent sx={{ p: "16px 20px !important" }}>
<Stack spacing={2}>
<Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
<Typography
                      sx={{
                        color: "#111827",
                        fontSize: 16,
                        fontWeight: 600,
                      }}
                    >
Active
                    </Typography>
<Button
                      variant="outlined"
                      size="small"
                      startIcon={null}
                      endIcon={<CalendarTodayOutlinedIcon sx={{ fontSize: 14 }} />}
                      sx={{
                        textTransform: "none",
                        minWidth: 0,
                        px: 1,
                        py: 0.5,
                        fontSize: 11,
                        color: "#4B5563",
                        borderColor: "#D1D5DB",
                        borderRadius: 1.5,
                        bgcolor: "#fff",
                      }}
                    >
This month till day
                    </Button>
</Stack>
<Divider />
<Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)",
                        md: "repeat(3, 1fr)",
                        lg: "repeat(5, 1fr)",
                      },
                      gap: 2,
                    }}
                  >
{summaryCards.map((card) => {
                      const Icon = card.icon;
                      return (
                        <Paper
                          key={card.label}
                          variant="outlined"
                          sx={{
                            borderRadius: 2.5,
                            p: 1.5,
                            bgcolor: card.bg,
                            borderColor: "rgba(0,0,0,0.12)",
                          }}
                        >
<Stack spacing={2}>
<Stack direction="row" spacing={1.5} alignItems="center">
<Avatar
                                sx={{
                                  width: 40,
                                  height: 40,
                                  bgcolor: card.iconBg,
                                  color: card.iconColor,
                                }}
                              >
<Icon sx={{ fontSize: 20 }} />
</Avatar>
<Stack spacing={0.25}>
<Typography
                                  sx={{
                                    fontSize: 24,
                                    lineHeight: "28px",
                                    fontWeight: 600,
                                    color: "#111827",
                                  }}
                                >
{card.value}
                                </Typography>
<Typography
                                  sx={{
                                    fontSize: 14,
                                    lineHeight: "20px",
                                    color: "rgba(0,0,0,0.5)",
                                  }}
                                >
{card.label}
                                </Typography>
</Stack>
</Stack>
<Chip
                              label={card.change}
                              size="small"
                              sx={{
                                alignSelf: "flex-start",
                                height: 20,
                                bgcolor: "#F0F2F3",
                                color: "#111827",
                                borderRadius: "10px",
                                "& .MuiChip-label": {
                                  px: 0.75,
                                  fontSize: 11,
                                  lineHeight: "normal",
                                },
                              }}
                            />
</Stack>
</Paper>
);
                    })}
                  </Box>
</Stack>
</CardContent>
</Card>
<Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
                gap: 2.5,
              }}
            >
<Card
                elevation={0}
                sx={{
                  borderRadius: 3,
                  boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
                }}
              >
<CardContent sx={{ p: "16px 20px !important" }}>
<Stack spacing={2}>
<Stack spacing={0.5}>
<Typography sx={{ fontSize: 14, fontWeight: 600, color: "#000" }}>
All campaign
                      </Typography>
<Typography sx={{ fontSize: 12, color: "rgba(0,0,0,0.35)" }}>
All campaign performance over the last 7 days
                      </Typography>
</Stack>
<LineChart />
<Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
{lineLegend.map((item) => (
                        <Stack key={item.label} direction="row" spacing={1} alignItems="center">
<Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              bgcolor: item.color,
                            }}
                          />
<Typography sx={{ fontSize: 12, color: "#6B7280", fontWeight: 500 }}>
{item.label}
                          </Typography>
</Stack>
))}
                    </Stack>
</Stack>
</CardContent>
</Card>
<Card
                elevation={0}
                sx={{
                  borderRadius: 3,
                  boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
                }}
              >
<CardContent sx={{ p: "16px 20px !important" }}>
<Stack spacing={2}>
<Stack spacing={0.5}>
<Typography sx={{ fontSize: 14, fontWeight: 600, color: "#000" }}>
Campaign list
                      </Typography>
<Typography sx={{ fontSize: 12, color: "rgba(0,0,0,0.35)" }}>
Sales breakdown by marketing channel
                      </Typography>
</Stack>
<DonutChart />
<Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
{doughnutLegend.map((item, index) => (
                        <Stack
                          key={`${item.label}-${index}`}
                          direction="row"
                          spacing={1}
                          alignItems="center"
                        >
<Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              bgcolor: item.color,
                            }}
                          />
<Typography sx={{ fontSize: 12, color: "#6B7280", fontWeight: 500 }}>
{item.label}
                          </Typography>
</Stack>
))}
                    </Stack>
</Stack>
</CardContent>
</Card>
</Box>
<Card
              elevation={0}
              sx={{
                borderRadius: 3,
                boxShadow: "0px 2px 4px rgba(0,0,0,0.16)",
              }}
            >
<CardContent sx={{ p: "16px 20px !important" }}>
<Stack spacing={2}>
<Stack spacing={1.5}>
<Stack direction="row" justifyContent="space-between" alignItems="center">
<Stack direction="row" spacing={1.5} alignItems="center">
<Avatar
                          sx={{
                            width: 40,
                            height: 40,
                            bgcolor: "#FFF1E6",
                            color: "#F2994A",
                          }}
                        >
<CheckCircleOutlineOutlinedIcon sx={{ fontSize: 20 }} />
</Avatar>
<Typography sx={{ fontSize: 14, color: "#111827" }}>
Mohan&apos;s Converted campaign leads list
                        </Typography>
</Stack>
<Button
                        variant="outlined"
                        size="small"
                        endIcon={<ChevronRightIcon sx={{ fontSize: 14 }} />}
                        sx={{
                          textTransform: "none",
                          fontSize: 10,
                          color: "#111827",
                          borderColor: "rgba(0,0,0,0.12)",
                          borderRadius: 10,
                          px: 1.25,
                          py: 0.25,
                        }}
                      >
View campaign
                      </Button>
</Stack>
<Divider />
</Stack>
<TableContainer
                    component={Paper}
                    elevation={0}
                    sx={{
                      border: "1px solid rgba(0,0,0,0.12)",
                      borderRadius: 2,
                      overflowX: "auto",
                    }}
                  >
<Table size="small" sx={{ minWidth: 1100 }}>
<TableHead>
<TableRow sx={{ bgcolor: "#F9FAFB" }}>
<TableCell sx={{ width: 52, borderColor: "rgba(0,0,0,0.12)" }}>
<Checkbox
                              checked={allSelected || selectAll}
                              indeterminate={!allSelected && selectedRows.some(Boolean)}
                              onChange={handleSelectAll}
                              size="small"
                              sx={{ p: 0.5 }}
                            />
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Generated Date
                            </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Contact number
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Customer Name
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Campaign name
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Campaign status
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Sub-Status
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Product
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" alignItems="center" justifyContent="space-between">
<Typography sx={{ fontSize: 12, color: "#212B36" }}>
Branch
                              </Typography>
<MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
</Stack>
</TableCell>
</TableRow>
</TableHead>
<TableBody>
{tableRows.map((row, index) => (
                          <TableRow key={`${row.contactNumber}-${index}`} hover>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Checkbox
                                checked={selectedRows[index]}
                                onChange={handleSelectRow(index)}
                                size="small"
                                sx={{ p: 0.5 }}
                              />
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827", whiteSpace: "nowrap" }}>
{row.generatedDate}
                              </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Stack direction="row" spacing={1} alignItems="center">
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.contactNumber}
                                </Typography>
<CallMadeIcon sx={{ fontSize: 14, color: "#F2994A" }} />
</Stack>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.customerName}
                              </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.campaignName}
                              </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.campaignStatus}
                              </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.subStatus}
                              </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.product}
                              </Typography>
</TableCell>
<TableCell sx={{ borderColor: "rgba(0,0,0,0.12)" }}>
<Typography sx={{ fontSize: 12, color: "#111827" }}>
{row.branch}
                              </Typography>
</TableCell>
</TableRow>
))}
                      </TableBody>
</Table>
</TableContainer>
</Stack>
</CardContent>
</Card>
</Stack>
</Box>
</Stack>
</Box>
);
};

export default LeadDashboardSection;