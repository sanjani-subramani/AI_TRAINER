import AttachFileIcon from "@mui/icons-material/AttachFile";
import CallEndIcon from "@mui/icons-material/CallEnd";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import DialpadIcon from "@mui/icons-material/Dialpad";
import FreeBreakfastOutlinedIcon from "@mui/icons-material/FreeBreakfastOutlined";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import PauseIcon from "@mui/icons-material/Pause";
import PhoneIcon from "@mui/icons-material/Phone";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import RemoveIcon from "@mui/icons-material/Remove";
import SendIcon from "@mui/icons-material/Send";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useEffect, useState } from "react";

const CALL_OUTCOMES = [
  { value: "CONNECTED_INTERESTED", label: "Connected - Interested" },
  { value: "CONNECTED_NOT_INTERESTED", label: "Connected - Not Interested" },
  { value: "RNR", label: "RNR (Ring No Response)" },
  { value: "FOLLOW_UP", label: "Call Back / Follow Up Required" },
  { value: "WRONG_NUMBER", label: "Wrong Number" },
  { value: "BUSY", label: "Line Busy" },
];

// TRAINING CLONE: a neutral follow-up default (tomorrow 10:00) instead of a fixed 2025 date.
const defaultFollowUp = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
};

// TRAINING CLONE: shown in the message composers; nothing is ever sent from the training app.
const SIMULATED_NOTE = "Training mode: this is saved to the activity log only. Nothing is sent to the customer.";

const BREAK_REASONS = [
  "Tea / Coffee break",
  "Lunch break",
  "Training / Meeting",
  "System / Technical issue",
  "Personal break",
];

export const CallAreaSection = ({
  activeLead,
  isCalling = true,
  onEndCall,
  onSubmitOutcome,
  onActionClick,
  onAddLog,
  agentName = "Mohan",
  callStartedAt,
}) => {
  // Timer States
  const [seconds, setSeconds] = useState(301); // 00.05.01 default
  const [totalSpentSec, setTotalSpentSec] = useState(3901); // 01.05.01 default
  const [breakSec, setBreakSec] = useState(0);

  // In-Call Controls
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [keypadInput, setKeypadInput] = useState("");

  // Modals
  const [breakModalOpen, setBreakModalOpen] = useState(false);
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [breakReason, setBreakReason] = useState(BREAK_REASONS[0]);

  const [disposeModalOpen, setDisposeModalOpen] = useState(false);
  const [outcome, setOutcome] = useState("CONNECTED_INTERESTED");
  const [followUpDate, setFollowUpDate] = useState(defaultFollowUp);
  const [interestLevel, setInterestLevel] = useState("WARM"); // TRAINING CLONE: HOT or WARM for "Interested"
  const [productInterest, setProductInterest] = useState("3x30");
  const [notes, setNotes] = useState("");

  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [commentText, setCommentText] = useState("");

  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappText, setWhatsappText] = useState(
    `Hello ${activeLead?.customerName || "Customer"}, thank you for speaking with Kodachadri Chits. Here are the chit fund plan details for ${activeLead?.product || "3x30"}. Feel free to reply here!`
  );

  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [smsText, setSmsText] = useState(
    `Dear ${activeLead?.customerName || "Customer"}, thank you for your interest in Kodachadri Chits (${activeLead?.product || "3x30"}). Our representative will connect with you soon. - KCPL`
  );

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState(
    `Kodachadri Chit Fund - Scheme Details for ${activeLead?.product || "3x30"}`
  );
  const [emailBody, setEmailBody] = useState(
    `Dear ${activeLead?.customerName || "Valued Customer"},\n\nThank you for speaking with us today regarding Kodachadri Chits schemes. Attached is the brochure and installment schedule.\n\nBest regards,\n${agentName}\nKodachadri Chits Pvt Ltd`
  );

  // In-Call Controls Dialog
  const [inCallControlsOpen, setInCallControlsOpen] = useState(false);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState("");

  // Live Call Timer & Total Spent Timer
  useEffect(() => {
    if (!isCalling || isOnBreak) return undefined;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
      setTotalSpentSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCalling, isOnBreak]);

  // TRAINING CLONE: a new (simulated) call restarts the call timer.
  useEffect(() => {
    if (callStartedAt) {
      setSeconds(0);
    }
  }, [callStartedAt]);

  // Break Timer
  useEffect(() => {
    if (!isOnBreak) return undefined;
    const interval = setInterval(() => {
      setBreakSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOnBreak]);

  const formatTimer = (totalSec) => {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `00.${mins}.${secs}`;
  };

  const formatHourTimer = (totalSec) => {
    const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${hrs}.${mins}.${secs}`;
  };

  // Actions Handlers
  const handleToggleBreak = () => {
    if (isOnBreak) {
      setIsOnBreak(false);
      setToastMessage("Resumed calling session from break.");
    } else {
      setBreakModalOpen(true);
    }
  };

  const handleStartBreak = () => {
    setIsOnBreak(true);
    setBreakModalOpen(false);
    setToastMessage(`Break started: ${breakReason}`);
  };

  const handleSaveDisposition = async (proceedToNext = false) => {
    if (onSubmitOutcome) {
      // TRAINING CLONE: the save goes to the backend; keep the dialog open if it fails.
      const saved = await onSubmitOutcome({
        outcome,
        notes,
        productInterest,
        interestLevel: outcome === "CONNECTED_INTERESTED" ? interestLevel : undefined,
        followUpDate: outcome === "FOLLOW_UP" ? followUpDate : undefined,
        duration: formatTimer(seconds),
        leadId: activeLead?.id,
        proceedToNext,
      });
      if (saved === false) {
        return;
      }
    }
    if (onAddLog) {
      onAddLog({
        type: "disposition",
        outcome,
        notes,
        leadName: activeLead?.customerName,
      });
    }
    setDisposeModalOpen(false);
    setToastMessage("Lead disposition saved successfully!");
  };

  const handleSendComment = () => {
    if (!commentText.trim()) return;
    if (onAddLog) {
      onAddLog({ type: "comment", text: commentText, author: agentName });
    }
    setCommentText("");
    setCommentModalOpen(false);
    setToastMessage("Comment added to activity logs!");
  };

  const handleUploadAttachment = () => {
    if (onAddLog && selectedFile) {
      onAddLog({ type: "attachment", fileName: selectedFile.name, size: selectedFile.size, file: selectedFile });
    }
    setSelectedFile(null);
    setAttachmentModalOpen(false);
    setToastMessage("Attachment uploaded to lead activity logs!");
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = (activeLead?.contactNumber || "").replace(/[^0-9]/g, "");
    // TRAINING CLONE: WhatsApp is simulated. Nothing is opened or sent; the message is only logged.
    if (onAddLog) {
      onAddLog({ type: "whatsapp", text: whatsappText, phone: cleanPhone });
    }
    setWhatsappModalOpen(false);
    setToastMessage("WhatsApp message saved to the activity log (simulated, not sent).");
  };

  const handleSendSMS = () => {
    if (onAddLog) {
      onAddLog({ type: "sms", text: smsText, phone: activeLead?.contactNumber });
    }
    setSmsModalOpen(false);
    setToastMessage("SMS saved to the activity log (simulated, not sent).");
  };

  const handleSendEmail = () => {
    if (onAddLog) {
      onAddLog({
        type: "email",
        subject: emailSubject,
        body: emailBody,
        recipient: activeLead?.emailId || "e@e.com",
      });
    }
    setEmailModalOpen(false);
    setToastMessage("Email saved to the activity log (simulated, not sent).");
  };

  const handleActionClickInternal = (key) => {
    if (onActionClick) onActionClick(key);

    switch (key) {
      case "profile": {
        const el = document.getElementById("member-details-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
        setToastMessage("Focused Member Details");
        break;
      }
      case "comments":
        setCommentModalOpen(true);
        break;
      case "attachment":
        setAttachmentModalOpen(true);
        break;
      case "callRecording": {
        const el = document.getElementById("voice-recording-player");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
        setToastMessage("Showing Call Recordings");
        break;
      }
      case "whatsapp":
        setWhatsappModalOpen(true);
        break;
      case "sms":
        setSmsModalOpen(true);
        break;
      case "email":
        setEmailModalOpen(true);
        break;
      default:
        break;
    }
  };

  const actionItems = [
    { key: "profile", label: "View Profiles", icon: OpenInFullIcon },
    { key: "comments", label: "Comments", icon: ChatBubbleOutlineIcon },
    { key: "attachment", label: "Attachment", icon: AttachFileIcon },
    { key: "callRecording", label: "Call recording", icon: PlayCircleOutlineIcon },
    { key: "whatsapp", label: "Whats app", icon: WhatsAppIcon },
    { key: "sms", label: "SMS", icon: SmsOutlinedIcon },
    { key: "email", label: "Email", icon: MailOutlineIcon },
  ];

  return (
    <Box
      sx={{
        width: "100%",
        borderRadius: "8px",
        border: "1.5px solid #FF4A00",
        bgcolor: "#FFFFFF",
        p: { xs: 2, md: 2.5 },
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 2px 8px rgba(255, 74, 0, 0.05)",
      }}
    >
      <Stack spacing={2.5}>
        {/* On Break Warning Banner */}
        {isOnBreak && (
          <Alert
            severity="warning"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => setIsOnBreak(false)}
                sx={{ fontWeight: 700, textTransform: "none" }}
              >
                Resume Calling
              </Button>
            }
            sx={{ bgcolor: "#FFFBEB", color: "#B45309" }}
          >
            Currently on break ({breakReason}) — Break duration: {formatHourTimer(breakSec)}
          </Alert>
        )}

        {/* Top Control Bar: Break, Total time spent, Dispose lead, Caller Card */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          spacing={2}
          alignItems={{ xs: "flex-start", lg: "center" }}
          justifyContent="space-between"
        >
          {/* Left Side Controls */}
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
          >
            {/* Break Pill Button */}
            <Button
              variant="outlined"
              size="small"
              startIcon={<PauseIcon sx={{ fontSize: 16 }} />}
              onClick={handleToggleBreak}
              sx={{
                bgcolor: isOnBreak ? "#FF3830" : "#FFFFFF",
                color: isOnBreak ? "#FFFFFF" : "#FF3830",
                borderColor: "#FF3830",
                textTransform: "none",
                fontWeight: 600,
                fontSize: "13px",
                height: 36,
                px: 2,
                borderRadius: "20px",
                "&:hover": {
                  bgcolor: isOnBreak ? "#E02E26" : "#FFF5F5",
                  borderColor: "#FF3830",
                },
              }}
            >
              {isOnBreak ? "On Break" : "Break"}
            </Button>

            {/* Minus Icon Pill */}
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: "20px",
                border: "1px solid #D1D5DB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#222B45",
                bgcolor: "#FFFFFF",
              }}
            >
              <RemoveIcon sx={{ fontSize: 18 }} />
            </Box>

            {/* Total time spent today */}
            <Typography
              variant="body2"
              sx={{
                color: "#222B45",
                fontSize: "13.5px",
                fontWeight: 500,
              }}
            >
              Total time spent today
            </Typography>

            {/* Total Time Pill */}
            <Box
              sx={{
                border: "1px solid #D1D5DB",
                borderRadius: "100px",
                px: 2,
                py: 0.6,
                bgcolor: "#FFFFFF",
              }}
            >
              <Typography
                sx={{
                  color: "#222B45",
                  fontWeight: 600,
                  fontSize: "13px",
                  lineHeight: 1,
                }}
              >
                {formatHourTimer(totalSpentSec)}
              </Typography>
            </Box>

            {/* Dispose Lead Button */}
            <Button
              variant="outlined"
              size="small"
              data-tour="execution-dispose-button"
              onClick={() => setDisposeModalOpen(true)}
              sx={{
                color: "#222B45",
                borderColor: "#D1D5DB",
                bgcolor: "#FFFFFF",
                fontWeight: 500,
                fontSize: "13px",
                textTransform: "none",
                height: 36,
                px: 2,
                borderRadius: "100px",
                "&:hover": {
                  bgcolor: "#F9FAFB",
                  borderColor: "#9CA3AF",
                },
              }}
            >
              Dispose lead
            </Button>
          </Stack>

          {/* Right Side: Active Caller Floating Card */}
          <Paper
            elevation={0}
            data-tour="execution-active-call"
            sx={{
              border: "1px solid #FF4A00",
              borderRadius: "12px",
              bgcolor: "#FFFFFF",
              px: 2.5,
              py: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 3,
              minWidth: { xs: "100%", sm: 280, md: 310 },
              boxShadow: "0 4px 14px rgba(255, 74, 0, 0.12)",
            }}
          >
            <Box
              onClick={() => setInCallControlsOpen(true)}
              sx={{ cursor: "pointer" }}
            >
              <Typography
                sx={{
                  fontSize: "12px",
                  color: "#6B7280",
                  fontWeight: 500,
                  lineHeight: 1.2,
                }}
              >
                {activeLead?.customerName || "No lead selected"}
              </Typography>
              <Typography
                sx={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#111827",
                  letterSpacing: "0.2px",
                }}
              >
                {activeLead?.contactNumber || "-"}
              </Typography>
            </Box>

            {/* Orange Call Status / Timer Button with In-Call Controls */}
            <Button
              variant="contained"
              size="small"
              startIcon={<PhoneIcon sx={{ fontSize: 16 }} />}
              onClick={() => setInCallControlsOpen(true)}
              sx={{
                bgcolor: "#FF4A00",
                color: "#FFFFFF",
                fontWeight: 700,
                fontSize: "13px",
                textTransform: "none",
                height: 34,
                px: 1.75,
                borderRadius: "8px",
                boxShadow: "none",
                "&:hover": { bgcolor: "#E04200" },
              }}
            >
              {formatTimer(seconds)}
            </Button>
          </Paper>
        </Stack>

        {/* Divider Line */}
        <Divider sx={{ borderColor: "#E5E7EB" }} />

        {/* Bottom Row: Action Areas */}
        <Stack
          direction="row"
          spacing={{ xs: 1.5, sm: 2, md: 2.5 }}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
        >
          <Typography
            data-tour="execution-action-areas"
            sx={{
              fontSize: "14px",
              fontWeight: 700,
              color: "#FF4A00",
              mr: 1,
            }}
          >
            Action areas
          </Typography>

          {actionItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <Paper
                key={item.key}
                elevation={0}
                onClick={() => handleActionClickInternal(item.key)}
                sx={{
                  width: { xs: 72, sm: 80 },
                  height: 64,
                  borderRadius: "8px",
                  border: "1px solid #E5E7EB",
                  bgcolor: "#FFFFFF",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                  cursor: "pointer",
                  transition: "all 0.2s ease-in-out",
                  "&:hover": {
                    borderColor: "#FF4A00",
                    boxShadow: "0 2px 8px rgba(255, 74, 0, 0.15)",
                    transform: "translateY(-1px)",
                    "& .action-icon": { color: "#FF4A00" },
                    "& .action-label": { color: "#FF4A00" },
                  },
                }}
              >
                <IconComponent
                  className="action-icon"
                  sx={{
                    fontSize: 20,
                    color: item.key === "whatsapp" ? "#25D366" : "#072E77",
                    transition: "color 0.2s",
                  }}
                />
                <Typography
                  className="action-label"
                  sx={{
                    fontSize: "11px",
                    fontWeight: 500,
                    color: "#111827",
                    textAlign: "center",
                    lineHeight: 1.1,
                    transition: "color 0.2s",
                  }}
                >
                  {item.label}
                </Typography>
              </Paper>
            );
          })}
        </Stack>
      </Stack>

      {/* 1. Take a Break Modal Dialog */}
      <Dialog
        open={breakModalOpen}
        onClose={() => setBreakModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px" }}>
          Take a Break
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Select your break reason. Incoming campaign queue calls will be paused during your break.
            </Typography>
            <FormControl fullWidth size="small">
              <InputLabel id="break-reason-label">Break Reason</InputLabel>
              <Select
                labelId="break-reason-label"
                value={breakReason}
                label="Break Reason"
                onChange={(e) => setBreakReason(e.target.value)}
              >
                {BREAK_REASONS.map((reason) => (
                  <MenuItem key={reason} value={reason}>
                    {reason}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setBreakModalOpen(false)}
            sx={{ textTransform: "none", color: "#6B7280" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleStartBreak}
            sx={{
              bgcolor: "#FF3830",
              color: "#FFFFFF",
              textTransform: "none",
              fontWeight: 600,
              "&:hover": { bgcolor: "#E02E26" },
            }}
          >
            Start Break
          </Button>
        </DialogActions>
      </Dialog>

      {/* 2. In-Call Controls Dialog */}
      <Dialog
        open={inCallControlsOpen}
        onClose={() => setInCallControlsOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px", pb: 1 }}>
          Live Call Controls - {activeLead?.customerName || "No lead selected"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} alignItems="center" sx={{ py: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: "#111827" }}>
              {formatTimer(seconds)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {activeLead?.contactNumber || "-"} • {activeLead?.product || "Facebook (3x30)"}
            </Typography>

            {/* In-Call Actions */}
            <Stack direction="row" spacing={2} justifyContent="center">
              <IconButton
                onClick={() => setIsMuted(!isMuted)}
                sx={{
                  bgcolor: isMuted ? "#FEE2E2" : "#F3F4F6",
                  color: isMuted ? "#DC2626" : "#374151",
                  p: 1.5,
                }}
              >
                {isMuted ? <MicOffIcon /> : <MicIcon />}
              </IconButton>

              <IconButton
                onClick={() => setIsOnHold(!isOnHold)}
                sx={{
                  bgcolor: isOnHold ? "#FEF3C7" : "#F3F4F6",
                  color: isOnHold ? "#D97706" : "#374151",
                  p: 1.5,
                }}
              >
                {isOnHold ? <PlayArrowIcon /> : <PauseCircleOutlineIcon />}
              </IconButton>

              <IconButton
                onClick={() => setShowKeypad(!showKeypad)}
                sx={{
                  bgcolor: showKeypad ? "#E0E7FF" : "#F3F4F6",
                  color: showKeypad ? "#4F46E5" : "#374151",
                  p: 1.5,
                }}
              >
                <DialpadIcon />
              </IconButton>

              <IconButton
                onClick={() => {
                  setInCallControlsOpen(false);
                  if (onEndCall) onEndCall();
                  setDisposeModalOpen(true);
                }}
                sx={{
                  bgcolor: "#DC2626",
                  color: "#FFFFFF",
                  p: 1.5,
                  "&:hover": { bgcolor: "#B91C1C" },
                }}
              >
                <CallEndIcon />
              </IconButton>
            </Stack>

            {/* Interactive Keypad */}
            {showKeypad && (
              <Box sx={{ width: "100%", maxWidth: 240, pt: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  value={keypadInput}
                  placeholder="DTMF Digits..."
                  InputProps={{ readOnly: true }}
                  sx={{ mb: 1 }}
                />
                <Grid container spacing={1}>
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map(
                    (digit) => (
                      <Grid item xs={4} key={digit}>
                        <Button
                          fullWidth
                          variant="outlined"
                          size="small"
                          onClick={() => setKeypadInput((prev) => prev + digit)}
                          sx={{ fontSize: 16, fontWeight: 700, minWidth: 0, py: 1 }}
                        >
                          {digit}
                        </Button>
                      </Grid>
                    )
                  )}
                </Grid>
              </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setInCallControlsOpen(false)}
            sx={{ textTransform: "none", color: "#6B7280" }}
          >
            Close
          </Button>
          <Button
            variant="contained"
            color="error"
            startIcon={<CallEndIcon />}
            onClick={() => {
              setInCallControlsOpen(false);
              if (onEndCall) onEndCall();
              setDisposeModalOpen(true);
            }}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            End Call & Dispose
          </Button>
        </DialogActions>
      </Dialog>

      {/* 3. Dispose Lead Modal Dialog */}
      <Dialog
        open={disposeModalOpen}
        onClose={() => setDisposeModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle component="div" sx={{ fontWeight: 700, fontSize: "16px" }}>
          Dispose Lead — {activeLead?.customerName || "No lead selected"} ({activeLead?.contactNumber || "-"})
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="modal-outcome-label">Call Outcome</InputLabel>
              <Select
                labelId="modal-outcome-label"
                value={outcome}
                label="Call Outcome"
                onChange={(e) => setOutcome(e.target.value)}
              >
                {CALL_OUTCOMES.map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* TRAINING CLONE: the trainee picks the sub-status for an interested customer (ASSUMPTION A-100). */}
            {outcome === "CONNECTED_INTERESTED" && (
              <FormControl fullWidth size="small">
                <InputLabel id="modal-interest-label">Interest level</InputLabel>
                <Select
                  labelId="modal-interest-label"
                  value={interestLevel}
                  label="Interest level"
                  onChange={(e) => setInterestLevel(e.target.value)}
                >
                  <MenuItem value="HOT">Hot</MenuItem>
                  <MenuItem value="WARM">Warm</MenuItem>
                </Select>
              </FormControl>
            )}

            {outcome === "FOLLOW_UP" && (
              <TextField
                fullWidth
                size="small"
                label="Next Follow-up Date & Time"
                type="datetime-local"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            )}

            <FormControl fullWidth size="small">
              <InputLabel id="modal-product-label">Product / Scheme Interest</InputLabel>
              <Select
                labelId="modal-product-label"
                value={productInterest}
                label="Product / Scheme Interest"
                onChange={(e) => setProductInterest(e.target.value)}
              >
                <MenuItem value="3x30">3x30 (₹10L Chit Plan)</MenuItem>
                <MenuItem value="4x40">4x40 (₹25L Chit Plan)</MenuItem>
                <MenuItem value="5x50">5x50 (₹50L Chit Plan)</MenuItem>
                <MenuItem value="General">General Inquiry</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              multiline
              rows={3}
              label="Disposition Remarks"
              placeholder="Add call discussion notes, customer objections, next steps..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setDisposeModalOpen(false)}
            sx={{ textTransform: "none", color: "#6B7280" }}
          >
            Cancel
          </Button>
          <Button
            variant="outlined"
            onClick={() => handleSaveDisposition(false)}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Save Only
          </Button>
          <Button
            variant="contained"
            onClick={() => handleSaveDisposition(true)}
            sx={{
              bgcolor: "#FF4A00",
              color: "#FFFFFF",
              textTransform: "none",
              fontWeight: 600,
              "&:hover": { bgcolor: "#E04200" },
            }}
          >
            Save & Next Lead
          </Button>
        </DialogActions>
      </Dialog>

      {/* 4. Quick Comments Dialog */}
      <Dialog
        open={commentModalOpen}
        onClose={() => setCommentModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px" }}>Add Comment</DialogTitle>
        <DialogContent dividers>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Internal Comment"
            placeholder="Type comment for this lead..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setCommentModalOpen(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSendComment}
            disabled={!commentText.trim()}
            sx={{ bgcolor: "#FF4A00", "&:hover": { bgcolor: "#E04200" }, textTransform: "none" }}
          >
            Post Comment
          </Button>
        </DialogActions>
      </Dialog>

      {/* 5. Quick Attachment Dialog */}
      <Dialog
        open={attachmentModalOpen}
        onClose={() => setAttachmentModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px" }}>Upload Attachment</DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              border: "2px dashed #D1D5DB",
              borderRadius: 2,
              p: 3,
              textAlign: "center",
              bgcolor: "#F9FAFB",
              cursor: "pointer",
              mt: 1,
            }}
            component="label"
          >
            <input
              type="file"
              hidden
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
            <AttachFileIcon sx={{ fontSize: 36, color: "#9CA3AF", mb: 1 }} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {selectedFile ? selectedFile.name : "Click or drag file to upload"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Supported: PDF, JPG, PNG up to 25MB
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setAttachmentModalOpen(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleUploadAttachment}
            disabled={!selectedFile}
            sx={{ bgcolor: "#FF4A00", "&:hover": { bgcolor: "#E04200" }, textTransform: "none" }}
          >
            Upload
          </Button>
        </DialogActions>
      </Dialog>

      {/* 6. Quick WhatsApp Dialog */}
      <Dialog
        open={whatsappModalOpen}
        onClose={() => setWhatsappModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px" }}>
          Send WhatsApp Message — {activeLead?.customerName || "Customer"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Recipient: {activeLead?.contactNumber || "-"}
            </Typography>
            <Alert severity="info">{SIMULATED_NOTE}</Alert>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="WhatsApp Message Body"
              value={whatsappText}
              onChange={(e) => setWhatsappText(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setWhatsappModalOpen(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={<WhatsAppIcon />}
            onClick={handleSendWhatsApp}
            sx={{ bgcolor: "#25D366", color: "#FFF", "&:hover": { bgcolor: "#1EBE5D" }, textTransform: "none" }}
          >
            Open in WhatsApp
          </Button>
        </DialogActions>
      </Dialog>

      {/* 7. Quick SMS Dialog */}
      <Dialog open={smsModalOpen} onClose={() => setSmsModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px" }}>
          Send SMS — {activeLead?.customerName || "Customer"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              To: {activeLead?.contactNumber || "-"}
            </Typography>
            <Alert severity="info">{SIMULATED_NOTE}</Alert>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="SMS Body"
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setSmsModalOpen(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            onClick={handleSendSMS}
            sx={{ bgcolor: "#072E77", color: "#FFF", "&:hover": { bgcolor: "#052055" }, textTransform: "none" }}
          >
            Send SMS
          </Button>
        </DialogActions>
      </Dialog>

      {/* 8. Quick Email Dialog */}
      <Dialog open={emailModalOpen} onClose={() => setEmailModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, fontSize: "16px" }}>Send Email</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info">{SIMULATED_NOTE}</Alert>
            <TextField
              fullWidth
              size="small"
              label="To"
              value={activeLead?.emailId || "e@e.com"}
              InputProps={{ readOnly: true }}
            />
            <TextField
              fullWidth
              size="small"
              label="Subject"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
            />
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Email Body"
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setEmailModalOpen(false)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            onClick={handleSendEmail}
            sx={{ bgcolor: "#FF4A00", "&:hover": { bgcolor: "#E04200" }, textTransform: "none" }}
          >
            Send Email
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar Feedback Toast */}
      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={3500}
        onClose={() => setToastMessage("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity="success" onClose={() => setToastMessage("")} sx={{ width: "100%" }}>
          {toastMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

CallAreaSection.propTypes = {
  activeLead: PropTypes.object,
  isCalling: PropTypes.bool,
  onEndCall: PropTypes.func,
  onSubmitOutcome: PropTypes.func,
  agentName: PropTypes.string,
  callStartedAt: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onActionClick: PropTypes.func,
  onAddLog: PropTypes.func,
};

export default CallAreaSection;
