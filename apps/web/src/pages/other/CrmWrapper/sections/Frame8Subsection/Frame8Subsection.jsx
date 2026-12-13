import AddIcon from "@mui/icons-material/Add";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CallIcon from "@mui/icons-material/Call";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CommentOutlinedIcon from "@mui/icons-material/CommentOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import GraphicEqIcon from "@mui/icons-material/GraphicEq";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PauseIcon from "@mui/icons-material/Pause";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import TuneIcon from "@mui/icons-material/Tune";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  IconButton,
  Link,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";

const memberRows = [
  [
    { label: "Contact number", value: "8618407477" },
    { label: "Customer Name", value: "Sachin" },
    { label: "Address", value: "BANGALURU RAJAJINAGAR...." },
    { label: "Email ID", value: "e@e.com" },
  ],
  [
    { label: "Product", value: "3x30" },
    { label: "Initiator", value: "KISHORE KUMAR D K-KCEM2452" },
    { label: "Wings", value: "Document collection" },
    { label: "Branch", value: "SMG" },
  ],
  [
    { label: "Group", value: "SMG-R1" },
    {
      label: "Secondary allocated person",
      value: "KISHORE KUMAR D K-KCEM2452",
    },
    {
      label: "Primary allocated person",
      value: "KISHORE KUMAR D K-KCEM2452",
    },
    { label: "Assigned date", value: "29-01-2025" },
  ],
  [
    { label: "Status", value: "HOT" },
    { label: "Follow-up date", value: "29-01-2025" },
    { label: "Remarks", value: "HE IS ELIGIBEL FOR 5*25 CHIT" },
  ],
];

const communicationHistoryItems = [
  {
    type: "convert",
    title: "Lead converted:",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Email Id - a@email.com updated as Email Id - abc@email.com",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Product changed from 3x30 to 5x40",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail:
      "Secondary assignee Employee Name | 123Employee ID to  Employee Name | 231 Employee ID",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail:
      "Primary assignee Employee Name | 123Employee ID to  Employee Name | 231 Employee ID",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Status changed from WARM to HOT",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Follow-up date 01 Dec 2021 to 10 Dec 2021",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Follow-up date 01 Dec 2021 to 10 Dec 2021",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "modified",
    title: "Modified",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Assign date date 01 Dec 2021 to 10 Dec 2021",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "remarks",
    title: "Remarks",
    timestamp: "04 Dec 2021, 10:18 PM",
    detail: "Person who is ready to ......",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "sms",
    title: "SMS:",
    timestamp: "04 Dec 2021, 01:18 PM",
    detail:
      "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "email",
    title: "Email:",
    timestamp: "04 Dec 2021, 01:18 PM",
    detail: "Thank you for your assistance.",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "call",
    title: "Call:",
    timestamp: "04 Dec 2021, 01:18 PM",
    detail: "Hello. Thank you for calling...",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "leadModified",
    title: "Lead modified:",
    timestamp: "04 Dec 2021, 01:18 PM",
    detail: "",
    actor: "Employee Name | Employee ID",
  },
  {
    type: "audio",
    title: "Call:",
    timestamp: "06/21 - 12:07 PM",
    duration: "0:13 / 6:48",
    actor: "Employee Name | Employee ID",
  },
];

const sections = [
  {
    title: "Today",
    generated: "",
    subtitle: "",
    items: [],
    empty: true,
    actions: ["Add comment", "Add attachment"],
  },
  {
    title: "Today",
    generated: "Generated Date 04 Dec 2021, 01:18 PM",
    subtitle: "Communication history",
    items: communicationHistoryItems,
    empty: false,
    actions: [
      "Add comment",
      "Add attachment",
      "Add Call",
      "Add SMS",
      "Add What's up",
    ],
  },
  {
    title: "Wednesday 03 Dec 2021",
    generated: "",
    subtitle: "",
    items: communicationHistoryItems,
    empty: false,
    actions: [],
  },
  {
    title: "Monday 01 Dec 2021",
    generated: "",
    subtitle: "",
    items: [
      communicationHistoryItems[0],
      communicationHistoryItems[2],
      communicationHistoryItems[3],
      communicationHistoryItems[10],
      communicationHistoryItems[11],
      communicationHistoryItems[12],
      communicationHistoryItems[13],
      communicationHistoryItems[14],
    ],
    empty: false,
    actions: [],
  },
];

const actionIconMap = {
  "Add comment": <CommentOutlinedIcon sx={{ fontSize: 14 }} />,
  "Add attachment": <AttachFileIcon sx={{ fontSize: 14 }} />,
  "Add Call": <CallIcon sx={{ fontSize: 14 }} />,
  "Add SMS": <SmsOutlinedIcon sx={{ fontSize: 14 }} />,
  "Add What's up": <ForumOutlinedIcon sx={{ fontSize: 14 }} />,
};

const getEntryIcons = (type) => {
  switch (type) {
    case "convert":
      return {
        badge: <TuneIcon sx={{ fontSize: 12, color: "text.secondary" }} />,
        detail: null,
      };
    case "modified":
      return {
        badge: (
          <EditOutlinedIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: (
          <EditOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
        ),
      };
    case "remarks":
      return {
        badge: (
          <CommentOutlinedIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: (
          <UploadFileOutlinedIcon
            sx={{ fontSize: 16, color: "text.secondary" }}
          />
        ),
      };
    case "sms":
      return {
        badge: (
          <SmsOutlinedIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: (
          <SmsOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
        ),
      };
    case "email":
      return {
        badge: (
          <MailOutlineIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: (
          <EmailOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
        ),
      };
    case "call":
      return {
        badge: (
          <PhoneOutlinedIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: (
          <UploadFileOutlinedIcon
            sx={{ fontSize: 16, color: "text.secondary" }}
          />
        ),
      };
    case "leadModified":
      return {
        badge: (
          <EditOutlinedIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: null,
      };
    case "audio":
      return {
        badge: (
          <PhoneOutlinedIcon sx={{ fontSize: 12, color: "text.secondary" }} />
        ),
        detail: null,
      };
    default:
      return {
        badge: (
          <RadioButtonCheckedIcon
            sx={{ fontSize: 12, color: "text.secondary" }}
          />
        ),
        detail: null,
      };
  }
};

const DetailField = ({ label, value }) => (
  <Box component="dl" sx={{ m: 0, minWidth: 0 }}>
    <Typography
      component="dt"
      variant="caption"
      color="text.secondary"
      sx={{ mb: 0.5, lineHeight: 1.4 }}
    >
      {label}
    </Typography>
    <Typography
      component="dd"
      variant="body2"
      color="text.primary"
      sx={{ m: 0, lineHeight: 1.5, wordBreak: "break-word" }}
    >
      {value}
    </Typography>
  </Box>
);

const TimelineDot = ({ children }) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      minHeight: "100%",
    }}
  >
    <Box
      sx={{
        width: 28,
        height: 28,
        borderRadius: "50%",
        border: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1,
      }}
    >
      {children}
    </Box>
    <Box sx={{ width: 1, flex: 1, bgcolor: "divider", minHeight: 40 }} />
  </Box>
);

const TimelineEntry = ({ item, isLast }) => {
  const icons = getEntryIcons(item.type);

  if (item.type === "audio") {
    return (
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ pb: 2, borderBottom: isLast ? 0 : 1, borderColor: "divider" }}
      >
        <Box sx={{ minWidth: 28 }}>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              minHeight: "100%",
            }}
          >
            <Box
              sx={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                border: 1,
                borderColor: "divider",
                bgcolor: "background.paper",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {icons.badge}
            </Box>
            {!isLast && (
              <Box
                sx={{ width: 1, flex: 1, bgcolor: "divider", minHeight: 84 }}
              />
            )}
          </Box>
        </Box>
        <Stack spacing={2.75} sx={{ flex: 1, pt: 0.5, minWidth: 0 }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            spacing={1}
          >
            <Stack direction="row" spacing={0.75}>
              <Typography variant="caption" color="text.secondary">
                {item.title}
              </Typography>
              <Typography variant="caption" color="text.primary">
                {item.timestamp}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <PersonOutlineIcon
                sx={{ fontSize: 16, color: "text.secondary" }}
              />
              <Typography variant="caption" color="text.secondary">
                {item.actor}
              </Typography>
            </Stack>
          </Stack>
          <Box
            sx={{
              bgcolor: "#eef2f6",
              borderRadius: 8,
              px: 1,
              py: 1.25,
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <IconButton size="small">
                <PauseIcon sx={{ fontSize: 16, color: "text.primary" }} />
              </IconButton>
              <Typography
                variant="body2"
                color="text.primary"
                sx={{ minWidth: "fit-content" }}
              >
                {item.duration}
              </Typography>
              <Box sx={{ flex: 1, px: 1 }}>
                <Box
                  sx={{
                    height: 4,
                    bgcolor: "primary.light",
                    borderRadius: 999,
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <Box
                    sx={{
                      width: 42,
                      maxWidth: "20%",
                      height: "100%",
                      bgcolor: "text.primary",
                      borderRadius: 999,
                    }}
                  />
                </Box>
              </Box>
              <GraphicEqIcon sx={{ fontSize: 18, color: "text.secondary" }} />
              <VolumeUpOutlinedIcon
                sx={{ fontSize: 18, color: "text.secondary" }}
              />
            </Stack>
          </Box>
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ pb: 1.5, borderBottom: isLast ? 0 : 1, borderColor: "divider" }}
    >
      <Box sx={{ minWidth: 28 }}>
        {isLast ? (
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              border: 1,
              borderColor: "divider",
              bgcolor: "background.paper",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {icons.badge}
          </Box>
        ) : (
          <TimelineDot>{icons.badge}</TimelineDot>
        )}
      </Box>
      <Stack spacing={0.75} sx={{ flex: 1, pt: 0.5, minWidth: 0 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={1}
        >
          <Typography variant="caption" color="text.secondary" noWrap>
            {item.title}
          </Typography>
          <Typography variant="caption" color="text.primary" noWrap>
            {item.timestamp}
          </Typography>
        </Stack>
        {item.detail ? (
          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ minWidth: 0 }}
          >
            {icons.detail}
            <Typography variant="caption" color="text.secondary" noWrap>
              {item.detail}
            </Typography>
          </Stack>
        ) : null}
        <Stack direction="row" spacing={0.75} alignItems="center">
          <PersonOutlineIcon sx={{ fontSize: 16, color: "text.secondary" }} />
          <Typography variant="caption" color="text.secondary">
            {item.actor}
          </Typography>
        </Stack>
      </Stack>
      {(item.type === "sms" ||
        item.type === "email" ||
        item.type === "call") && (
        <IconButton size="small">
          <MoreVertIcon sx={{ fontSize: 18, color: "text.secondary" }} />
        </IconButton>
      )}
    </Stack>
  );
};

const ActionButton = ({ label }) => (
  <Button
    variant="outlined"
    size="small"
    startIcon={actionIconMap[label]}
    sx={{
      textTransform: "none",
      borderColor: "divider",
      color: "text.primary",
      bgcolor: "background.paper",
      minHeight: 32,
      px: 1.5,
    }}
  >
    {label}
  </Button>
);

const ActivitySectionCard = ({ section, defaultExpanded = true }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <Card
      elevation={0}
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.paper",
      }}
    >
      <Box
        sx={{
          minHeight: 70,
          px: 2.5,
          py: 1.25,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: expanded ? 1 : 0,
          borderColor: "divider",
          gap: 2,
        }}
      >
        <Stack
          direction="row"
          spacing={2.75}
          alignItems="center"
          sx={{ minWidth: 0 }}
        >
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              bgcolor: "error.main",
            }}
          />
          <Typography variant="subtitle2" color="text.primary" noWrap>
            {section.title}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={2} alignItems="center">
          {section.generated ? (
            <Typography
              variant="body2"
              color="text.primary"
              sx={{ whiteSpace: "nowrap" }}
            >
              {section.generated}
            </Typography>
          ) : (
            <Box
              sx={{ width: { md: 220 }, display: { xs: "none", md: "block" } }}
            />
          )}
          <IconButton size="small" onClick={() => setExpanded((prev) => !prev)}>
            {expanded ? (
              <ChevronRightIcon sx={{ transform: "rotate(-90deg)" }} />
            ) : (
              <ChevronLeftIcon />
            )}
          </IconButton>
        </Stack>
      </Box>
      {expanded && (
        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
          {section.subtitle ? (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {section.subtitle}
            </Typography>
          ) : null}

          {section.empty ? (
            <Stack
              alignItems="center"
              justifyContent="center"
              spacing={1}
              sx={{
                py: 5,
                border: 1,
                borderColor: "divider",
                borderRadius: 1.5,
                bgcolor: "background.paper",
                mb: 2,
              }}
            >
              <UploadFileOutlinedIcon
                sx={{ fontSize: 40, color: "action.disabled" }}
              />
              <Typography variant="body2" color="text.secondary">
                No record found
              </Typography>
            </Stack>
          ) : (
            <Box
              sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: 1.5,
                bgcolor: "#fafbfc",
                p: 2,
              }}
            >
              <Stack spacing={1.5}>
                {section.items.map((item, index) => (
                  <TimelineEntry
                    key={`${section.title}-${item.type}-${index}`}
                    item={item}
                    isLast={index === section.items.length - 1}
                  />
                ))}
              </Stack>
            </Box>
          )}

          {section.actions.length > 0 && (
            <Stack
              direction="row"
              spacing={1}
              flexWrap="wrap"
              useFlexGap
              sx={{ mt: 2 }}
            >
              {section.actions.map((label) => (
                <ActionButton key={label} label={label} />
              ))}
            </Stack>
          )}
        </CardContent>
      )}
    </Card>
  );
};

export const Frame8Subsection = () => {
  return (
    <Stack spacing={2.75} sx={{ width: "100%" }}>
      <Typography variant="body2" sx={{ display: "none" }}>
        This section contains member details and activity logs.
      </Typography>
      <Card
        component="section"
        elevation={1}
        sx={{
          borderRadius: 1.5,
          border: 1,
          borderColor: "divider",
          boxShadow: "0px 2px 4px rgba(34, 43, 69, 0.2)",
        }}
      >
        <Box
          sx={{
            minHeight: 70,
            px: 2.5,
            py: 1.25,
            borderBottom: 1,
            borderColor: "divider",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <Typography variant="subtitle1" color="text.primary" fontWeight={600}>
            Member details
          </Typography>
          <Stack
            direction="row"
            spacing={2.75}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
          >
            <Typography variant="body2" color="text.primary">
              Generated Date04 Dec 2021, 01:18 PM
            </Typography>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Link component={RouterLink} to="/crm" underline="none">
                <Button
                  variant="outlined"
                  sx={{
                    minWidth: 40,
                    width: 40,
                    height: 36,
                    p: 0,
                    borderRadius: 1,
                  }}
                >
                  <EditOutlinedIcon sx={{ fontSize: 20 }} />
                </Button>
              </Link>
              <IconButton size="small">
                <ChevronLeftIcon />
              </IconButton>
            </Stack>
          </Stack>
        </Box>
        <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
          <Stack spacing={3}>
            {memberRows.map((row, rowIndex) => (
              <Grid container spacing={2.5} key={`member-row-${rowIndex}`}>
                {row.map((item) => (
                  <Grid
                    size={{ xs: 12, sm: 6, md: row.length === 3 ? 4 : 3 }}
                    key={item.label}
                  >
                    <DetailField label={item.label} value={item.value} />
                  </Grid>
                ))}
              </Grid>
            ))}
          </Stack>
        </CardContent>
      </Card>
      <Box
        component="section"
        sx={{
          width: "100%",
          border: 1,
          borderColor: "divider",
          borderRadius: 1.5,
          bgcolor: "#f7f7f8",
          p: 2.5,
        }}
      >
        <Stack spacing={2.75}>
          <Box
            sx={{
              minHeight: 70,
              borderBottom: 1,
              borderColor: "divider",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              pb: 1.25,
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Typography
              variant="subtitle1"
              color="text.primary"
              fontWeight={600}
            >
              Activity Logs
            </Typography>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Button
                variant="outlined"
                sx={{
                  minWidth: 40,
                  width: 40,
                  height: 36,
                  p: 0,
                  borderRadius: 1,
                }}
              >
                <AddIcon sx={{ fontSize: 20 }} />
              </Button>
              <IconButton size="small">
                <ChevronLeftIcon />
              </IconButton>
            </Stack>
          </Box>
          {sections.map((section, index) => (
            <ActivitySectionCard
              key={`${section.title}-${index}`}
              section={section}
              defaultExpanded
            />
          ))}

          <Divider />
        </Stack>
      </Box>
    </Stack>
  );
};
