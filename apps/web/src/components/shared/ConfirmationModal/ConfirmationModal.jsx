import { useState, useEffect } from "react";
import { Box, Button, Stack, Typography, Radio } from "@mui/material";
import { Modal } from "../../ui/Modal";

const modalPaperProps = {
  sx: {
    width: "100%",
    maxWidth: 746,
    borderRadius: 3,
    m: 2,
    boxShadow: "0px 8px 24px rgba(16, 24, 40, 0.12)",
  },
};

const handleModalClose = (onClose) => (event, reason) => {
  if (reason === "backdropClick") {
    return;
  }

  onClose?.(event, reason);
};

const activeOptions = [
  { value: "anotherUser", label: "Move to Another User" },
  { value: "unallocated", label: "Move to Un-allocated" },
];

const convertedOptions = [
  { value: "reassignCurrent", label: "Reassign to Current User" },
  { value: "anotherUser", label: "Move to Another User" },
  { value: "unallocated", label: "Move to Un-allocated" },
];

const voidOptions = [
  { value: "reassignCurrent", label: "Reassign to Current User" },
  { value: "anotherUser", label: "Move to Another User" },
  { value: "unallocated", label: "Move to Un-allocated" },
];

const inactiveOptions = [
  { value: "reassignCurrent", label: "Reassign to Current User" },
  { value: "anotherUser", label: "Move to Another User" },
  { value: "unallocated", label: "Move to Un-allocated" },
];

const getOptionsForStatus = (normalizedStatus) => {
  if (normalizedStatus === "converted") {
    return convertedOptions;
  }
  if (normalizedStatus === "inactive") {
    return inactiveOptions;
  }
  if (normalizedStatus === "void" || normalizedStatus === "allocate") {
    return voidOptions;
  }
  return activeOptions;
};

export const ConfirmationModal = ({
  open,
  title,
  message = "Please select the correct option. Once submitted, this action cannot be undone.",
  status,
  options,
  cancelLabel = "Cancel",
  confirmLabel = "Continue",
  onClose,
  onConfirm,
}) => {
  const [selectedOption, setSelectedOption] = useState("");

  const normalizedStatus = (status || "").toLowerCase();
  const isAllocationChange = normalizedStatus === "allocate";

  const hasOptions = options !== undefined || status !== undefined;

  let modalTitle = title;
  if (!modalTitle) {
    if (hasOptions) {
      modalTitle = isAllocationChange
        ? "Are you sure you want to change this allocation?"
        : "Are you sure you want to proceed with this move?";
    } else {
      modalTitle = "Are you sure you want to assign leads?";
    }
  }

  const currentOptions =
    options || (status !== undefined ? getOptionsForStatus(normalizedStatus) : []);

  const optionsResetKey = currentOptions.map((opt) => opt.value).join("|");

  useEffect(() => {
    if (open) {
      setSelectedOption("");
    }
  }, [open, status, optionsResetKey, title]);

  const isConfirmDisabled = hasOptions && !selectedOption;

  return (
    <Modal
      open={open}
      onClose={handleModalClose(onClose)}
      maxWidth={false}
      PaperProps={modalPaperProps}
    >
      <Box sx={{ px: 4, py: 4 }}>
        <Stack spacing={4}>
          <Stack spacing={hasOptions ? 1.5 : 4}>
            <Typography
              component="h2"
              sx={{
                fontSize: 24,
                fontWeight: 600,
                lineHeight: 1.3,
                color: "text.primary",
              }}
            >
              {modalTitle}
            </Typography>
            {message ? (
              <Typography
                component="p"
                variant="body1"
                sx={{
                  lineHeight: 1.5,
                  color: "text.secondary",
                  whiteSpace: "pre-line",
                }}
              >
                {message}
              </Typography>
            ) : null}
          </Stack>

          {hasOptions && (
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                columnGap: { xs: 2, sm: 4 },
                rowGap: 2,
                pt: 1,
                pb: 1,
              }}
            >
              {currentOptions.map((opt) => (
                <Stack
                  key={opt.value}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  onClick={() => setSelectedOption(opt.value)}
                  sx={{ cursor: "pointer", userSelect: "none" }}
                >
                  <Radio
                    checked={selectedOption === opt.value}
                    onChange={() => setSelectedOption(opt.value)}
                    value={opt.value}
                    sx={{
                      color: "#1E3A8A",
                      "&.Mui-checked": { color: "#1E3A8A" },
                      p: 0.5,
                    }}
                  />
                  <Typography sx={{ fontSize: 15, fontWeight: 500, color: "#111827" }}>
                    {opt.label}
                  </Typography>
                </Stack>
              ))}
            </Box>
          )}

          <Stack
            direction="row"
            spacing={2}
            justifyContent="flex-end"
            alignItems="center"
          >
            <Button
              type="button"
              variant="outlined"
              onClick={onClose}
              sx={{
                minWidth: "auto",
                px: 3,
                py: 1.25,
                borderRadius: 1,
                textTransform: "none",
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "20px",
                color: "text.primary",
                borderColor: "divider",
                backgroundColor: "background.paper",
                boxShadow: 1,
                "&:hover": {
                  borderColor: "text.secondary",
                  backgroundColor: "background.paper",
                  boxShadow: 2,
                },
              }}
            >
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant="contained"
              disableElevation
              disabled={isConfirmDisabled}
              onClick={() => (hasOptions ? onConfirm?.(selectedOption) : onConfirm?.())}
              sx={{
                minWidth: "auto",
                px: 3.5,
                py: 1.25,
                borderRadius: 1,
                textTransform: "none",
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "20px",
                color: "common.white",
                background: !isConfirmDisabled
                  ? "linear-gradient(180deg, #FF4A00 0%, #FFB75E 100%)"
                  : "#E0E0E0",
                boxShadow: !isConfirmDisabled ? "0px 1px 2px rgba(16, 24, 40, 0.05)" : "none",
                "&.Mui-disabled": {
                  background: "#E0E0E0",
                  color: "#9E9E9E",
                  boxShadow: "none",
                },
                "&:hover": {
                  background: !isConfirmDisabled
                    ? "linear-gradient(180deg, #FF4A00 0%, #FFB75E 100%)"
                    : "#E0E0E0",
                  boxShadow: !isConfirmDisabled ? "0px 1px 2px rgba(16, 24, 40, 0.08)" : "none",
                },
              }}
            >
              {confirmLabel}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Modal>
  );
};
