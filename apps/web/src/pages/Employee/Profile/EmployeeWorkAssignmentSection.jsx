import ApartmentOutlined from "@mui/icons-material/ApartmentOutlined";
import BadgeOutlined from "@mui/icons-material/BadgeOutlined";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import ContentCopyOutlined from "@mui/icons-material/ContentCopyOutlined";
import CreditCardOutlined from "@mui/icons-material/CreditCardOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import FemaleOutlined from "@mui/icons-material/FemaleOutlined";
import HomeWorkOutlined from "@mui/icons-material/HomeWorkOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import MaleOutlined from "@mui/icons-material/MaleOutlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import Star from "@mui/icons-material/Star";
import Verified from "@mui/icons-material/Verified";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import WorkOutline from "@mui/icons-material/WorkOutline";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  Paper,
  Rating,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";

const employeeSummary = {
  name: "Sir M. Visvesvaraya Madhvacharya Bangalore",
  phone: "+91 9440000000",
  aadhaar: "****0101 A",
  pan: "****0101 A",
  fdDoName: "Name",
  gender: "Male",
  dateOfBirth: "22/01/2022",
  numberOfKids: "03",
  totalDueAmount: "50000",
  walletBalance: "5000",
  employeeCode: "E",
  ratingValue: 4,
  tabs: ["Personal Information", "CRM", "Employee Detail"],
};

const employeeInfo = [
  { label: "Employee ID", value: "123456" },
  { label: "Email ID", value: "name@mykpl.com" },
  { label: "Department (Main)", value: "Sales" },
  { label: "Department (Sub)", value: "Direct sales" },
  { label: "Designation", value: "Manager" },
  { label: "Level", value: "Level 3" },
  { label: "Joining Date", value: "06/00/2017" },
  { label: "", value: "" },
  { label: "Bank Name", value: "UNION BANK" },
  { label: "Bank Account No", value: "520101242911674" },
  { label: "IFSC", value: "911674" },
  { label: "Provident Fund No", value: "PY/PNT/1580191000010038" },
  { label: "Grade", value: "a" },
  { label: "ESCP", value: "493334013" },
  { label: "UAN ID", value: "UAN 101066352070" },
];

const workingLocation = [
  { label: "Working Location", value: "Corporate office" },
];

const executionFor = [
  {
    title: "1st Execution",
    items: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department", value: "Direct sales" },
      { label: "Execution at branch", value: "Corporate office" },
      { label: "Execution at Route", value: "Corporate office- R1" },
      { label: "Minimum target", value: "50 lakhs" },
    ],
  },
  {
    title: "2nd Execution",
    items: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department", value: "Direct sales" },
      { label: "Execution at branch", value: "Corporate office" },
      { label: "Execution at Route", value: "Corporate office- R1" },
      { label: "Minimum target", value: "50 lakhs" },
    ],
  },
];

const supervisorFor = [
  {
    title: "1st Supervisor",
    items: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department (Sub)", value: "Direct sales" },
      { label: "Hierarchy level", value: "Subzone" },
      { label: "Subzone", value: "A1" },
      { label: "Minimum target", value: "20 crore" },
    ],
  },
  {
    title: "2nd Supervisor",
    items: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department (Sub)", value: "-" },
      { label: "Hierarchy level", value: "Zone" },
      { label: "Zone", value: "Ka-Zone 1" },
      { label: "Minimum target", value: "20 crore" },
    ],
  },
];

const permissionChips = ["YPR", "SGR", "SMG"];

const sideMenuItems = [
  { key: "menu-1", icon: <BadgeOutlined fontSize="small" />, active: false },
  { key: "menu-2", icon: <WorkOutline fontSize="small" />, active: false },
  {
    key: "menu-3",
    icon: <CreditCardOutlined fontSize="small" />,
    active: false,
  },
  {
    key: "menu-4",
    icon: <Inventory2Outlined fontSize="small" />,
    active: false,
  },
  { key: "menu-5", icon: <HomeWorkOutlined fontSize="small" />, active: false },
];

const SideNavButton = ({ active, label, icon, onClick }) => (
  <ListItem
    disablePadding
    onClick={onClick}
    sx={{ display: "flex", justifyContent: "center", cursor: "pointer" }}
  >
    <Stack alignItems="center" spacing={0.5}>
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 2,
          bgcolor: active ? "#F97316" : "transparent",
          color: active ? "#fff" : "text.secondary",
          border: active ? "none" : "1px solid",
          borderColor: "divider",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </Box>
      {label ? (
        <Typography
          variant="caption"
          sx={{
            color: active ? "#F97316" : "text.secondary",
            fontSize: 10,
            lineHeight: 1.2,
            textAlign: "center",
          }}
        >
          {label}
        </Typography>
      ) : null}
    </Stack>
  </ListItem>
);

const DetailItem = ({ label, value, valueColor }) => (
  <Stack spacing={0.5} minWidth={0}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography
      variant="body2"
      sx={{
        color: valueColor || "text.primary",
        wordBreak: "break-word",
      }}
    >
      {value}
    </Typography>
  </Stack>
);

const SectionTitle = ({ title, badge }) => (
  <Stack direction="row" spacing={1} alignItems="center">
    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
      {title}
    </Typography>
    {badge ? (
      <Chip
        label={badge}
        size="small"
        sx={{
          height: 20,
          borderRadius: 1,
          bgcolor: "#F97316",
          color: "#fff",
          fontSize: 11,
          fontWeight: 600,
        }}
      />
    ) : null}
  </Stack>
);

const FourColumnItems = ({ items }) => {
  const visibleItems = useMemo(
    () => items.filter((item) => item.label && item.value),
    [items],
  );

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
        gap: 3,
      }}
    >
      {visibleItems.map((item) => (
        <DetailItem
          key={`${item.label}-${item.value}`}
          label={item.label}
          value={item.value}
        />
      ))}
    </Box>
  );
};

export default function EmployeeWorkAssignmentSection() {
  const [selectedTab, setSelectedTab] = useState(2);
  const [selectedMenu, setSelectedMenu] = useState("operation");

  return (
    <Box component="section" sx={{ width: "100%", bgcolor: "#FAFAFA" }}>
      <Stack direction="row" spacing={0} alignItems="stretch">
        
        <Box
          component="main"
          sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 3 } }}
        >
          <Stack spacing={2}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconButton size="small" aria-label="Go back">
                <ChevronLeft fontSize="small" />
              </IconButton>
              <Typography variant="body2" color="text.secondary">
                New member entry
              </Typography>
            </Stack>
            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <Stack spacing={0}>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={2}
                  sx={{ p: 2.5 }}
                >
                  <Avatar
                    variant="rounded"
                    src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80"
                    alt={employeeSummary.name}
                    sx={{
                      width: 76,
                      height: 76,
                      borderRadius: 1.5,
                      bgcolor: "#F6C343",
                    }}
                  />
                  <Stack spacing={2} flex={1} minWidth={0}>
                    <Stack
                      direction={{ xs: "column", lg: "row" }}
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Stack spacing={1} minWidth={0}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          flexWrap="wrap"
                        >
                          <Typography
                            variant="h6"
                            sx={{ fontSize: 16, fontWeight: 600 }}
                          >
                            {employeeSummary.name}
                          </Typography>
                          <Chip
                            label={employeeSummary.employeeCode}
                            size="small"
                            sx={{
                              height: 18,
                              bgcolor: "#FDE7E7",
                              color: "#B45309",
                              fontSize: 10,
                            }}
                          />
                        </Stack>
                      </Stack>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        justifyContent={{ xs: "flex-start", lg: "flex-end" }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ color: "#22C55E", fontWeight: 600 }}
                        >
                          4.0
                        </Typography>
                        <Rating
                          value={employeeSummary.ratingValue}
                          readOnly
                          size="small"
                          icon={<Star fontSize="inherit" htmlColor="#22C55E" />}
                          emptyIcon={
                            <Star fontSize="inherit" htmlColor="#D1D5DB" />
                          }
                        />
                        <IconButton size="small" aria-label="Expand details">
                          <KeyboardArrowDown fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          sm: "repeat(2, minmax(0, 1fr))",
                          lg: "repeat(4, minmax(0, 1fr))",
                        },
                        gap: 2.5,
                      }}
                    >
                      <Stack spacing={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <PhoneOutlined
                            sx={{ fontSize: 16, color: "text.secondary" }}
                          />
                          <DetailItem
                            label="Phone number"
                            value={employeeSummary.phone}
                          />
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Verified sx={{ fontSize: 16, color: "#22C55E" }} />
                          <DetailItem
                            label="FD/DO Name"
                            value={employeeSummary.fdDoName}
                          />
                        </Stack>
                        <DetailItem
                          label="Number of kids"
                          value={employeeSummary.numberOfKids}
                        />
                      </Stack>
                      <Stack spacing={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <BadgeOutlined
                            sx={{ fontSize: 16, color: "text.secondary" }}
                          />
                          <DetailItem
                            label="Adhar number"
                            value={employeeSummary.aadhaar}
                          />
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <MaleOutlined
                            sx={{ fontSize: 16, color: "text.secondary" }}
                          />
                          <DetailItem
                            label="Gender"
                            value={employeeSummary.gender}
                          />
                        </Stack>
                        <DetailItem
                          label="Total due amount"
                          value={employeeSummary.totalDueAmount}
                          valueColor="#EF4444"
                        />
                      </Stack>
                      <Stack spacing={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <ContentCopyOutlined
                            sx={{ fontSize: 16, color: "text.secondary" }}
                          />
                          <DetailItem
                            label="Pan number"
                            value={employeeSummary.pan}
                          />
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <FemaleOutlined
                            sx={{ fontSize: 16, color: "text.secondary" }}
                          />
                          <DetailItem
                            label="Date of Birth"
                            value={employeeSummary.dateOfBirth}
                          />
                        </Stack>
                        <DetailItem
                          label="Wallet balance"
                          value={employeeSummary.walletBalance}
                        />
                      </Stack>
                      <Stack justifyContent="flex-end">
                        <Typography
                          variant="body2"
                          sx={{
                            color: "#F97316",
                            textDecoration: "underline",
                            cursor: "pointer",
                            alignSelf: "flex-start",
                          }}
                        >
                          Add more
                        </Typography>
                      </Stack>
                    </Box>
                  </Stack>
                </Stack>
                <Divider />
                <Tabs
                  value={selectedTab}
                  onChange={(_, value) => setSelectedTab(value)}
                  variant="scrollable"
                  scrollButtons="auto"
                  sx={{
                    px: 1,
                    minHeight: 42,
                    "& .MuiTabs-indicator": { bgcolor: "#F97316", height: 3 },
                  }}
                >
                  {employeeSummary.tabs.map((tab, index) => (
                    <Tab
                      key={tab}
                      label={tab}
                      value={index}
                      sx={{
                        textTransform: "none",
                        minHeight: 42,
                        fontSize: 12,
                        color: "text.secondary",
                        "&.Mui-selected": { color: "#F97316", fontWeight: 600 },
                      }}
                    />
                  ))}
                </Tabs>
              </Stack>
            </Paper>
            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <Stack spacing={0}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ p: 1.5 }}
                >
                  <SectionTitle title="Employee information" badge="123456" />
                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<EditOutlined />}
                      sx={{ textTransform: "none" }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      endIcon={<KeyboardArrowDown />}
                      sx={{ textTransform: "none" }}
                    >
                      Deactivate
                    </Button>
                  </Stack>
                </Stack>
                <Divider />
                <Stack spacing={3} sx={{ p: 1.5 }}>
                  <FourColumnItems items={employeeInfo} />
                  <Divider />
                  <Stack spacing={2}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Working Location*
                    </Typography>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          md: "repeat(4, minmax(0, 1fr))",
                        },
                        gap: 3,
                      }}
                    >
                      {workingLocation.map((item) => (
                        <DetailItem
                          key={`${item.label}-${item.value}`}
                          label={item.label}
                          value={item.value}
                        />
                      ))}
                    </Box>
                  </Stack>
                  <Divider />
                  <Stack spacing={3}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Execution for
                    </Typography>
                    {executionFor.map((section) => (
                      <Stack key={section.title} spacing={2}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {section.title}
                        </Typography>
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: {
                              xs: "1fr",
                              sm: "repeat(2, minmax(0, 1fr))",
                              lg: "repeat(4, minmax(0, 1fr))",
                            },
                            gap: 3,
                          }}
                        >
                          {section.items.map((item) => (
                            <DetailItem
                              key={`${section.title}-${item.label}`}
                              label={item.label}
                              value={item.value}
                            />
                          ))}
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                  <Divider />
                  <Stack spacing={3}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Supervisor for
                    </Typography>
                    {supervisorFor.map((section) => (
                      <Stack key={section.title} spacing={2}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {section.title}
                        </Typography>
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: {
                              xs: "1fr",
                              sm: "repeat(2, minmax(0, 1fr))",
                              lg: "repeat(4, minmax(0, 1fr))",
                            },
                            gap: 3,
                          }}
                        >
                          {section.items.map((item) => (
                            <DetailItem
                              key={`${section.title}-${item.label}`}
                              label={item.label}
                              value={item.value}
                            />
                          ))}
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                  <Divider />
                  <Stack spacing={2}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Subscriber views permission
                    </Typography>
                    <Stack
                      direction="row"
                      spacing={1}
                      flexWrap="wrap"
                      useFlexGap
                    >
                      {permissionChips.map((permission) => (
                        <Chip
                          key={permission}
                          label={permission}
                          size="small"
                          variant="outlined"
                          clickable
                        />
                      ))}
                    </Stack>
                  </Stack>
                </Stack>
              </Stack>
            </Paper>
            <Stack direction="row" justifyContent="flex-end">
              <IconButton size="small" aria-label="Next">
                <ChevronRight fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
