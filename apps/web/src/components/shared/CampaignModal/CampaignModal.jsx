import { Modal } from "../../ui/Modal";
import { CampaignComponent } from "../../CampaignComponent";
import { CampaignDetailsComponent } from "../../CampaignDetailsComponent";
import { hasPermission } from "../../../utils/permissionUtils";

const modalPaperProps = {
  sx: {
    width: "100%",
    maxWidth: 746,
    borderRadius: 3,
    m: 2,
  },
};

const handleModalClose = (onClose) => (event, reason) => {
  if (reason === "backdropClick") {
    return;
  }

  onClose?.(event, reason);
};

export const CampaignModal = ({
  open,
  mode,
  campaignId,
  onClose,
  onExited,
  onSuccess,
  onModeChange,
}) => {
  const canEdit = hasPermission("campaign-edit");
  const canAdd = hasPermission("campaign-add");

  const effectiveMode =
    mode === "edit" && !canEdit
      ? "view"
      : mode === "create" && !canAdd
      ? "view"
      : mode;

  return (
    <Modal
      open={open}
      onClose={handleModalClose(onClose)}
      maxWidth={false}
      PaperProps={modalPaperProps}
      TransitionProps={{ onExited }}
    >
      {effectiveMode === "view" ? (
        <CampaignDetailsComponent
          campaignId={campaignId}
          onClose={onClose}
          onEdit={(id) => {
            if (canEdit) {
              onModeChange("edit", id);
            }
          }}
        />
      ) : (
        <CampaignComponent
          mode={effectiveMode}
          campaignId={campaignId}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Modal>
  );
};
