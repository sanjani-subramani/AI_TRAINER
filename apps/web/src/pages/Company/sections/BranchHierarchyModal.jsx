import { useEffect, useMemo, useState } from "react";
import Cancel from "@mui/icons-material/Cancel";
import Close from "@mui/icons-material/Close";
import Save from "@mui/icons-material/Save";
import {
  Alert,
  Box,
  Button,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Modal } from "../../../components/ui/Modal";
import { branchService } from "../../../services/branch/branchService";
import hierarchyData from "./branchHierarchy.json";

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

const getSubzones = () => {
  const karnataka = hierarchyData?.India?.Karnataka || {};
  return Object.values(karnataka).flat();
};

const resolveHierarchy = (subZone) => {
  const india = hierarchyData?.India || {};
  for (const [state, zones] of Object.entries(india)) {
    for (const [zone, subzones] of Object.entries(zones || {})) {
      if ((subzones || []).includes(subZone)) {
        return { nation: "India", state, zone, subZone };
      }
    }
  }

  return { nation: "India", state: "", zone: "", subZone };
};

const BranchHierarchyModal = ({ open, branchInfo, onClose, onSaved }) => {
  const subzones = useMemo(() => getSubzones(), []);
  const [selectedSubzone, setSelectedSubzone] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setSelectedSubzone(branchInfo?.subZone || "");
    setErrorMessage("");
  }, [open, branchInfo]);

  const handleSave = async () => {
    if (!selectedSubzone) {
      setErrorMessage("Subzone is required.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    try {
      const hierarchy = resolveHierarchy(selectedSubzone);
      await branchService.saveBranch({
        ...branchInfo,
        ...hierarchy,
        branchHierarchySubZone: selectedSubzone,
      });
      onSaved?.("Subzone saved successfully");
      onClose?.();
    } catch (error) {
      setErrorMessage(error?.message || "Failed to update hierarchy.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="sm"
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <Box sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Select hierarchy
            </Typography>
            <IconButton aria-label="Close" onClick={onClose}>
              <Close />
            </IconButton>
          </Stack>
          <Divider />
          {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
          <Grid container>
            <Grid item xs={12}>
              <TextField
                select
                fullWidth
                label="Subzone"
                value={selectedSubzone}
                onChange={(event) => setSelectedSubzone(event.target.value)}
              >
                {subzones.map((item) => (
                  <MenuItem key={item} value={item}>
                    {item}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              endIcon={<Cancel />}
              onClick={onClose}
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
      </Box>
    </Modal>
  );
};

export default BranchHierarchyModal;
