import Add from "@mui/icons-material/Add";
import ArrowBackIosNew from "@mui/icons-material/ArrowBackIosNew";
import AttachFile from "@mui/icons-material/AttachFile";
import Campaign from "@mui/icons-material/Campaign";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import ChevronRight from "@mui/icons-material/ChevronRight";
import EditOutlined from "@mui/icons-material/EditOutlined";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import Phone from "@mui/icons-material/Phone";
import Remove from "@mui/icons-material/Remove";
import VolumeUp from "@mui/icons-material/VolumeUp";
import {
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  Grid,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";

const memberRows = [
  [
    { label: "Contact number", value: "8618407477" },
    { label: "Customer Name", value: "Suresh" },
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
  [{ label: "Remarks", value: "HE IS ELIGIBEL FOR 5*25 CHIT" }],
];

const communicationRows = [
  {
    kind: "voice",
    call: "06/21 - 12:07 PM",
    employee: "Employee Name | Employee ID",
    details: [
      ["Call connected:", "Yes"],
      ["Status:", "Hot"],
      ["Product:", "3x30"],
      ["Next action:", "00-00-0000"],
    ],
    note: "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
    hasAudio: true,
  },
  {
    kind: "missed",
    call: "04 Dec 2021 - 12:07 PM",
    employee: "Employee Name | Employee ID",
    detailLines: [
      [
        ["Campaign Name:", "Facebook -NOV-2024"],
        ["Call connected:", "No"],
        ["Reason", "Phone switched off"],
        ["Next auction", "00-00-0000"],
        ["Re-assign this lead to other user", "Employee Name | Employee ID"],
      ],
      [
        ["Campaign Name:", "Facebook -NOV-2024"],
        ["Call connected:", "No"],
        ["Reason", "Phone switched off"],
      ],
    ],
    note: "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
    hasAudio: false,
  },
];

const sectionsData = [
  {
    title: "Today",
    actions: true,
    empty: true,
  },
  {
    title: "Today",
    actions: true,
    subtitle: "Communication history",
    entries: communicationRows,
  },
  {
    title: "Wednesday 03 Dec 2021",
    entries: communicationRows,
  },
  {
    title: "Monday 01 Dec 2021",
    entries: communicationRows,
  },
];

function DetailItem({ label, value, editable = false }) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography variant="body2" color="text.primary">
          {value}
        </Typography>
        {editable ? (
          <IconButton size="small" aria-label={`edit ${label.toLowerCase()}`}>
            <EditOutlined sx={{ fontSize: 16 }} />
          </IconButton>
        ) : null}
      </Stack>
    </Stack>
  );
}

function ActionButton({ label, icon }) {
  return (
    <Button
      variant="outlined"
      size="small"
      startIcon={icon}
      sx={{
        textTransform: "none",
        minWidth: 0,
        borderColor: "divider",
        color: "text.primary",
        bgcolor: "background.paper",
        px: 1.25,
        py: 0.5,
        fontSize: 12,
      }}
    >
      {label}
    </Button>
  );
}

function AudioBar() {
  return (
    <Box
      sx={{
        borderRadius: 999,
        bgcolor: "#f3f4f8",
        px: 1.5,
        py: 1,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ minWidth: 110 }}
        >
          <IconButton size="small" aria-label="pause">
            <Stack direction="row" spacing={0.25}>
              <Remove
                sx={{
                  transform: "rotate(90deg)",
                  fontSize: 12,
                  color: "text.primary",
                }}
              />
              <Remove
                sx={{
                  transform: "rotate(90deg)",
                  fontSize: 12,
                  color: "text.primary",
                }}
              />
            </Stack>
          </IconButton>
          <Typography variant="body2" sx={{ fontSize: 12 }}>
            0:13 / 6:48
          </Typography>
        </Stack>
        <Box sx={{ flex: 1 }}>
          <Box
            sx={{
              height: 4,
              borderRadius: 999,
              bgcolor: "#cfd4e4",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: 28,
                height: "100%",
                borderRadius: 999,
                bgcolor: "text.primary",
              }}
            />
          </Box>
        </Box>
        <VolumeUp sx={{ fontSize: 18, color: "text.secondary" }} />
        <ChevronRight sx={{ fontSize: 18, color: "text.secondary" }} />
      </Stack>
    </Box>
  );
}

function CommunicationEntry({ entry, isLast }) {
  return (
    <Box
      sx={{
        pb: isLast ? 0 : 2.5,
        borderBottom: isLast ? "none" : 1,
        borderColor: "divider",
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Box sx={{ pt: 0.25 }}>
          {entry.kind === "voice" ? (
            <Phone sx={{ fontSize: 18, color: "#62c37a" }} />
          ) : (
            <Phone sx={{ fontSize: 18, color: "#e25b5b" }} />
          )}
        </Box>
        <Stack spacing={1.25} sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            spacing={1}
          >
            <Stack direction="row" spacing={0.75} flexWrap="wrap">
              <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
                Call:
              </Typography>
              <Typography sx={{ fontSize: 10, color: "text.primary" }}>
                {entry.call}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <Campaign sx={{ fontSize: 16, color: "text.secondary" }} />
              <Typography variant="caption" color="text.secondary">
                {entry.employee}
              </Typography>
            </Stack>
          </Stack>
          {entry.details ? (
            <Stack direction="row" spacing={2.75} flexWrap="wrap" useFlexGap>
              {entry.details.map(([label, value]) => (
                <Stack key={`${label}-${value}`} direction="row" spacing={0.75}>
                  <Typography variant="caption" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography variant="caption" color="text.primary">
                    {value}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          ) : null}

          {entry.detailLines ? (
            <Stack spacing={0.5}>
              {entry.detailLines.map((line, lineIndex) => (
                <Stack
                  key={`line-${lineIndex}`}
                  direction="row"
                  spacing={2.75}
                  flexWrap="wrap"
                  useFlexGap
                >
                  {line.map(([label, value]) => (
                    <Stack
                      key={`${label}-${value}-${lineIndex}`}
                      direction="row"
                      spacing={0.75}
                    >
                      <Typography variant="caption" color="text.secondary">
                        {label}
                      </Typography>
                      <Typography variant="caption" color="text.primary">
                        {value}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              ))}
            </Stack>
          ) : null}

          {entry.hasAudio ? <AudioBar /> : null}

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={1}
          >
            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              sx={{ minWidth: 0 }}
            >
              <ChatBubbleOutline
                sx={{ fontSize: 16, color: "text.secondary" }}
              />
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {entry.note}
              </Typography>
            </Stack>
            <ChevronRight sx={{ fontSize: 18, color: "text.secondary" }} />
          </Stack>
        </Stack>
      </Stack>
    </Box>
  );
}

function ActivityCard({ section, defaultExpanded = true }) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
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
            alignItems="center"
            justifyContent="space-between"
            sx={{ pb: 1.5, borderBottom: 1, borderColor: "divider" }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  bgcolor: "#ef3d33",
                }}
              />
              <Typography variant="body2" color="text.primary">
                {section.title}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              {section.actions ? (
                <>
                  <ActionButton
                    label="Add comment"
                    icon={<ChatBubbleOutline sx={{ fontSize: 14 }} />}
                  />
                  <ActionButton
                    label="Add attachment"
                    icon={<AttachFile sx={{ fontSize: 14 }} />}
                  />
                </>
              ) : null}
              <IconButton
                size="small"
                aria-label={expanded ? "collapse section" : "expand section"}
                onClick={() => setExpanded((prev) => !prev)}
              >
                <KeyboardArrowUp
                  sx={{
                    transform: expanded ? "rotate(0deg)" : "rotate(180deg)",
                    transition: "transform 0.2s ease",
                  }}
                />
              </IconButton>
            </Stack>
          </Stack>
          <Collapse in={expanded} timeout="auto" unmountOnExit={false}>
            <Stack spacing={2}>
              {section.subtitle ? (
                <Typography variant="body2" color="text.secondary">
                  {section.subtitle}
                </Typography>
              ) : null}

              {section.empty ? (
                <Stack
                  alignItems="center"
                  justifyContent="center"
                  sx={{ py: 4 }}
                >
                  <Stack spacing={1} alignItems="center">
                    <Box
                      sx={{
                        width: 60,
                        height: 49,
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "text.disabled",
                      }}
                    >
                      <AttachFile sx={{ fontSize: 28 }} />
                    </Box>
                    <Typography variant="body2" color="text.disabled">
                      No record found
                    </Typography>
                  </Stack>
                </Stack>
              ) : (
                <Box
                  sx={{
                    borderRadius: 1,
                    overflow: "hidden",
                    border: 1,
                    borderColor: "divider",
                    bgcolor: "#fafafa",
                  }}
                >
                  <Stack spacing={0} sx={{ p: 2 }}>
                    {section.entries?.map((entry, index) => (
                      <Box
                        key={`${section.title}-${index}`}
                        sx={{ pt: index === 0 ? 0 : 2.5 }}
                      >
                        <CommunicationEntry
                          entry={entry}
                          isLast={index === (section.entries?.length || 0) - 1}
                        />
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          </Collapse>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function MemberDetailActivitySection() {
  const [activityExpanded, setActivityExpanded] = useState(true);

  const generatedText = useMemo(
    () => ({
      strong: "Generated Date04 Dec 2021",
      normal: ", 01:18 PM",
    }),
    [],
  );

  return (
    <Box component="section" sx={{ width: "100%" }}>
      <Stack spacing={2.5}>
        <Box
          component="header"
          sx={{
            display: "flex",
            alignItems: "center",
            minHeight: 46,
            py: 1,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <IconButton size="small" aria-label="go back">
              <ArrowBackIosNew sx={{ fontSize: 18 }} />
            </IconButton>
            <Typography variant="body2" fontWeight={600}>
              Member details
            </Typography>
          </Stack>
        </Box>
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
                sx={{ pb: 1.5, borderBottom: 1, borderColor: "divider" }}
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  Member details
                </Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="body2" color="text.primary">
                    <Box component="span" sx={{ fontWeight: 600 }}>
                      {generatedText.strong}
                    </Box>
                    <Box component="span">{generatedText.normal}</Box>
                  </Typography>
                  <IconButton size="small" aria-label="collapse member details">
                    <KeyboardArrowUp />
                  </IconButton>
                </Stack>
              </Stack>
              <Stack spacing={2}>
                {memberRows.map((row, rowIndex) => (
                  <Grid container spacing={2.5} key={`member-row-${rowIndex}`}>
                    {row.map((item, itemIndex) => (
                      <Grid
                        key={`${item.label}-${itemIndex}`}
                        size={{
                          xs: 12,
                          sm: row.length === 1 ? 12 : 6,
                          md: row.length === 1 ? 6 : 3,
                        }}
                      >
                        <DetailItem
                          label={item.label}
                          value={item.value}
                          editable={item.editable}
                        />
                      </Grid>
                    ))}
                  </Grid>
                ))}
              </Stack>
            </Stack>
          </CardContent>
        </Card>
        <Card
          variant="outlined"
          sx={{
            borderRadius: 1,
            bgcolor: "#f7f7f7",
          }}
        >
          <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
            <Stack spacing={2.5}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ pb: 1.5, borderBottom: 1, borderColor: "divider" }}
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  Activity Logs
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Button
                    variant="outlined"
                    size="small"
                    aria-label="add activity"
                    sx={{ minWidth: 0, px: 2, py: 0.75 }}
                  >
                    <Add sx={{ fontSize: 20 }} />
                  </Button>
                  <IconButton
                    size="small"
                    aria-label={
                      activityExpanded
                        ? "collapse activity logs"
                        : "expand activity logs"
                    }
                    onClick={() => setActivityExpanded((prev) => !prev)}
                  >
                    <KeyboardArrowUp
                      sx={{
                        transform: activityExpanded
                          ? "rotate(0deg)"
                          : "rotate(180deg)",
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </IconButton>
                </Stack>
              </Stack>
              <Collapse
                in={activityExpanded}
                timeout="auto"
                unmountOnExit={false}
              >
                <Stack spacing={2.5}>
                  {sectionsData.map((section, index) => (
                    <ActivityCard
                      key={`${section.title}-${index}`}
                      section={section}
                      defaultExpanded
                    />
                  ))}
                </Stack>
              </Collapse>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
