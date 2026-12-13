import React, { useEffect, useRef, useState } from "react";
import ArticleIcon from "@mui/icons-material/Article";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DescriptionIcon from "@mui/icons-material/Description";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";

async function parseDocx(arrayBuffer) {
  try {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let pos = 0;

    while (pos < bytes.length - 30) {
      if (view.getUint32(pos, true) === 0x04034b50) {
        const compression = view.getUint16(pos + 8, true);
        const compressedSize = view.getUint32(pos + 18, true);
        const uncompressedSize = view.getUint32(pos + 22, true);
        const fileNameLen = view.getUint16(pos + 26, true);
        const extraLen = view.getUint16(pos + 28, true);
        const fileNameBytes = bytes.subarray(pos + 30, pos + 30 + fileNameLen);
        const entryName = new TextDecoder().decode(fileNameBytes);
        const dataStart = pos + 30 + fileNameLen + extraLen;

        if (entryName === "word/document.xml") {
          let xmlText = "";
          if (compression === 0) {
            xmlText = new TextDecoder().decode(bytes.subarray(dataStart, dataStart + uncompressedSize));
          } else if (compression === 8 && typeof DecompressionStream !== "undefined") {
            const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);
            const ds = new DecompressionStream("deflate-raw");
            const stream = new Response(compressedData).body.pipeThrough(ds);
            xmlText = await new Response(stream).text();
          }

          if (xmlText) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(xmlText, "text/xml");
            const body = doc.getElementsByTagName("w:body")[0];
            if (!body) return null;

            const elements = [];
            for (const child of Array.from(body.childNodes)) {
              if (child.nodeName === "w:p") {
                const textNodes = Array.from(child.getElementsByTagName("w:t"));
                const text = textNodes.map((t) => t.textContent || "").join("");
                if (text.trim()) {
                  const isBold = Boolean(child.querySelector("w\\:b, b"));
                  elements.push({ type: "paragraph", text, isBold });
                }
              } else if (child.nodeName === "w:tbl") {
                const rows = Array.from(child.getElementsByTagName("w:tr")).map((tr) =>
                  Array.from(tr.getElementsByTagName("w:tc")).map((tc) =>
                    Array.from(tc.getElementsByTagName("w:t"))
                      .map((t) => t.textContent || "")
                      .join("")
                      .trim()
                  )
                );
                if (rows.length > 0) {
                  elements.push({ type: "table", rows });
                }
              }
            }
            return elements.length > 0 ? elements : null;
          }
        }
        pos = dataStart + compressedSize;
      } else {
        pos++;
      }
    }
  } catch (err) {
    console.warn("Could not parse docx directly:", err);
  }
  return null;
}

const MAX_FILE_SIZE_MB = 5;

export const UploadFileButton = ({
  onFileSelect,
  onFileDelete,
  onError,
  previewUrl,
  fileName = "",
  mimeType,
  accept = "image/*",
  children,
  sx,
  iconError = false,
  endIcon,
  ...props
}) => {
  const inputRef = useRef(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [docContent, setDocContent] = useState(null);
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);

  const [internalError, setInternalError] = useState("");
  const isWired = typeof onFileSelect === "function";
  const hasFile = Boolean(previewUrl);
  const hasError = iconError || Boolean(internalError);

  const renderedEndIcon = endIcon
    ? React.cloneElement(endIcon, {
        sx: {
          ...(endIcon.props?.sx || {}),
          color: hasError ? "error.main" : (endIcon.props?.sx?.color || "inherit"),
        },
      })
    : undefined;

  const renderedChildren = React.isValidElement(children) && hasError
    ? React.cloneElement(children, {
        sx: {
          ...(children.props?.sx || {}),
          color: "error.main",
        },
      })
    : children;

  const isPdf =
    mimeType === "application/pdf" ||
    (typeof fileName === "string" && fileName.toLowerCase().endsWith(".pdf")) ||
    (typeof previewUrl === "string" && previewUrl.toLowerCase().includes(".pdf"));

  const isDocx =
    (typeof fileName === "string" && (fileName.toLowerCase().endsWith(".docx") || fileName.toLowerCase().endsWith(".doc"))) ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/msword";

  const isImage =
    (!mimeType && !isPdf && !isDocx) ||
    mimeType?.startsWith("image/") ||
    (typeof fileName === "string" && /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(fileName));

  useEffect(() => {
    let cancelled = false;
    if (isPreviewOpen && isDocx && previewUrl) {
      setIsLoadingDoc(true);
      fetch(previewUrl)
        .then((res) => res.arrayBuffer())
        .then((buffer) => parseDocx(buffer))
        .then((parsed) => {
          if (!cancelled) {
            setDocContent(parsed);
            setIsLoadingDoc(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setDocContent(null);
            setIsLoadingDoc(false);
          }
        });
    } else {
      setDocContent(null);
      setIsLoadingDoc(false);
    }
    return () => {
      cancelled = true;
    };
  }, [isPreviewOpen, isDocx, previewUrl]);

  const handleAvatarClick = (e) => {
    if (hasFile) {
      e.stopPropagation();
      setIsPreviewOpen(true);
    }
  };

  const handleDelete = () => {
    setIsPreviewOpen(false);
    setInternalError("");
    onFileDelete?.();
  };

  return (
    <>
      <Stack direction="row" spacing={1} alignItems="stretch" sx={{ height: 53, maxHeight: 53 }}>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file && isWired) {
              if (file.size === 0) {
                const msg = "Selected file is empty or corrupted.";
                setInternalError(msg);
                onError?.(msg);
                return;
              }
              const sizeInMb = file.size / 1024 / 1024;
              if (sizeInMb > MAX_FILE_SIZE_MB) {
                const msg = "File size exceeds 5MB limit";
                setInternalError(msg);
                onError?.(msg);
                return;
              }
              if (accept === "image/*") {
                const isImg = file.type.startsWith("image/") || /\.(jpe?g|png|webp|svg|gif|bmp)$/i.test(file.name);
                if (!isImg) {
                  const msg = "Only image files (.jpg, .jpeg, .png, .webp, .svg) are allowed.";
                  setInternalError(msg);
                  onError?.(msg);
                  return;
                }
              } else {
                const isAllowed =
                  file.type.startsWith("image/") ||
                  file.type === "application/pdf" ||
                  file.type === "application/msword" ||
                  file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
                  /\.(jpe?g|png|webp|svg|gif|bmp|pdf|docx?)$/i.test(file.name);
                if (!isAllowed) {
                  const msg = "Only images (.jpg, .png, etc.) and documents (.pdf, .doc, .docx) are allowed.";
                  setInternalError(msg);
                  onError?.(msg);
                  return;
                }
              }
              setInternalError("");
              onFileSelect(file);
            }
          }}
        />
        <Button
          variant="outlined"
          onClick={isWired ? () => inputRef.current?.click() : undefined}
          endIcon={renderedEndIcon}
          title={internalError || props.title || undefined}
          sx={{ height: "100%", ...sx }}
          {...props}
        >
          {renderedChildren}
        </Button>
        <Avatar
          variant="rounded"
          src={hasFile && isImage ? previewUrl : undefined}
          onClick={handleAvatarClick}
          sx={{
            width: 44,
            height: 53,
            maxHeight: 53,
            flexShrink: 0,
            bgcolor: "grey.100",
            border: "1px solid",
            borderColor: hasError ? "error.main" : "divider",
            cursor: hasFile ? "pointer" : "default",
            "&:hover": hasFile ? { opacity: 0.85 } : undefined,
            "& .MuiAvatar-img": {
              objectFit: "contain",
              width: "100%",
              height: "100%",
            },
          }}
        >
          {hasFile && isPdf ? (
            <PictureAsPdfIcon fontSize="small" color={hasError ? "error" : "action"} />
          ) : (
            <ArticleIcon fontSize="small" color={hasError ? "error" : "action"} />
          )}
        </Avatar>
      </Stack>

      <Dialog
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        maxWidth={isImage ? "sm" : "md"}
        fullWidth
        PaperProps={{ sx: { borderRadius: "12px", overflow: "hidden" } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pb: 1,
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ maxWidth: "80%" }}>
            {isDocx ? (
              <DescriptionIcon color="primary" />
            ) : isPdf ? (
              <ArticleIcon color="error" />
            ) : (
              <ArticleIcon color="action" />
            )}
            <Typography variant="subtitle1" fontWeight={600} noWrap>
              {fileName || "File Preview"}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={() => setIsPreviewOpen(false)} aria-label="Close preview">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{
            p: isPdf ? 0 : 2,
            minHeight: isPdf ? 520 : 260,
            bgcolor: isImage ? "grey.50" : "#FAFAFA",
            display: "flex",
            flexDirection: "column",
            alignItems: isImage ? "center" : "stretch",
            justifyContent: isImage ? "center" : "flex-start",
          }}
        >
          {hasFile && isImage ? (
            <Box
              component="img"
              src={previewUrl}
              alt={fileName || "Uploaded file preview"}
              sx={{
                maxWidth: "100%",
                maxHeight: "65vh",
                objectFit: "contain",
                borderRadius: "6px",
              }}
            />
          ) : hasFile && isPdf ? (
            <Box
              component="iframe"
              src={previewUrl}
              title={fileName || "PDF Document"}
              sx={{
                width: "100%",
                height: "65vh",
                minHeight: 520,
                border: "none",
                display: "block",
              }}
            />
          ) : hasFile && isDocx ? (
            isLoadingDoc ? (
              <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
                <CircularProgress size={36} />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  Loading document preview...
                </Typography>
              </Stack>
            ) : docContent && docContent.length > 0 ? (
              <Paper
                elevation={1}
                sx={{
                  p: { xs: 2, sm: 4 },
                  bgcolor: "#FFFFFF",
                  borderRadius: "8px",
                  maxHeight: "65vh",
                  overflowY: "auto",
                }}
              >
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: "#1F2937" }}>
                  {fileName}
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Stack spacing={1.5}>
                  {docContent.map((item, idx) => {
                    if (item.type === "paragraph") {
                      return (
                        <Typography
                          key={idx}
                          variant="body1"
                          fontWeight={item.isBold ? 600 : 400}
                          sx={{
                            color: item.isBold ? "#111827" : "#374151",
                            lineHeight: 1.6,
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          {item.text}
                        </Typography>
                      );
                    }
                    if (item.type === "table") {
                      return (
                        <Table key={idx} size="small" sx={{ my: 1, border: "1px solid #E5E7EB" }}>
                          <TableBody>
                            {item.rows.map((row, rIdx) => (
                              <TableRow key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <TableCell
                                    key={cIdx}
                                    sx={{ border: "1px solid #E5E7EB", py: 1, px: 1.5, fontSize: "0.875rem" }}
                                  >
                                    {cell}
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      );
                    }
                    return null;
                  })}
                </Stack>
              </Paper>
            ) : (
              <Paper
                elevation={1}
                sx={{
                  p: 4,
                  bgcolor: "#FFFFFF",
                  borderRadius: "8px",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 240,
                }}
              >
                <DescriptionIcon sx={{ fontSize: 56, color: "primary.main", mb: 1.5 }} />
                <Typography variant="h6" fontWeight={600} sx={{ color: "#1F2937" }}>
                  {fileName}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 360 }}>
                  Word Document
                </Typography>
              </Paper>
            )
          ) : hasFile ? (
            <Stack spacing={1} alignItems="center" sx={{ py: 4 }}>
              <ArticleIcon sx={{ fontSize: 64, color: "text.secondary" }} />
              <Typography variant="body2" color="text.secondary">
                {fileName || "Document file"}
              </Typography>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 2, py: 1.5, justifyContent: "space-between" }}>
          {typeof onFileDelete === "function" ? (
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteOutlineIcon />}
              onClick={handleDelete}
              sx={{ textTransform: "none", fontWeight: 600, borderRadius: "4px", px: 2 }}
            >
              Delete
            </Button>
          ) : (
            <Box />
          )}
          <Button
            variant="outlined"
            onClick={() => setIsPreviewOpen(false)}
            sx={{
              textTransform: "none",
              color: "#072e77",
              borderColor: "#072e77",
              fontWeight: 600,
              px: 2.5,
              borderRadius: "4px",
              "&:hover": {
                borderColor: "#072e77",
                bgcolor: "rgba(7, 46, 119, 0.04)",
              },
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default UploadFileButton;
