import React, { useState, useEffect } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  IconButton,
  MenuItem,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CancelIcon from "@mui/icons-material/Cancel";
import SaveIcon from "@mui/icons-material/Save";
import { employeeService } from "../../../services/employee/employeeService";

const REASONS = [
  "Poor work performance",
  "Requiring too much time off",
  "Violating internal policies",
  "Damaging company property",
  "Stealing",
  "Other",
];

export const ChangeEmployeeStatusModal = ({ open, onClose, employee, onSuccess }) => {
  const [selectedOption, setSelectedOption] = useState("active");
  const [isResigned, setIsResigned] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmResignOpen, setConfirmResignOpen] = useState(false);
  const [pendingResignTarget, setPendingResignTarget] = useState(false);

  useEffect(() => {
    if (open && employee) {
      const currentStatus = (employee.status || "active").toLowerCase();
      if (currentStatus === "resigned") {
        setIsResigned(true);
        setSelectedOption("active");
      } else if (currentStatus === "active") {
        setIsResigned(false);
        setSelectedOption("deactivate");
      } else {
        setIsResigned(false);
        setSelectedOption(currentStatus === "locked" || currentStatus === "deactivate" ? "active" : currentStatus);
      }
      setSelectedReason("");
      setComments("");
      setError("");
      setConfirmResignOpen(false);
    }
  }, [open, employee]);

  const handleClose = () => {
    onClose();
  };

  const handleResignedChange = (e) => {
    setPendingResignTarget(e.target.checked);
    setConfirmResignOpen(true);
  };

  const handleConfirmResignYes = async () => {
    setConfirmResignOpen(false);
    setLoading(true);
    setError("");

    try {
      const payload = {
        employeeId: employee?.id,
        employeeStatus: pendingResignTarget ? "RESIGNED" : "ACTIVE",
        statusChangeReason: "",
        statusChangeComment: "",
        employeeNameId: `${employee?.employeeName || ""} - ${employee?.employeeId || ""}`,
      };

      await employeeService.updateEmployeeStatus(payload);
      onSuccess();
      handleClose();
    } catch (err) {
      setError(err?.message || "Update failed. Please check again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOptionChange = (event) => {
    const value = event.target.value;
    setSelectedOption(value);
    if (value === "active") {
      setSelectedReason("");
    }
  };

  const handleSave = async () => {
    setError("");

    if (!isResigned && selectedOption !== "active" && !selectedReason) {
      setError("Please select a reason");
      return;
    }

    if (!comments.trim()) {
      setError("Comments are required");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        employeeId: employee?.id,
        employeeStatus: isResigned ? "RESIGNED" : (selectedOption || "ACTIVE").toUpperCase(),
        statusChangeReason: selectedReason,
        statusChangeComment: comments,
        employeeNameId: `${employee?.employeeName || ""} - ${employee?.employeeId || ""}`,
      };

      await employeeService.updateEmployeeStatus(payload);
      onSuccess();
      handleClose();
    } catch (err) {
      setError(err?.message || "Update failed. Please check again.");
    } finally {
      setLoading(false);
    }
  };

  const currentStatusLower = (employee?.status || "").toLowerCase();
  const showActiveRadio = currentStatusLower !== "active" && currentStatusLower !== "resigned";

  const isFormValid =
    isResigned ||
    ((selectedOption === "active" || Boolean(selectedReason)) && Boolean(comments.trim()));

  return (
    <>
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            width: "800px",
            maxWidth: "90vw",
            borderRadius: "10px",
            bgcolor: "#ffffff",
            overflow: "hidden",
            boxShadow:
              "0px 11px 15px -7px rgba(0,0,0,0.2), 0px 24px 38px 3px rgba(0,0,0,0.14), 0px 9px 46px 8px rgba(0,0,0,0.12)",
          },
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ px: 3, py: 2.5 }}
        >
          <Typography
            variant="h5"
            data-testid="sure-you-want"
            sx={{
              fontSize: "20px",
              fontWeight: 600,
              color: "#222B45",
            }}
          >
            Are you sure you want to change the employee status ?
          </Typography>
          <IconButton
            data-testid="Close-button"
            aria-label="close"
            onClick={handleClose}
            sx={{
              color: "grey.500",
              "&:hover": { color: "#222B45" },
            }}
          >
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider sx={{ borderColor: "#222B4533" }} />

        <DialogContent sx={{ p: 3, pt: 3 }}>
          <Stack spacing={3}>
            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <FormControl component="fieldset" disabled={isResigned}>
                <RadioGroup
                  data-testid="selectedOption-RadioGroup"
                  row
                  size="small"
                  value={selectedOption}
                  onChange={handleOptionChange}
                  sx={{
                    "& .MuiSvgIcon-root": { fontSize: 22 },
                  }}
                >
                  {showActiveRadio && (
                    <FormControlLabel
                      data-testid="Active"
                      value="active"
                      control={
                        <Radio
                          sx={{
                            "&.Mui-checked": { color: "#FF4A00" },
                            "& .MuiSvgIcon-root + .MuiSvgIcon-root": { color: "#FF4A00" },
                          }}
                        />
                      }
                      label="Active"
                    />
                  )}
                  {currentStatusLower !== "locked" && (
                    <FormControlLabel
                      data-testid="Locked"
                      value="locked"
                      control={
                        <Radio
                          sx={{
                            "&.Mui-checked": { color: "#FF4A00" },
                            "& .MuiSvgIcon-root + .MuiSvgIcon-root": { color: "#FF4A00" },
                          }}
                        />
                      }
                      label="Locked"
                      disabled={isResigned}
                      sx={{ ml: showActiveRadio ? 3 : 0 }}
                    />
                  )}
                  {currentStatusLower !== "deactivate" && (
                    <FormControlLabel
                      data-testid="Deactivate"
                      value="deactivate"
                      control={
                        <Radio
                          sx={{
                            "&.Mui-checked": { color: "#FF4A00" },
                            "& .MuiSvgIcon-root + .MuiSvgIcon-root": { color: "#FF4A00" },
                          }}
                        />
                      }
                      label="Deactivate"
                      disabled={isResigned}
                      sx={{ ml: 3 }}
                    />
                  )}
                </RadioGroup>
              </FormControl>

              <FormGroup>
                <FormControlLabel
                  data-testid="View-Checkbox-flexItem"
                  control={
                    <Checkbox
                      checked={isResigned}
                      onChange={handleResignedChange}
                      disabled={currentStatusLower !== "active" && !isResigned}
                      sx={{
                        "&.Mui-checked": { color: "#FF4A00" },
                      }}
                    />
                  }
                  label="Resigned"
                  sx={{ mr: 0 }}
                />
              </FormGroup>
            </Stack>

            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                gap: 2.5,
                width: "100%",
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <TextField
                  select
                  fullWidth
                  data-testid="Select-reason"
                  label="Select reason "
                  value={selectedReason}
                  disabled={selectedOption === "active" || isResigned}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  error={Boolean(error === "Please select a reason")}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      height: "48px",
                      borderRadius: "4px",
                    },
                  }}
                >
                  {REASONS.map((reason) => (
                    <MenuItem key={reason} value={reason} data-testid={`reason-${reason}`}>
                      {reason}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <TextField
                  fullWidth
                  data-testid="Comments-className"
                  label="Comments"
                  placeholder="Comments"
                  InputLabelProps={{ shrink: true }}
                  disabled={isResigned}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  error={Boolean(!comments.trim() && error === "Comments are required")}
                  helperText={!comments.trim() && error === "Comments are required" ? error : ""}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      height: "48px",
                      borderRadius: "4px",
                    },
                  }}
                />
              </Box>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5, justifyContent: "flex-end", gap: 2 }}>
          <Button
            data-testid="Cancel-button"
            variant="outlined"
            type="button"
            endIcon={<CancelIcon />}
            onClick={handleClose}
            disabled={loading}
            sx={{
              border: "1px solid #072E77 !important",
              color: "#072E77 !important",
              height: "46px",
              borderRadius: "5px",
              padding: "12px 24px",
              fontSize: "14px",
              fontWeight: 600,
              textTransform: "capitalize",
              bgcolor: "#FFFFFF",
              "&:hover": {
                bgcolor: "rgba(7, 46, 119, 0.04)",
                border: "1px solid #072E77 !important",
              },
            }}
          >
            Cancel
          </Button>
          <Button
            data-testid="Save-submit"
            variant="outlined"
            type="submit"
            endIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={loading || !isFormValid}
            sx={{
              border: "1px solid #072E77 !important",
              color: "#072E77 !important",
              height: "46px",
              borderRadius: "5px",
              padding: "12px 24px",
              fontSize: "14px",
              fontWeight: 600,
              textTransform: "capitalize",
              bgcolor: "#FFFFFF",
              "&:hover": {
                bgcolor: "rgba(7, 46, 119, 0.04)",
                border: "1px solid #072E77 !important",
              },
              "&.Mui-disabled": {
                border: "1px solid #A7A7A7 !important",
                color: "#A7A7A7 !important",
                cursor: "not-allowed",
              },
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={confirmResignOpen}
        onClose={() => setConfirmResignOpen(false)}
        aria-labelledby="alert-dialog-title"
        PaperProps={{ sx: { borderRadius: "10px", minWidth: 420, p: 1 } }}
      >
        <DialogTitle
          id="alert-dialog-title"
          sx={{ fontSize: "16px", fontWeight: 600, color: "#222B45", textAlign: "center", pt: 3 }}
        >
          {`Are you sure you want to change the status of this employee (${employee?.employeeName || ""} - ${employee?.employeeId || ""})`}
        </DialogTitle>
        <DialogActions sx={{ justifyContent: "center", pb: 2, pt: 1, gap: 2 }}>
          <Button
            data-testid="ConfirmDialogno"
            onClick={() => setConfirmResignOpen(false)}
            sx={{
              textTransform: "capitalize",
              color: "#072E77",
              fontWeight: 600,
              fontSize: "14px",
              minWidth: "80px",
            }}
          >
            No
          </Button>
          <Button
            data-testid="ConfirmDialogyes"
            color="error"
            onClick={handleConfirmResignYes}
            sx={{
              textTransform: "capitalize",
              color: "#FF3830",
              fontWeight: 600,
              fontSize: "14px",
              minWidth: "80px",
            }}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
