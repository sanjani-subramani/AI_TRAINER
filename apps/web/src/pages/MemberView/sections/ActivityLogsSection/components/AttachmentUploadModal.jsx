import AttachFileIcon from "@mui/icons-material/AttachFile";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemSecondaryAction,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useRef, useState } from "react";

const MAX_FILE_SIZE_MB = 25;

export const AttachmentUploadModal = ({ open, onClose, onUpload }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setError("");

    const oversizedFiles = files.filter(
      (file) => file.size > MAX_FILE_SIZE_MB * 1024 * 1024
    );

    if (oversizedFiles.length > 0) {
      setError(`Files cannot exceed ${MAX_FILE_SIZE_MB}MB`);
      return;
    }

    setSelectedFiles((prev) => [...prev, ...files]);
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadClick = () => {
    if (selectedFiles.length === 0) return;
    if (onUpload) {
      onUpload(selectedFiles);
    }
    setSelectedFiles([]);
    setError("");
    onClose();
  };

  const handleModalClose = () => {
    setSelectedFiles([]);
    setError("");
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleModalClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: { borderRadius: 2, p: 1 },
      }}
    >
      <DialogTitle
        component="div"
        sx={{
          m: 0,
          p: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h6" component="div" sx={{ fontSize: 16, fontWeight: 700 }}>
          Add Attachment
        </Typography>
        <IconButton onClick={handleModalClose} size="small" aria-label="close attachment modal">
          <CloseIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 2.5 }}>
        <Box
          onClick={() => fileInputRef.current?.click()}
          sx={{
            border: "2px dashed #D1D5DB",
            borderRadius: 2,
            p: 4,
            textAlign: "center",
            cursor: "pointer",
            bgcolor: "#F9FAFB",
            "&:hover": { bgcolor: "#F3F4F6", borderColor: "#9CA3AF" },
          }}
        >
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: "none" }}
            aria-label="file input"
          />
          <CloudUploadOutlinedIcon sx={{ fontSize: 40, color: "#6B7280", mb: 1 }} />
          <Typography variant="body2" sx={{ fontWeight: 600, color: "#374151" }}>
            Click or drag & drop files to upload
          </Typography>
          <Typography variant="caption" sx={{ color: "#9CA3AF" }}>
            Supported formats: PDF, PNG, JPG, JPEG, MP3, WAV (Max {MAX_FILE_SIZE_MB}MB)
          </Typography>
        </Box>

        {error && (
          <Typography variant="caption" sx={{ color: "#D9381E", mt: 1, display: "block" }}>
            {error}
          </Typography>
        )}

        {selectedFiles.length > 0 && (
          <List sx={{ mt: 2, maxHeight: 180, overflowY: "auto" }}>
            {selectedFiles.map((file, index) => (
              <ListItem
                key={`${file.name}-${index}`}
                sx={{
                  bgcolor: "#FFFFFF",
                  border: "1px solid #E5E7EB",
                  borderRadius: 1.5,
                  mb: 1,
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <InsertDriveFileOutlinedIcon sx={{ color: "#6B7280" }} />
                </ListItemIcon>
                <ListItemText
                  primary={file.name}
                  secondary={`${(file.size / (1024 * 1024)).toFixed(2)} MB`}
                  primaryTypographyProps={{ fontSize: 13, fontWeight: 500 }}
                  secondaryTypographyProps={{ fontSize: 11 }}
                />
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={() => handleRemoveFile(index)}
                    aria-label={`remove file ${file.name}`}
                  >
                    <DeleteOutlineIcon sx={{ fontSize: 18, color: "#EF4444" }} />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={handleModalClose} variant="outlined" sx={{ color: "#4B5563", borderColor: "#D1D5DB" }}>
          Cancel
        </Button>
        <Button
          onClick={handleUploadClick}
          variant="contained"
          disabled={selectedFiles.length === 0}
          sx={{
            bgcolor: "#FF4A00",
            "&:hover": { bgcolor: "#E04200" },
          }}
        >
          Upload ({selectedFiles.length})
        </Button>
      </DialogActions>
    </Dialog>
  );
};

AttachmentUploadModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onUpload: PropTypes.func,
};

export default AttachmentUploadModal;
