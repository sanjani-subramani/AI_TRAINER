import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
  Box,
  Collapse,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";

const CHANNEL_ICONS = {
  sms: SmsOutlinedIcon,
  email: EmailOutlinedIcon,
  call: PhoneOutlinedIcon,
  whatsapp: WhatsAppIcon,
  comment: ChatBubbleOutlineIcon,
};

const CHANNEL_COLORS = {
  sms: "#3B82F6",
  email: "#8B5CF6",
  call: "#10B981",
  whatsapp: "#25D366",
  comment: "#F59E0B",
};

export const CommunicationHistoryItem = ({
  channel = "sms",
  timestamp = "04 Dec 2021, 01:18 PM",
  message = "Yes, I will be available this afternoon. Please have them ready by 1PM.",
  employeeName = "Employee Name",
  employeeId = "Employee ID",
}) => {
  const [expanded, setExpanded] = useState(false);
  const IconComponent = CHANNEL_ICONS[channel.toLowerCase()] || ChatBubbleOutlineIcon;
  const iconColor = CHANNEL_COLORS[channel.toLowerCase()] || "#6B7280";

  return (
    <Box sx={{ py: 1, px: 1.5, borderBottom: "1px solid #F3F4F6" }}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <IconComponent sx={{ fontSize: 18, color: iconColor, mt: 0.25 }} />

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ cursor: "pointer" }}
            onClick={() => setExpanded((prev) => !prev)}
          >
            <Typography variant="body2" sx={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>
              {channel.toUpperCase()}:{" "}
              <Box component="span" sx={{ fontWeight: 400, color: "#6B7280" }}>
                {timestamp}
              </Box>
            </Typography>

            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="caption" sx={{ color: "#9CA3AF" }}>
                {employeeName} | {employeeId}
              </Typography>
              <IconButton size="small" sx={{ p: 0.25, transform: expanded ? "rotate(90deg)" : "none", transition: "0.2s" }}>
                <ChevronRightIcon sx={{ fontSize: 16, color: "#9CA3AF" }} />
              </IconButton>
            </Stack>
          </Stack>

          <Typography
            variant="body2"
            sx={{
              fontSize: "12px",
              color: "#4B5563",
              mt: 0.5,
              whiteSpace: expanded ? "normal" : "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {message}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
};

CommunicationHistoryItem.propTypes = {
  channel: PropTypes.string,
  timestamp: PropTypes.string,
  message: PropTypes.string,
  employeeName: PropTypes.string,
  employeeId: PropTypes.string,
};

export default CommunicationHistoryItem;
