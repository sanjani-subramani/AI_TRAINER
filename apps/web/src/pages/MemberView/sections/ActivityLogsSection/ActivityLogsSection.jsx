import AddIcon from "@mui/icons-material/Add";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import PhoneIcon from "@mui/icons-material/Phone";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";
import { EMPLOYEE_VIEW_CARD_SHADOW } from "../../../Employee/View/EmployeeViewSectionCard";
import { AttachmentUploadModal } from "./components/AttachmentUploadModal";
import { AuditLogItem } from "./components/AuditLogItem";
import { CommentModal } from "./components/CommentModal";
import { CommunicationHistoryItem } from "./components/CommunicationHistoryItem";
import { VoiceRecordingPlayer } from "./components/VoiceRecordingPlayer";

const DEFAULT_ACTIVITY_GROUPS = [
  {
    id: "today-empty",
    dateTitle: "Today",
    isEmpty: true,
  },
  {
    id: "today-populated",
    dateTitle: "Today",
    generatedDate: "04 Dec 2021, 01:18 PM",
    subtitle: "Communication history",
    items: [
      {
        kind: "audit",
        type: "converted",
        timestamp: "04 Dec 2021, 10:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "audit",
        type: "modification",
        timestamp: "04 Dec 2021, 10:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
        changes: [
          "Email Id - a@email.com updated as Email Id - abc@email.com",
          "Product changed from 3x30 to 5x40",
          "Secondary assignee Employee Name | 123Employee ID to Employee Name | 231 Employee ID",
          "Primary assignee Employee Name | 123Employee ID to Employee Name | 231 Employee ID",
          "Status changed from WARM to HOT",
          "Follow-up date 01 Dec 2021 to 10 Dec 2021",
          "Assign date 01 Dec 2021 to 10 Dec 2021",
          "Person who is ready to .....",
        ],
      },
      {
        kind: "comm",
        channel: "sms",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "comm",
        channel: "email",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Thank you for your assistance.",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "comm",
        channel: "call",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Hello. Thank you for calling...",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "audit",
        type: "modified",
        timestamp: "04 Dec 2021, 01:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "voice",
        timestamp: "06/21 - 12:07 PM",
        duration: 408,
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
    ],
  },
  {
    id: "wednesday-03",
    dateTitle: "Wednesday 03 Dec 2021",
    subtitle: "Communication history",
    items: [
      {
        kind: "audit",
        type: "converted",
        timestamp: "04 Dec 2021, 10:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "audit",
        type: "modification",
        timestamp: "04 Dec 2021, 10:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
        changes: [
          "Email Id - a@email.com updated as Email Id - abc@email.com",
          "Product changed from 3x30 to 5x40",
          "Secondary assignee Employee Name | 123Employee ID to Employee Name | 231 Employee ID",
          "Primary assignee Employee Name | 123Employee ID to Employee Name | 231 Employee ID",
          "Status changed from WARM to HOT",
          "Follow-up date 01 Dec 2021 to 10 Dec 2021",
          "Assign date 01 Dec 2021 to 10 Dec 2021",
        ],
      },
      {
        kind: "comm",
        channel: "sms",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "comm",
        channel: "email",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Thank you for your assistance.",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "comm",
        channel: "call",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Hello. Thank you for calling...",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "audit",
        type: "modified",
        timestamp: "04 Dec 2021, 01:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "voice",
        timestamp: "06/21 - 12:07 PM",
        duration: 408,
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
    ],
  },
  {
    id: "monday-01",
    dateTitle: "Monday 01 Dec 2021",
    subtitle: "Communication history",
    items: [
      {
        kind: "audit",
        type: "converted",
        timestamp: "04 Dec 2021, 10:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "audit",
        type: "modification",
        timestamp: "04 Dec 2021, 10:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
        changes: [
          "Product changed from 3x30 to 5x40",
          "Secondary assignee Employee Name | 123Employee ID to Employee Name | 231 Employee ID",
        ],
      },
      {
        kind: "comm",
        channel: "sms",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Yes, I will be available this afternoon. Please have them ready by 1PM. I sho...",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "comm",
        channel: "email",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Thank you for your assistance.",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "comm",
        channel: "call",
        timestamp: "04 Dec 2021, 01:18 PM",
        message: "Hello. Thank you for calling...",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "audit",
        type: "modified",
        timestamp: "04 Dec 2021, 01:18 PM",
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
      {
        kind: "voice",
        timestamp: "06/21 - 12:07 PM",
        duration: 408,
        employeeName: "Employee Name",
        employeeId: "Employee ID",
      },
    ],
  },
];

export const ActivityLogsSection = ({
  activityGroups = DEFAULT_ACTIVITY_GROUPS,
  onAddLog,
}) => {
  const [sectionExpanded, setSectionExpanded] = useState(true);
  const [expandedCards, setExpandedCards] = useState({
    "today-empty": true,
    "today-populated": true,
    "wednesday-03": true,
    "monday-01": true,
  });
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [activeCardId, setActiveCardId] = useState(null);

  const toggleCard = (id) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenComment = (cardId) => {
    setActiveCardId(cardId);
    setCommentModalOpen(true);
  };

  const handleOpenAttachment = (cardId) => {
    setActiveCardId(cardId);
    setAttachmentModalOpen(true);
  };

  const handleAddComment = (commentText) => {
    if (onAddLog) {
      onAddLog({ type: "comment", text: commentText, cardId: activeCardId });
    }
  };

  const handleUploadAttachments = (files) => {
    if (onAddLog) {
      onAddLog({ type: "attachment", files, cardId: activeCardId });
    }
  };

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "8px",
        boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
        bgcolor: "#FFFFFF",
        mb: 2.5,
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: 2.5 } }}>
        {/* Section Header */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: sectionExpanded ? 2.5 : 0 }}
        >
          <Typography
            variant="h6"
            sx={{
              fontSize: "16px",
              fontWeight: 600,
              color: "#111827",
            }}
            data-tour="activity-logs"
          >
            Activity Logs
          </Typography>

          <Stack direction="row" spacing={1} alignItems="center">
            <IconButton
              size="small"
              onClick={() => handleOpenComment(null)}
              aria-label="add activity log"
              sx={{
                border: "1px solid #E5E7EB",
                borderRadius: 1.5,
                p: 0.75,
                color: "#374151",
                "&:hover": { bgcolor: "#F9FAFB" },
              }}
            >
              <AddIcon sx={{ fontSize: 18 }} />
            </IconButton>

            <IconButton
              size="small"
              onClick={() => setSectionExpanded((prev) => !prev)}
              aria-label={sectionExpanded ? "collapse activity logs" : "expand activity logs"}
              sx={{
                border: "1px solid #E5E7EB",
                borderRadius: 1.5,
                p: 0.75,
                color: "#374151",
                "&:hover": { bgcolor: "#F9FAFB" },
              }}
            >
              {sectionExpanded ? (
                <KeyboardArrowUpIcon sx={{ fontSize: 18 }} />
              ) : (
                <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />
              )}
            </IconButton>
          </Stack>
        </Stack>

        {/* Section Content */}
        <Collapse in={sectionExpanded}>
          <Stack spacing={2.5}>
            {activityGroups.map((group) => {
              const isCardExpanded = expandedCards[group.id] !== false;

              return (
                <Card
                  key={group.id}
                  variant="outlined"
                  sx={{
                    borderRadius: 2,
                    borderColor: "#E5E7EB",
                    bgcolor: "#FFFFFF",
                  }}
                >
                  <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                    {/* Card Header */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box
                          sx={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            bgcolor: "#EF4444",
                          }}
                        />
                        <Typography
                          variant="subtitle2"
                          sx={{ fontSize: "14px", fontWeight: 700, color: "#111827" }}
                        >
                          {group.dateTitle}
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1.5} alignItems="center">
                        {group.generatedDate && (
                          <Typography
                            variant="caption"
                            sx={{ fontSize: "12px", color: "#6B7280" }}
                          >
                            Generated Date{" "}
                            <Box component="span" sx={{ fontWeight: 600, color: "#111827" }}>
                              {group.generatedDate}
                            </Box>
                          </Typography>
                        )}

                        <IconButton
                          size="small"
                          onClick={() => handleOpenComment(group.id)}
                          aria-label={`edit ${group.dateTitle} logs`}
                          sx={{ p: 0.5, color: "#6B7280" }}
                        >
                          <EditOutlinedIcon sx={{ fontSize: 16 }} />
                        </IconButton>

                        <IconButton
                          size="small"
                          onClick={() => toggleCard(group.id)}
                          aria-label={isCardExpanded ? `collapse ${group.dateTitle}` : `expand ${group.dateTitle}`}
                          sx={{ p: 0.5, color: "#6B7280" }}
                        >
                          {isCardExpanded ? (
                            <KeyboardArrowUpIcon sx={{ fontSize: 18 }} />
                          ) : (
                            <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />
                          )}
                        </IconButton>
                      </Stack>
                    </Stack>

                    {/* Card Content */}
                    <Collapse in={isCardExpanded}>
                      <Box sx={{ mt: 2 }}>
                        {group.isEmpty ? (
                          /* Empty State */
                          <Box sx={{ py: 3, textAlign: "center" }}>
                            <FolderOpenOutlinedIcon sx={{ fontSize: 44, color: "#D1D5DB", mb: 1 }} />
                            <Typography
                              variant="body2"
                              sx={{ color: "#9CA3AF", fontSize: "13px", mb: 2 }}
                            >
                              No record found
                            </Typography>
                            <Stack direction="row" spacing={1.5} justifyContent="flex-start">
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<ChatBubbleOutlineIcon sx={{ fontSize: 14 }} />}
                                onClick={() => handleOpenComment(group.id)}
                                sx={{
                                  color: "#374151",
                                  borderColor: "#D1D5DB",
                                  fontSize: "12px",
                                  textTransform: "none",
                                }}
                              >
                                Add comment
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<AttachFileIcon sx={{ fontSize: 14 }} />}
                                onClick={() => handleOpenAttachment(group.id)}
                                sx={{
                                  color: "#374151",
                                  borderColor: "#D1D5DB",
                                  fontSize: "12px",
                                  textTransform: "none",
                                }}
                              >
                                Add attachment
                              </Button>
                            </Stack>
                          </Box>
                        ) : (
                          /* Populated List */
                          <Box>
                            {group.subtitle && (
                              <Typography
                                variant="caption"
                                sx={{
                                  display: "block",
                                  fontSize: "13px",
                                  fontWeight: 600,
                                  color: "#374151",
                                  mb: 1.5,
                                }}
                              >
                                {group.subtitle}
                              </Typography>
                            )}

                            <Stack spacing={0.5}>
                              {group.items?.map((item, idx) => {
                                if (item.kind === "audit") {
                                  return (
                                    <AuditLogItem
                                      key={idx}
                                      type={item.type}
                                      timestamp={item.timestamp}
                                      employeeName={item.employeeName}
                                      employeeId={item.employeeId}
                                      changes={item.changes}
                                    />
                                  );
                                }

                                if (item.kind === "comm") {
                                  return (
                                    <CommunicationHistoryItem
                                      key={idx}
                                      channel={item.channel}
                                      timestamp={item.timestamp}
                                      message={item.message}
                                      employeeName={item.employeeName}
                                      employeeId={item.employeeId}
                                    />
                                  );
                                }

                                if (item.kind === "voice") {
                                  return (
                                    <VoiceRecordingPlayer
                                      key={idx}
                                      timestamp={item.timestamp}
                                      duration={item.duration}
                                      employeeName={item.employeeName}
                                      employeeId={item.employeeId}
                                    />
                                  );
                                }

                                return null;
                              })}
                            </Stack>

                            {/* Bottom Action Bar */}
                            <Stack
                              direction="row"
                              spacing={1.5}
                              flexWrap="wrap"
                              sx={{ mt: 2, pt: 1.5, borderTop: "1px solid #F3F4F6" }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<ChatBubbleOutlineIcon sx={{ fontSize: 14 }} />}
                                onClick={() => handleOpenComment(group.id)}
                                sx={{ color: "#374151", borderColor: "#D1D5DB", fontSize: "12px", textTransform: "none" }}
                              >
                                Add comment
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<AttachFileIcon sx={{ fontSize: 14 }} />}
                                onClick={() => handleOpenAttachment(group.id)}
                                sx={{ color: "#374151", borderColor: "#D1D5DB", fontSize: "12px", textTransform: "none" }}
                              >
                                Add attachment
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<PhoneIcon sx={{ fontSize: 14 }} />}
                                sx={{ color: "#374151", borderColor: "#D1D5DB", fontSize: "12px", textTransform: "none" }}
                              >
                                Add Call
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<SmsOutlinedIcon sx={{ fontSize: 14 }} />}
                                sx={{ color: "#374151", borderColor: "#D1D5DB", fontSize: "12px", textTransform: "none" }}
                              >
                                Add SMS
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<WhatsAppIcon sx={{ fontSize: 14, color: "#25D366" }} />}
                                sx={{ color: "#374151", borderColor: "#D1D5DB", fontSize: "12px", textTransform: "none" }}
                              >
                                Add What&apos;s up
                              </Button>
                            </Stack>
                          </Box>
                        )}
                      </Box>
                    </Collapse>
                  </CardContent>
                </Card>
              );
            })}
          </Stack>
        </Collapse>
      </CardContent>

      {/* Comment Modal */}
      <CommentModal
        open={commentModalOpen}
        onClose={() => setCommentModalOpen(false)}
        onAddComment={handleAddComment}
      />

      {/* Attachment Upload Modal */}
      <AttachmentUploadModal
        open={attachmentModalOpen}
        onClose={() => setAttachmentModalOpen(false)}
        onUpload={handleUploadAttachments}
      />
    </Card>
  );
};

ActivityLogsSection.propTypes = {
  activityGroups: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      dateTitle: PropTypes.string.isRequired,
      generatedDate: PropTypes.string,
      isEmpty: PropTypes.bool,
      subtitle: PropTypes.string,
      items: PropTypes.array,
    })
  ),
  onAddLog: PropTypes.func,
};

export default ActivityLogsSection;
