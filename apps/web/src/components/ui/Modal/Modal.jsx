import { Dialog, DialogContent, DialogTitle } from "@mui/material";

export const Modal = ({ children, open, title, onClose, PaperProps, TransitionProps, ...props }) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      PaperProps={PaperProps}
      TransitionProps={TransitionProps}
      {...props}
    >
      {title ? <DialogTitle>{title}</DialogTitle> : null}
      <DialogContent sx={{ p: 0 }}>{children}</DialogContent>
    </Dialog>
  );
};