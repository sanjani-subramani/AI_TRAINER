import { useEffect, useState } from "react";
import Cancel from "@mui/icons-material/Cancel";
import Save from "@mui/icons-material/Save";
import { Alert, Box, Button, Divider, Grid, Stack, TextField, Typography } from "@mui/material";
import { Modal } from "../../../components/ui/Modal";
import { ConfirmationModal } from "../../../components/shared/ConfirmationModal";
import { branchService } from "../../../services/branch/branchService";

const EMPTY_DRO = {
  droCity: "",
  droBranchName: "",
  droAddress: "",
};

const navyOutlinedButtonSx = {
  textTransform: "none",
  fontWeight: 600,
  color: "#072e77",
  borderColor: "#072e77",
  borderRadius: "4px",
  "&:hover": {
    borderColor: "#072e77",
    bgcolor: "rgba(7, 46, 119, 0.04)",
  },
  "&.Mui-disabled": {
    borderColor: "rgba(0, 0, 0, 0.12)",
    color: "rgba(0, 0, 0, 0.26)",
  },
};

const brandContainedButtonSx = {
  textTransform: "none",
  fontWeight: 600,
  bgcolor: "brand.main",
  color: "#ffffff",
  borderRadius: "4px",
  "&:hover": {
    bgcolor: "brand.main",
    opacity: 0.9,
  },
  "&.Mui-disabled": {
    bgcolor: "rgba(0, 0, 0, 0.12)",
    color: "rgba(0, 0, 0, 0.26)",
  },
};

const BranchDroModal = ({ open, branchInfo, onClose, onSaved }) => {
  const [form, setForm] = useState(EMPTY_DRO);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm({
      droCity: branchInfo?.droCity || "",
      droBranchName: branchInfo?.droBranchName || "",
      droAddress: branchInfo?.droAddress || "",
    });
    setErrorMessage("");
  }, [open, branchInfo]);

  const handleFieldChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrorMessage("");
  };

  const handleSave = async () => {
    if (!form.droCity.trim() || !form.droBranchName.trim() || !form.droAddress.trim()) {
      setErrorMessage("All fields are mandatory.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    try {
      await branchService.saveBranch({
        ...branchInfo,
        ...form,
      });
      onSaved?.("DRO information updated successfully");
      onClose?.();
    } catch (error) {
      setErrorMessage(error?.message || "Failed to update DRO information.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <Box sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              DRO information
            </Typography>
            <Divider />
            {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="City"
                  value={form.droCity}
                  onChange={handleFieldChange("droCity")}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="DRO branch name"
                  value={form.droBranchName}
                  onChange={handleFieldChange("droBranchName")}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Address"
                  value={form.droAddress}
                  onChange={handleFieldChange("droAddress")}
                />
              </Grid>
            </Grid>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="error">
                All fields are mandatory
              </Typography>
              <Stack direction="row" spacing={2}>
                <Button
                  variant="outlined"
                  endIcon={<Cancel />}
                  onClick={() => setIsCancelConfirmOpen(true)}
                  disabled={isSaving}
                  sx={navyOutlinedButtonSx}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  endIcon={<Save />}
                  onClick={handleSave}
                  disabled={isSaving}
                  sx={brandContainedButtonSx}
                >
                  {isSaving ? "Saving..." : "Save"}
                </Button>
              </Stack>
            </Stack>
          </Stack>
        </Box>
      </Modal>
      <ConfirmationModal
        open={isCancelConfirmOpen}
        title="Are you sure you want to leave this page?"
        message=""
        confirmLabel="No"
        cancelLabel="Yes"
        onClose={() => {
          setIsCancelConfirmOpen(false);
          onClose?.();
        }}
        onConfirm={() => setIsCancelConfirmOpen(false)}
      />
    </>
  );
};

export default BranchDroModal;
