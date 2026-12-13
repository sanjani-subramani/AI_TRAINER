import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import { Box, Stack, Typography } from "@mui/material";
import PropTypes from "prop-types";

export const AuditLogItem = ({
  type = "modification", // "converted" | "modification" | "modified"
  timestamp = "04 Dec 2021, 10:18 PM",
  employeeName = "Employee Name",
  employeeId = "Employee ID",
  changes = [],
  title,
}) => {
  if (type === "converted") {
    return (
      <Box sx={{ py: 1, px: 1.5, borderBottom: "1px solid #F3F4F6" }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <CheckCircleOutlineIcon sx={{ fontSize: 18, color: "#10B981" }} />
          <Typography variant="body2" sx={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>
            Lead converted:{" "}
            <Box component="span" sx={{ fontWeight: 400, color: "#6B7280" }}>
              {timestamp}
            </Box>
          </Typography>
          <Typography variant="caption" sx={{ color: "#9CA3AF", ml: "auto !important" }}>
            {employeeName} | {employeeId}
          </Typography>
        </Stack>
      </Box>
    );
  }

  if (type === "modified") {
    return (
      <Box sx={{ py: 1, px: 1.5, borderBottom: "1px solid #F3F4F6" }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <PersonOutlineIcon sx={{ fontSize: 18, color: "#6B7280" }} />
          <Typography variant="body2" sx={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>
            Lead modified:{" "}
            <Box component="span" sx={{ fontWeight: 400, color: "#6B7280" }}>
              {timestamp}
            </Box>
          </Typography>
          <Typography variant="caption" sx={{ color: "#9CA3AF", ml: "auto !important" }}>
            {employeeName} | {employeeId}
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ py: 1, px: 1.5, borderBottom: "1px solid #F3F4F6" }}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <EditOutlinedIcon sx={{ fontSize: 18, color: "#6B7280", mt: 0.25 }} />
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
            <Typography variant="body2" sx={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>
              {title || `Modified: ${timestamp}`}
            </Typography>
            <Typography variant="caption" sx={{ color: "#9CA3AF" }}>
              {employeeName} | {employeeId}
            </Typography>
          </Stack>

          {changes.map((change, idx) => (
            <Typography
              key={idx}
              variant="caption"
              sx={{
                display: "block",
                color: "#4B5563",
                fontSize: "12px",
                lineHeight: 1.6,
              }}
            >
              {typeof change === "string" ? change : `${change.field}: ${change.from} to ${change.to}`}
            </Typography>
          ))}
        </Box>
      </Stack>
    </Box>
  );
};

AuditLogItem.propTypes = {
  type: PropTypes.oneOf(["converted", "modification", "modified"]),
  timestamp: PropTypes.string,
  employeeName: PropTypes.string,
  employeeId: PropTypes.string,
  changes: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        field: PropTypes.string,
        from: PropTypes.string,
        to: PropTypes.string,
      }),
    ])
  ),
  title: PropTypes.string,
};

export default AuditLogItem;
