import { createPortal } from "react-dom";
import Backdrop from "@mui/material/Backdrop";
import { PageLoader } from "./PageLoader";

// Stays mounted so the loader image is decoded once and is painted the moment
// the backdrop opens, even on fast route changes.
export const PageLoaderContainer = ({ open = false }) => {
  return createPortal(
    <Backdrop
      open={open}
      sx={{
        color: "#fff",
        zIndex: 2000,
        position: "fixed",
        pointerEvents: open ? "auto" : "none",
      }}
    >
      <PageLoader />
    </Backdrop>,
    document.body,
  );
};
