import { Box } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Topbar } from "../Topbar";
import { Sidebar } from "../Sidebar";
import { PageBreadcrumb } from "../PageBreadcrumb";
import { PageLoaderContainer } from "../PageLoader";
import { usePageLoaderVisible } from "../../../hooks/usePageLoaderVisible";
import { ROUTES } from "../../../utils/constants";
import { TrainingModeStrip } from "../../../trainer/TrainingModeStrip";
import { TrainerDrawer } from "../../../trainer/TrainerDrawer";

export const Layout = ({ children, showTopbar = true, showSidebar = true }) => {
  const location = useLocation();
  const isPageLoaderVisible = usePageLoaderVisible();
  const [hasCompletedInitialLoad, setHasCompletedInitialLoad] = useState(false);
  const hasSeenInitialLoaderRef = useRef(false);
  const shouldShowSidebar = showSidebar && location.pathname !== ROUTES.login;

  useEffect(() => {
    if (isPageLoaderVisible) {
      hasSeenInitialLoaderRef.current = true;
      return;
    }

    if (hasSeenInitialLoaderRef.current) {
      setHasCompletedInitialLoad(true);
    }
  }, [isPageLoaderVisible]);

  // Blank main content only during the first page load, not on later API calls.
  const shouldBlankMain = isPageLoaderVisible && !hasCompletedInitialLoad;

  return (
    <Box component="div" sx={{ width: "100%", minHeight: "100vh" }}>
      {/* TRAINING CLONE: training-mode strip on every page */}
      <TrainingModeStrip />
      {showTopbar ? <Topbar /> : null}
      <Box
        sx={{
          width: "100%",
          minHeight: showTopbar ? "calc(100vh - 72px)" : "100vh",
          display: "flex",
          alignItems: "stretch",
        }}
      >
        {shouldShowSidebar ? <Sidebar /> : null}
        <Box component="main" sx={{ flex: 1, minWidth: 0, position: "relative" }}>
          <PageLoaderContainer open={isPageLoaderVisible} />
          <Box
            aria-hidden={shouldBlankMain}
            sx={{
              visibility: shouldBlankMain ? "hidden" : "visible",
              pointerEvents: shouldBlankMain ? "none" : "auto",
            }}
          >
            {shouldShowSidebar ? <PageBreadcrumb /> : null}
            {children}
          </Box>
        </Box>
      </Box>
      {/* TRAINING CLONE: AI Trainer drawer on every page */}
      <TrainerDrawer />
    </Box>
  );
};
