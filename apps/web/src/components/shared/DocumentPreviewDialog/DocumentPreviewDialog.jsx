import ArticleIcon from "@mui/icons-material/Article";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Stack, Typography } from "@mui/material";

const openInNewTabButtonSx = {
  textTransform: "none",
  fontWeight: 600,
  color: "#072e77",
  borderColor: "#072e77",
  borderRadius: "4px",
  "&:hover": {
    borderColor: "#072e77",
    bgcolor: "rgba(7, 46, 119, 0.04)",
  },
};

const openInNewTab = (url) => window.open(url, "_blank", "noopener,noreferrer");

/**
 * In-app preview for an uploaded document.
 * `doc` is `{ title, url, isImage, isPdf }`; pass `null` to close.
 */
export const DocumentPreviewDialog = ({ doc, onClose }) => (
  <Dialog
    open={Boolean(doc)}
    onClose={onClose}
    maxWidth="sm"
    fullWidth
    PaperProps={{ sx: { borderRadius: "12px", overflow: "hidden" } }}
  >
    <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
      <Stack direction="row" spacing={1} alignItems="center">
        <ArticleIcon color="primary" />
        <Typography variant="subtitle1" fontWeight={600}>
          {doc?.title || "Document Preview"}
        </Typography>
      </Stack>
      <Stack direction="row" spacing={1} alignItems="center">
        {doc?.url ? (
          <IconButton
            size="small"
            onClick={() => openInNewTab(doc.url)}
            aria-label="Open in new tab"
            title="Open in new tab"
          >
            <OpenInNewIcon fontSize="small" />
          </IconButton>
        ) : null}
        <IconButton size="small" onClick={onClose} aria-label="Close preview">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>
    </DialogTitle>
    <DialogContent
      dividers
      sx={{
        p: doc?.url && !doc?.isImage ? 0 : 2,
        minHeight: 260,
        bgcolor: "grey.50",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {doc?.url ? (
        doc.isImage ? (
          <Box
            component="img"
            src={doc.url}
            alt={doc.title}
            sx={{ maxWidth: "100%", maxHeight: "65vh", objectFit: "contain", borderRadius: "6px" }}
          />
        ) : doc.isPdf ? (
          <Box
            component="iframe"
            src={doc.url}
            title={doc.title}
            sx={{ width: "100%", height: "65vh", minHeight: 400, border: "none", display: "block" }}
          />
        ) : (
          <Stack spacing={2} alignItems="center" sx={{ p: 2 }}>
            <ArticleIcon sx={{ fontSize: 48, color: "text.secondary" }} />
            <Typography variant="body2" color="text.secondary">
              Preview not available for this file type.
            </Typography>
            <Button variant="outlined" onClick={() => openInNewTab(doc.url)} sx={openInNewTabButtonSx}>
              Download / Open File
            </Button>
          </Stack>
        )
      ) : null}
    </DialogContent>
  </Dialog>
);

export default DocumentPreviewDialog;
