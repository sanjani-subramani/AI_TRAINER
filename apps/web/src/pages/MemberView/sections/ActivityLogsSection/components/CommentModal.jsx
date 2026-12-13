import CloseIcon from "@mui/icons-material/Close";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";

export const CommentModal = ({ open, onClose, onAddComment }) => {
  const [comment, setComment] = useState("");

  const handleSubmit = () => {
    if (!comment.trim()) return;
    if (onAddComment) {
      onAddComment(comment.trim());
    }
    setComment("");
    onClose();
  };

  const handleClose = () => {
    setComment("");
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{ sx: { borderRadius: 2, p: 1 } }}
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
          Add Comment
        </Typography>
        <IconButton onClick={handleClose} size="small" aria-label="close comment modal">
          <CloseIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 2.5 }}>
        <TextField
          autoFocus
          multiline
          rows={4}
          fullWidth
          placeholder="Type your comment or note here..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          variant="outlined"
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: 1.5,
            },
          }}
        />
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={handleClose} variant="outlined" sx={{ color: "#4B5563", borderColor: "#D1D5DB" }}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={!comment.trim()}
          sx={{
            bgcolor: "#FF4A00",
            "&:hover": { bgcolor: "#E04200" },
          }}
        >
          Submit Comment
        </Button>
      </DialogActions>
    </Dialog>
  );
};

CommentModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onAddComment: PropTypes.func,
};

export default CommentModal;
