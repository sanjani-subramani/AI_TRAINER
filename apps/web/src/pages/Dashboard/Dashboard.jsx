import { Backdrop, Box } from "@mui/material";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DashboardContentAreaSection } from "./sections/DashboardContentAreaSection";
import { CampaignModal } from "../../components/shared/CampaignModal";
import { ToastMessage } from "../../components/shared/ToastMessage";

const SUCCESS_TOAST = {
  title: "Saved Successfully",
  body: "Your changes have been saved successfully",
};

const CLOSED_MODAL_STATE = {
  open: false,
  mode: "create",
  campaignId: null,
};

export const DashboardView = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [modalState, setModalState] = useState(CLOSED_MODAL_STATE);
  const [campaignListRefreshToken, setCampaignListRefreshToken] = useState(0);
  const [successToast, setSuccessToast] = useState(null);
  const pendingSuccessToastRef = useRef(false);

  useEffect(() => {
    if (!location.state?.showSuccessToast) {
      return;
    }

    setSuccessToast(SUCCESS_TOAST);
    setCampaignListRefreshToken((current) => current + 1);

    const { showSuccessToast, ...restState } = location.state;
    navigate(location.pathname, {
      replace: true,
      state: Object.keys(restState).length > 0 ? restState : null,
    });
  }, [location.state, location.pathname, navigate]);

  const handleOpenCreateCampaign = useCallback(() => {
    setModalState({ open: true, mode: "create", campaignId: null });
  }, []);

  const handleOpenCampaignDetails = useCallback((campaignId) => {
    setModalState({ open: true, mode: "view", campaignId });
  }, []);

  const handleOpenUploadLeads = useCallback((campaignId) => {
    setModalState({ open: true, mode: "uploadLeads", campaignId });
  }, []);

  const handleCloseModal = () => {
    setModalState((current) => ({ ...current, open: false }));
  };

  const handleModalExited = () => {
    setModalState((current) => (current.open ? current : CLOSED_MODAL_STATE));

    if (pendingSuccessToastRef.current) {
      pendingSuccessToastRef.current = false;
      setSuccessToast(SUCCESS_TOAST);
    }
  };

  const handleModeChange = (mode, campaignId) => {
    setModalState((current) => ({ ...current, mode, campaignId }));
  };

  const handleCampaignSaved = useCallback(() => {
    setCampaignListRefreshToken((current) => current + 1);
    pendingSuccessToastRef.current = true;
  }, []);

  const handleActionSuccess = useCallback(() => {
    setCampaignListRefreshToken((current) => current + 1);
    setSuccessToast(SUCCESS_TOAST);
  }, []);

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }

    const timer = setTimeout(() => setSuccessToast(null), 5000);
    return () => clearTimeout(timer);
  }, [successToast]);

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        minWidth: 0,
        minHeight: "100vh",
        bgcolor: "grey.100",
      }}
    >
      <DashboardContentAreaSection
        refreshToken={campaignListRefreshToken}
        onOpenCreateCampaign={handleOpenCreateCampaign}
        onOpenCampaignDetails={handleOpenCampaignDetails}
        onOpenUploadLeads={handleOpenUploadLeads}
        onActionSuccess={handleActionSuccess}
      />

      <CampaignModal
        open={modalState.open}
        mode={modalState.mode}
        campaignId={modalState.campaignId}
        onClose={handleCloseModal}
        onExited={handleModalExited}
        onSuccess={handleCampaignSaved}
        onModeChange={handleModeChange}
      />

      {successToast ? (
        <Backdrop
          open
          sx={{ zIndex: (theme) => theme.zIndex.modal }}
        >
          <ToastMessage
            messageTitle={successToast.title}
            messageBody={successToast.body}
          />
        </Backdrop>
      ) : null}
    </Box>
  );
};
