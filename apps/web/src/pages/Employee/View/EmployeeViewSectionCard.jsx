import { Box, Divider, IconButton, Paper, Stack, Tooltip, Typography } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";

export const EMPLOYEE_VIEW_CARD_SHADOW = "0px 2px 6px 0px rgba(0, 0, 0, 0.2)";
export const EMPLOYEE_VIEW_DIVIDER_COLOR = "#222B4533";
export const EMPLOYEE_VIEW_VALUE_COLOR = "#222B45";

export const employeeViewCardSx = {
  borderRadius: "8px",
  boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
  bgcolor: "background.paper",
  overflow: "hidden",
};

export const employeeViewProfileCardSx = {
  borderRadius: "8px 8px 0 0",
  bgcolor: "background.paper",
  overflow: "hidden",
  p: 2,
};

export const employeeViewTabBarSx = {
  borderRadius: "0 0 8px 8px",
  boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
  bgcolor: "background.paper",
  px: 2,
  py: 1,
};

export const employeeViewCardTitleSx = {
  fontWeight: 600,
  fontSize: 16,
  lineHeight: "20px",
  textAlign: "left",
};

export const EMPLOYEE_VIEW_LABEL_COLOR = "#546E7A";

export const employeeViewFieldValueSx = {
  fontSize: 14,
  fontWeight: 600,
  color: EMPLOYEE_VIEW_VALUE_COLOR,
  lineHeight: "24px",
  wordBreak: "break-word",
};

export const employeeViewFieldLabelSx = {
  fontSize: 12,
  fontWeight: 400,
  color: EMPLOYEE_VIEW_LABEL_COLOR,
  lineHeight: "18px",
};

export const EmployeeViewDetailItem = ({ label, value, noWrap = false }) => (
  <Stack spacing={0} minWidth={0}>
    <Typography variant="body2" sx={employeeViewFieldLabelSx}>
      {label}
    </Typography>
    <Typography variant="subtitle1" noWrap={noWrap} sx={employeeViewFieldValueSx}>
      {value || "-"}
    </Typography>
  </Stack>
);

export const EMPLOYEE_EDIT_DENIED_TOOLTIP = "You do not have permission to edit employee details";

export const EmployeeViewEditIconButton = ({ onClick, disabled = false, "aria-label": ariaLabel = "Edit" }) => (
  <Tooltip title={disabled ? EMPLOYEE_EDIT_DENIED_TOOLTIP : ""}>
    <span>
      <IconButton
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        sx={{
          border: "1px solid #072e77",
          color: "#072e77",
          height: 26,
          width: 26,
          borderRadius: "5px",
          bgcolor: "background.paper",
          "&:hover": {
            bgcolor: "rgba(7, 46, 119, 0.04)",
            border: "1px solid #072e77",
          },
          "&.Mui-disabled": {
            border: "1px solid #B0B0B0",
            color: "#B0B0B0",
          },
        }}
      >
        <EditIcon sx={{ fontSize: 16 }} />
      </IconButton>
    </span>
  </Tooltip>
);

export const EmployeeViewSectionCard = ({ title, action, children }) => (
  <Paper elevation={0} sx={employeeViewCardSx}>
    <Box sx={{ px: 2, py: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Typography variant="h5" sx={employeeViewCardTitleSx}>
        {title}
      </Typography>
      {action || null}
    </Box>
    <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
    <Box sx={{ px: 2, pl: 4, py: 2 }}>{children}</Box>
  </Paper>
);

export default EmployeeViewSectionCard;
