import AddIcon from "@mui/icons-material/Add";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import AttachmentOutlinedIcon from "@mui/icons-material/AttachmentOutlined";
import CallIcon from "@mui/icons-material/Call";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import PauseIcon from "@mui/icons-material/Pause";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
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
    { label: "Allocated person", value: "KISHORE KUMAR D K-KCEM2452" },
    { label: "Assigned date", value: "29-01-2025" },
    { label: "Status", value: "HOT", editable: true },
    { label: "Next Follow-up date", value: "29-01-2025", editable: true },
  ],
];

const remarks = "HE IS ELIGIBEL FOR 5*25 CHIT";

const communicationHistoryItems = [
  {
    type: "Lead converted:",
    date: "04 Dec 2021, 10:18 PM",
    detail: null,
    icon: "description",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Email Id - a@email.com updated as Email Id - abc@email.com",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Product changed from 3x30 to 5x40",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail:
      "Secondary assignee Employee Name | 123Employee ID to  Employee Name | 231 Employee ID",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail:
      "Primary assignee Employee Name | 123Employee ID to  Employee Name | 231 Employee ID",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Status changed from WARM to HOT",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Follow-up date 01 Dec 2021 to 10 Dec 2021",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Follow-up date 01 Dec 2021 to 10 Dec 2021",
    icon: "edit",
  },
  {
    type: "Modified",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Assign date date 01 Dec 2021 to 10 Dec 2021",
    icon: "edit",
  },
  {
    type: "Remarks",
    date: "04 Dec 2021, 10:18 PM",
    detail: "Person who is ready to ......",
    icon: "remark",
  },
  {
    type: "SMS:",
    date: "04 Dec 2021, 01:18 PM",
    detail:
      "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
    icon: "sms",
    trailing: true,
  },
  {
    type: "Email:",
    date: "04 Dec 2021, 01:18 PM",
    detail: "Thank you for your assistance.",
    icon: "email",
    trailing: true,
  },
  {
    type: "Call:",
    date: "04 Dec 2021, 01:18 PM",
    detail: "Hello. Thank you for calling...",
    icon: "call",
    trailing: true,
  },
  {
    type: "Lead modified:",
    date: "04 Dec 2021, 01:18 PM",
    detail: null,
    icon: "person",
  },
  {
    type: "Call:",
    date: "06/21 - 12:07 PM",
    detail: null,
    icon: "callPlayer",
    player: true,
  },
];

const days = [
  {
    title: "Today",
    generatedDate: "Generated Date 04 Dec 2021, 01:18 PM",
    subtitle: "Communication history",
    items: communicationHistoryItems,
    footerActions: [
      { label: "Add Call", icon: "call" },
      { label: "Add SMS", icon: "sms" },
      { label: "Add What's up", icon: "whatsapp" },
    ],
  },
  {
    title: "Wednesday 03 Dec 2021",
    generatedDate: "",
    subtitle: null,
    items: communicationHistoryItems,
    footerActions: [],
  },
  {
    title: "Monday 01 Dec 2021",
    generatedDate: "",
    subtitle: null,
    items: communicationHistoryItems
      .slice(0, 6)
      .concat(communicationHistoryItems.slice(10)),
    footerActions: [],
  },
];

const _getItemIcon = (type) => {
  switch (type) {
    case "description":
      return (
        <DescriptionOutlinedIcon
          sx={{ fontSize: 16, color: "text.secondary" }}
        />
      );
    case "edit":
      return (
        <EditOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
      );
    case "remark":
      return (
        <DescriptionOutlinedIcon
          sx={{ fontSize: 16, color: "text.secondary" }}
        />
      );
    case "sms":
      return <SmsOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />;
    case "email":
      return (
        <EmailOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
      );
    case "call":
      return <CallIcon sx={{ fontSize: 16, color: "text.secondary" }} />;
    case "person":
      return (
        <PersonOutlineIcon sx={{ fontSize: 16, color: "text.secondary" }} />
      );
    case "callPlayer":
      return <CallIcon sx={{ fontSize: 16, color: "text.secondary" }} />;
    default:
      return (
        <DescriptionOutlinedIcon
          sx={{ fontSize: 16, color: "text.secondary" }}
        />
      );
  }
};

const DetailField = ({ label, value, editable = false }) => (
  <Stack spacing={0.5} minWidth={0}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      justifyContent="space-between"
    >
      <Typography
        variant="body2"
        color="text.primary"
        sx={{ wordBreak: "break-word" }}
      >
        {value}
      </Typography>
      {editable && (
        <EditOutlinedIcon
          sx={{ fontSize: 15, color: "text.secondary", flexShrink: 0 }}
        />
      )}
    </Stack>
  </Stack>
);

const TimelineRow = ({ item, isLast }) => (
  <Box component="li" sx={{ listStyle: "none", m: 0, p: 0 }}>
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="stretch"
      sx={{
        pb: 1.5,
        borderBottom: isLast ? "none" : 1,
        borderColor: "divider",
      }}
    >
      <Stack alignItems="center" sx={{ width: 28, flexShrink: 0 }}>
        <Box
          sx={{
            width: 28,
            display: "flex",
            justifyContent: "center",
            position: "relative",
            zIndex: 1,
            bgcolor: "background.paper",
          }}
        >
          <Box
            sx={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              border: 1,
              borderColor: "divider",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "background.paper",
            }}
          ></Box>
        </Box>
        {!isLast && (
          <Box
            sx={{
              width: 1,
              flex: 1,
              bgcolor: "divider",
              minHeight: item.player ? 72 : 36,
            }}
          />
        )}
      </Stack>
      {item.player ? (
        <Stack spacing={2} flex={1} pt={0.5}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Stack direction="row" spacing={0.75} alignItems="center">
              <Typography variant="caption" color="text.secondary">
                {item.type}
              </Typography>
              <Typography variant="caption" color="text.primary">
                {item.date}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <PersonOutlineIcon
                sx={{ fontSize: 18, color: "text.secondary" }}
              />
              <Typography variant="caption" color="text.secondary">
                Employee Name | Employee ID
              </Typography>
            </Stack>
          </Stack>
          <Box
            sx={{
              bgcolor: "#f0f2f5",
              borderRadius: 8,
              px: 1.5,
              py: 1.25,
            }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ minWidth: 110 }}
              >
                <IconButton size="small" sx={{ color: "text.primary" }}>
                  <PauseIcon sx={{ fontSize: 16 }} />
                </IconButton>
                <Typography variant="body2" color="text.primary">
                  0:13 / 6:48
                </Typography>
              </Stack>
              <Box
                sx={{
                  flex: 1,
                  height: 4,
                  borderRadius: 999,
                  bgcolor: "primary.light",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 42,
                    borderRadius: 999,
                    bgcolor: "text.primary",
                  }}
                />
              </Box>
              <VolumeUpOutlinedIcon
                sx={{ fontSize: 18, color: "text.secondary" }}
              />
              <ArrowBackIosNewIcon
                sx={{
                  fontSize: 12,
                  color: "text.secondary",
                  transform: "rotate(180deg)",
                }}
              />
            </Stack>
          </Box>
        </Stack>
      ) : (
        <Stack flex={1} spacing={0.75} pt={0.5}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="caption" color="text.secondary">
              {item.type}
            </Typography>
            <Typography variant="caption" color="text.primary">
              {item.date}
            </Typography>
          </Stack>
          {item.detail && (
            <Stack direction="row" spacing={0.75} alignItems="center">
              {item.icon === "sms" && (
                <ChatBubbleOutlineIcon
                  sx={{ fontSize: 18, color: "text.secondary" }}
                />
              )}
              {item.icon === "email" && (
                <EmailOutlinedIcon
                  sx={{ fontSize: 18, color: "text.secondary" }}
                />
              )}
              {item.icon === "call" && (
                <DescriptionOutlinedIcon
                  sx={{ fontSize: 18, color: "text.secondary" }}
                />
              )}
              {!["sms", "email", "call"].includes(item.icon) && (
                <DescriptionOutlinedIcon
                  sx={{ fontSize: 18, color: "text.secondary" }}
                />
              )}
              <Typography variant="caption" color="text.secondary" noWrap>
                {item.detail}
              </Typography>
            </Stack>
          )}

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            justifyContent="space-between"
          >
            <Stack direction="row" spacing={0.75} alignItems="center">
              <PersonOutlineIcon
                sx={{ fontSize: 18, color: "text.secondary" }}
              />
              <Typography variant="caption" color="text.secondary">
                Employee Name | Employee ID
              </Typography>
            </Stack>
            {item.trailing && (
              <ArrowBackIosNewIcon
                sx={{
                  fontSize: 12,
                  color: "text.secondary",
                  transform: "rotate(180deg)",
                }}
              />
            )}
          </Stack>
        </Stack>
      )}
    </Stack>
  </Box>
);

const DayCard = ({ day, showSubtitle = false, showActions = false }) => (
  <Card
    variant="outlined"
    sx={{
      borderRadius: 1,
      boxShadow: "0px 2px 4px rgba(34, 43, 69, 0.2)",
    }}
  >
    <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
      <Stack spacing={2.5}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{
            minHeight: 46,
            pb: 1.5,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                bgcolor: "#ff4d4f",
              }}
            />
            <Typography variant="body2" color="text.primary">
              {day.title}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={2} alignItems="center">
            <Typography variant="body2" color="text.primary" textAlign="right">
              {day.generatedDate}
            </Typography>
            {day.generatedDate ? null : <Box sx={{ width: 44 }} />}
            <IconButton size="small" aria-label="collapse section">
              <ExpandLessIcon sx={{ fontSize: 18, color: "text.secondary" }} />
            </IconButton>
          </Stack>
        </Stack>
        {showSubtitle && (
          <Typography variant="body2" color="text.secondary">
            {day.subtitle}
          </Typography>
        )}

        <Box>
          <Stack component="ul" spacing={1.5} sx={{ m: 0, p: 0 }}>
            {day.items.map((item, index) => (
              <TimelineRow
                key={`${item.type}-${index}`}
                item={item}
                isLast={index === day.items.length - 1}
              />
            ))}
          </Stack>
        </Box>
        {showActions && day.footerActions.length > 0 && (
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <Box sx={{ width: 159, display: { xs: "none", md: "block" } }} />
            {day.footerActions.map((action) => (
              <Button
                key={action.label}
                variant="outlined"
                color="inherit"
                sx={{
                  textTransform: "none",
                  color: "text.primary",
                  borderColor: "divider",
                  minHeight: 36,
                }}
                endIcon={
                  <Box
                    sx={{
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      border: 1,
                      borderColor: "divider",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {action.icon === "call" && (
                      <CallIcon sx={{ fontSize: 12 }} />
                    )}
                    {action.icon === "sms" && (
                      <SmsOutlinedIcon sx={{ fontSize: 12 }} />
                    )}
                    {action.icon === "whatsapp" && (
                      <WhatsAppIcon sx={{ fontSize: 12 }} />
                    )}
                  </Box>
                }
              >
                {action.label}
              </Button>
            ))}
          </Stack>
        )}
      </Stack>
    </CardContent>
  </Card>
);

export const Frame5Subsection = () => {
  return (
    <Box component="section" sx={{ width: "100%", pb: 2 }}>
      <Stack spacing={2}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ minHeight: 48 }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <ChevronLeftIcon sx={{ fontSize: 16, color: "text.secondary" }} />
            <Typography variant="body2" color="text.primary">
              Report
            </Typography>
          </Stack>
          <Box />
        </Stack>
        <Card
          variant="outlined"
          sx={{
            borderRadius: 1,
            boxShadow: "0px 2px 4px rgba(34, 43, 69, 0.2)",
          }}
        >
          <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
            <Stack spacing={3}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ pb: 1.5, borderBottom: 1, borderColor: "divider" }}
              >
                <Typography variant="subtitle1" color="text.primary">
                  Member details
                </Typography>
                <Stack direction="row" spacing={2.5} alignItems="center">
                  <Typography variant="body2" color="text.primary">
                    Generated Date04 Dec 2021, 01:18 PM
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Button
                      component={RouterLink}
                      to="/crm"
                      variant="outlined"
                      color="inherit"
                      sx={{
                        minWidth: 40,
                        width: 40,
                        height: 32,
                        p: 0,
                        borderColor: "divider",
                      }}
                    >
                      <EditOutlinedIcon
                        sx={{ fontSize: 18, color: "primary.main" }}
                      />
                    </Button>
                    <IconButton
                      size="small"
                      aria-label="collapse member details"
                    >
                      <ExpandLessIcon
                        sx={{ fontSize: 18, color: "text.secondary" }}
                      />
                    </IconButton>
                  </Stack>
                </Stack>
              </Stack>
              <Stack spacing={2.5}>
                {memberRows.map((row, rowIndex) => (
                  <Grid container spacing={2.5} key={rowIndex}>
                    {row.map((item) => (
                      <Grid item xs={12} sm={6} md={3} key={item.label}>
                        <DetailField {...item} />
                      </Grid>
                    ))}
                  </Grid>
                ))}

                <Grid container spacing={2.5}>
                  <Grid item xs={12} md={6}>
                    <DetailField label="Remarks" value={remarks} />
                  </Grid>
                </Grid>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
        <Box
          sx={{
            bgcolor: "#f5f6fa",
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            p: 2.5,
          }}
        >
          <Stack spacing={2.5}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ pb: 1.5, borderBottom: 1, borderColor: "divider" }}
            >
              <Typography variant="subtitle1" color="text.primary">
                Activity Logs
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Button
                  variant="outlined"
                  color="inherit"
                  sx={{
                    minWidth: 40,
                    width: 40,
                    height: 32,
                    p: 0,
                    borderColor: "divider",
                  }}
                >
                  <AddIcon sx={{ fontSize: 18, color: "primary.main" }} />
                </Button>
                <IconButton size="small" aria-label="collapse activity logs">
                  <ExpandLessIcon
                    sx={{ fontSize: 18, color: "text.secondary" }}
                  />
                </IconButton>
              </Stack>
            </Stack>
            <Card
              variant="outlined"
              sx={{
                borderRadius: 1,
                boxShadow: "0px 2px 4px rgba(34, 43, 69, 0.2)",
              }}
            >
              <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                <Stack spacing={3}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ pb: 1.5, borderBottom: 1, borderColor: "divider" }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          bgcolor: "#ff4d4f",
                        }}
                      />
                      <Typography variant="body2" color="text.primary">
                        Today
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button
                        variant="outlined"
                        color="inherit"
                        sx={{
                          minWidth: 40,
                          width: 40,
                          height: 32,
                          p: 0,
                          borderColor: "divider",
                        }}
                      >
                        <EditOutlinedIcon
                          sx={{ fontSize: 18, color: "primary.main" }}
                        />
                      </Button>
                      <IconButton
                        size="small"
                        aria-label="collapse empty today section"
                      >
                        <ExpandLessIcon
                          sx={{ fontSize: 18, color: "text.secondary" }}
                        />
                      </IconButton>
                    </Stack>
                  </Stack>
                  <Stack alignItems="center" spacing={1}>
                    <DescriptionOutlinedIcon
                      sx={{ fontSize: 44, color: "divider" }}
                    />
                    <Typography variant="caption" color="text.disabled">
                      No record found
                    </Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" spacing={1.5}>
                    <Button
                      variant="outlined"
                      color="inherit"
                      sx={{
                        textTransform: "none",
                        color: "text.primary",
                        borderColor: "divider",
                      }}
                      endIcon={
                        <Box
                          sx={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            border: 1,
                            borderColor: "divider",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <NotesOutlinedIcon sx={{ fontSize: 12 }} />
                        </Box>
                      }
                    >
                      Add comment
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      sx={{
                        textTransform: "none",
                        color: "text.primary",
                        borderColor: "divider",
                      }}
                      endIcon={
                        <Box
                          sx={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            border: 1,
                            borderColor: "divider",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <AttachmentOutlinedIcon sx={{ fontSize: 12 }} />
                        </Box>
                      }
                    >
                      Add attachment
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
            {days.map((day, index) => (
              <DayCard
                key={`${day.title}-${index}`}
                day={day}
                showSubtitle={index === 0}
                showActions={index === 0}
              />
            ))}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};
