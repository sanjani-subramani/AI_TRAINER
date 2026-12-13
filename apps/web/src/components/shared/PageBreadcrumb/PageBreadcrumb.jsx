import ArrowBackIosNew from "@mui/icons-material/ArrowBackIosNew";
import { Box, Breadcrumbs, IconButton, Link, Stack, Typography } from "@mui/material";
import { useSyncExternalStore } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { dashboardStore } from "../../../stores/dashboardStore";
import { getPageBreadcrumbTrail, ROUTES } from "../../../utils/constants";
import { pageBreadcrumbBackHandler } from "./pageBreadcrumbBackHandler";

const ALL_CAMPAIGN_LABEL = "All campaign";

const buildDashboardTrail = (selectedCampaignName) => {
  if (!selectedCampaignName || selectedCampaignName === ALL_CAMPAIGN_LABEL) {
    return [{ path: ROUTES.dashboard, label: "Dashboard" }];
  }

  return [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.dashboard, label: selectedCampaignName },
  ];
};

export const PageBreadcrumb = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const selectedCampaignName = useSyncExternalStore(
    dashboardStore.subscribe,
    dashboardStore.getSelectedCampaignName,
    dashboardStore.getSelectedCampaignName,
  );
  const isDashboard = location.pathname === ROUTES.dashboard;
  const isSpecificCampaignOnDashboard =
    isDashboard
    && Boolean(selectedCampaignName)
    && selectedCampaignName !== ALL_CAMPAIGN_LABEL;
  const trail = isDashboard
    ? buildDashboardTrail(selectedCampaignName)
    : getPageBreadcrumbTrail(location.pathname, location.state);
  const showBackButton = !isDashboard || isSpecificCampaignOnDashboard;

  const handleBackToAllCampaigns = (event) => {
    event?.preventDefault?.();
    dashboardStore.resetToAllCampaigns();
  };

  const handleBackClick = () => {
    if (isSpecificCampaignOnDashboard) {
      handleBackToAllCampaigns();
      return;
    }

    pageBreadcrumbBackHandler.run(() => {
      navigate(ROUTES.dashboard);
    });
  };

  return (
    <Box
      component="header"
      sx={{
        px: { xs: 2, sm: 3 },
        pt: { xs: 1.5, sm: 2 },
        pb: 0.5,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minHeight: 32 }}>
        {showBackButton ? (
          <IconButton
            size="small"
            aria-label="Back"
            onClick={handleBackClick}
            sx={{ p: 0.5, color: "text.primary" }}
          >
            <ArrowBackIosNew sx={{ fontSize: 16, stroke: "currentColor", strokeWidth: 1.2 }} />
          </IconButton>
        ) : null}

        <Breadcrumbs
          aria-label="breadcrumb"
          sx={{
            display: "flex",
            alignItems: "center",
            "& .MuiBreadcrumbs-separator": { mx: 1 },
          }}
        >
          {trail.map((crumb, index) => {
            const isLast = index === trail.length - 1;

            if (isLast) {
              return (
                <Typography
                  key={`${crumb.path}-${crumb.label}`}
                  variant="body1"
                  color="text.primary"
                  sx={{ fontWeight: 600, lineHeight: 1.25 }}
                >
                  {crumb.label}
                </Typography>
              );
            }

            if (isSpecificCampaignOnDashboard && crumb.label === "Dashboard") {
              return (
                <Link
                  key={`${crumb.path}-${crumb.label}`}
                  component="button"
                  type="button"
                  onClick={handleBackToAllCampaigns}
                  underline="hover"
                  variant="body1"
                  color="text.secondary"
                  sx={{
                    fontWeight: 500,
                    lineHeight: 1.25,
                    border: 0,
                    background: "none",
                    cursor: "pointer",
                    p: 0,
                    font: "inherit",
                  }}
                >
                  {crumb.label}
                </Link>
              );
            }

            return (
              <Link
                key={`${crumb.path}-${crumb.label}`}
                component={RouterLink}
                to={crumb.path}
                state={crumb.path !== ROUTES.dashboard ? location.state : undefined}
                onClick={
                  crumb.selectCampaign
                    ? () => dashboardStore.setSelectedCampaign(crumb.selectCampaign.name, crumb.selectCampaign.id)
                    : crumb.path === ROUTES.dashboard && trail.some((c) => c.selectCampaign)
                      ? () => dashboardStore.resetToAllCampaigns()
                      : undefined
                }
                underline="hover"
                variant="body1"
                color="text.secondary"
                sx={{ fontWeight: 500, lineHeight: 1.25 }}
              >
                {crumb.label}
              </Link>
            );
          })}
        </Breadcrumbs>
      </Stack>
    </Box>
  );
};

export default PageBreadcrumb;
