import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { Loading } from "../shared/Loading";
import { campaignService } from "../../services/campaign/campaignService";
import { fileService } from "../../services/file/fileService";
import { hasPermission } from "../../utils/permissionUtils";

const fieldColumnSx = {
  flex: 1,
  minWidth: 0,
  width: { xs: "100%", sm: "50%" },
};

const PRIORITY_LABELS = {
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

const DetailField = ({ label, value }) => (
  <Stack spacing={0.75}>
    <Typography
      sx={{
        color: "#7a7a7a",
        fontSize: 12,
        lineHeight: 1.4,
      }}
    >
      {label}
    </Typography>
    <Typography
      sx={{
        color: "#222b45",
        fontSize: 16,
        fontWeight: 400,
        lineHeight: 1.4,
      }}
    >
      {value || "—"}
    </Typography>
  </Stack>
);

export const CampaignDetailsComponent = ({ campaignId, onClose, onEdit }) => {
  const [campaign, setCampaign] = useState(null);
  const [logoSrc, setLogoSrc] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!campaignId) {
      return;
    }

    let isMounted = true;

    const loadCampaign = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await campaignService.getCampaign(campaignId);
        if (isMounted) {
          setCampaign(data);
        }
      }
      catch (error) {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load campaign details.");
        }
      }
      finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadCampaign();

    return () => {
      isMounted = false;
    };
  }, [campaignId]);

  useEffect(() => {
    if (!campaign?.logoUrl) {
      setLogoSrc(null);
      return undefined;
    }

    let isMounted = true;

    const loadLogoUrl = async () => {
      try {
        const signedUrl = await fileService.getSignedUrl(campaign.logoUrl);
        if (isMounted) {
          setLogoSrc(signedUrl);
        }
      }
      catch {
        if (isMounted) {
          setLogoSrc(null);
        }
      }
    };

    loadLogoUrl();

    return () => {
      isMounted = false;
    };
  }, [campaign?.logoUrl]);

  const canEditCampaign = hasPermission("campaign-edit");

  const handleEdit = () => {
    if (!canEditCampaign) {
      return;
    }
    onEdit?.(campaignId);
  };

  if (isLoading) {
    return <Loading label="Loading campaign details..." />;
  }

  return (
    <Box
      component="section"
      sx={{
        bgcolor: "#ffffff",
        px: 2.5,
        py: 2.5,
        width: "100%",
      }}
    >
      <Stack spacing={2.75} sx={{ width: "100%" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography
            component="h1"
            variant="h5"
            sx={{
              color: "#222b45",
              fontSize: 20,
              fontWeight: 700,
              lineHeight: 1.4,
            }}
          >
            Campaign details
          </Typography>
          <IconButton aria-label="Close campaign details" onClick={onClose}>
            <CloseIcon sx={{ color: "#757575" }} />
          </IconButton>
        </Stack>

        {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}

        {campaign ? (
          <>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
              <Box sx={fieldColumnSx}>
                <DetailField label="Campaign name" value={campaign.name} />
              </Box>
              <Box sx={fieldColumnSx}>
                <DetailField label="Campaign category" value={campaign.category} />
              </Box>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
              <Box sx={fieldColumnSx}>
                <DetailField
                  label="Priority"
                  value={PRIORITY_LABELS[campaign.priority] ?? campaign.priority}
                />
              </Box>
              <Box sx={fieldColumnSx}>
                <DetailField label="Created date" value={campaign.campaignDate} />
              </Box>
            </Stack>

            <Avatar
              src={logoSrc || undefined}
              alt={campaign.name ? `${campaign.name} logo` : "Campaign logo"}
              sx={{
                width: 56,
                height: 56,
                bgcolor: "#1877F2",
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              {campaign.name?.charAt(0)?.toUpperCase() ?? "C"}
            </Avatar>
          </>
        ) : null}

        <Divider />

        <Stack direction="row" justifyContent="flex-end">
          <Tooltip title={!canEditCampaign ? "You do not have permission to edit campaigns" : ""}>
            <span>
              <Button
                variant="outlined"
                endIcon={<EditOutlinedIcon sx={{ fontSize: 18 }} />}
                onClick={() => {
                  if (!canEditCampaign) return;
                  handleEdit();
                }}
                disabled={!campaign || !canEditCampaign}
                sx={{
                  textTransform: "none",
                  borderColor: canEditCampaign ? "#072e77" : "action.disabledBackground",
                  color: canEditCampaign ? "#072e77" : "text.disabled",
                  px: 3,
                  py: 1.25,
                  borderRadius: 1,
                  fontSize: 14,
                  fontWeight: 600,
                  "&:hover": {
                    borderColor: canEditCampaign ? "#072e77" : "action.disabledBackground",
                    backgroundColor: canEditCampaign ? "rgba(7, 46, 119, 0.04)" : "transparent",
                  },
                }}
              >
                Edit
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Stack>
    </Box>
  );
};
