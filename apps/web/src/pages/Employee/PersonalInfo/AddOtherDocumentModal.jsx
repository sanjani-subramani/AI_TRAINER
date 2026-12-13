import { useState } from "react";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import Cancel from "@mui/icons-material/Cancel";
import Close from "@mui/icons-material/Close";
import Save from "@mui/icons-material/Save";
import {
  Box,
  Button,
  Divider,
  FormHelperText,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Modal } from "../../../components/ui/Modal";

export const DOCUMENT_TYPE_OPTIONS = [
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVINGLICENCE", label: "Driving Licence" },
  { value: "VOTERID", label: "Voter ID" },
  { value: "RATIONCARD", label: "Ration Card" },
  { value: "SALARYSLIP", label: "Salary Slip" },
];

const MAX_FILE_SIZE_MB = 5;

const outlinedButtonSx = {
  textTransform: "none",
  minHeight: 40,
  px: 2,
  color: "#072e77",
  borderColor: "#072e77",
  "&:hover": { borderColor: "#072e77", backgroundColor: "rgba(7, 46, 119, 0.04)" },
};

export const AddOtherDocumentModal = ({ open, usedTypes = [], onClose, onSave }) => {
  const [docType, setDocType] = useState("");
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");

  const resetForm = () => {
    setDocType("");
    setFile(null);
    setFileError("");
  };

  const handleClose = () => {
    resetForm();
    onClose?.();
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    event.target.value = "";
    if (!selectedFile) {
      return;
    }

    const sizeInMb = selectedFile.size / 1024 / 1024;
    if (sizeInMb > MAX_FILE_SIZE_MB) {
      setFileError("File size exceeds 5MB limit");
      return;
    }

    setFile(selectedFile);
    setFileError("");
  };

  const handleSave = () => {
    if (!docType || !file) {
      return;
    }

    onSave?.(docType, file);
    resetForm();
  };

  return (
    <Modal open={open} onClose={handleClose} maxWidth={false} PaperProps={{ sx: { borderRadius: 3, width: 500 } }}>
      <Box sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Add Other Document
          </Typography>
          <IconButton aria-label="Close" onClick={handleClose}>
            <Close />
          </IconButton>
        </Stack>
        <Divider sx={{ my: 2 }} />
        <Stack direction="row" spacing={2} alignItems="flex-start">
          <TextField
            select
            fullWidth
            label="Document type"
            value={docType}
            onChange={(event) => setDocType(event.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
                borderRadius: "4px",
              },
            }}
          >
            {DOCUMENT_TYPE_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value} disabled={usedTypes.includes(option.value)}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          <Box>
            <Button
              variant="outlined"
              component="label"
              endIcon={<AttachFileIcon sx={{ color: fileError ? "error.main" : "inherit" }} />}
              sx={{ minHeight: 53, textTransform: "none", whiteSpace: "nowrap" }}
            >
              {file ? file.name : "Upload"}
              <input hidden type="file" accept="image/*,.pdf,.doc,.docx" onChange={handleFileChange} />
            </Button>
            {fileError ? <FormHelperText error>{fileError}</FormHelperText> : null}
          </Box>
        </Stack>
        <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 3 }}>
          <Button variant="outlined" endIcon={<Cancel />} onClick={handleClose} sx={outlinedButtonSx}>
            Cancel
          </Button>
          <Button
            variant="outlined"
            endIcon={<Save />}
            onClick={handleSave}
            disabled={!docType || !file}
            sx={outlinedButtonSx}
          >
            Save
          </Button>
        </Stack>
      </Box>
    </Modal>
  );
};

export default AddOtherDocumentModal;
