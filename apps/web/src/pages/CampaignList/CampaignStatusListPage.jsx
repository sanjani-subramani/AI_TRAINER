import { Alert, Backdrop, Box, Stack } from "@mui/material";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ToastMessage } from "../../components/shared/ToastMessage";
import { campaignService } from "../../services/campaign/campaignService";
import { CampaignListPaginationSection } from "./All/CampaignListPaginationSection";
import CampaignsTableSection from "./Void/CampaignsTableSection";
import CampaignToolbarSection, { LEAD_STATUS_FILTER_LABEL } from "./Void/CampaignToolbarSection";

const PAGE_SIZE = 10;

const SUCCESS_TOAST = {
  title: "Saved Successfully",
  body: "Your changes have been saved successfully",
};

export const CampaignStatusListPage = ({
  title,
  campaignStatus,
  hideEditAction = false,
  hideSelection = false,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const campaignId = location.state?.campaignId;
  const campaignName = location.state?.campaignName ?? "";
  // Status fixed by the route or the link that opened the page; "All" means the user may filter it.
  const presetLeadStatus = location.state?.leadStatus ?? campaignStatus ?? "All";
  const isLeadStatusFixed = Boolean(presetLeadStatus) && presetLeadStatus !== "All";
  const [leadStatusFilter, setLeadStatusFilter] = useState("All");
  const leadStatus = isLeadStatusFixed ? presetLeadStatus : leadStatusFilter;
  const employeeId = location.state?.employeeId;
  const employeeName = location.state?.employeeName ?? "";
  // Count links on the dashboard open a read-only list, so row selection is hidden there.
  const isSelectionHidden = hideSelection || Boolean(location.state?.hideSelection);

  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [searchValue, setSearchValue] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [successToast, setSuccessToast] = useState(null);
  const [listRefreshToken, setListRefreshToken] = useState(0);

  const baseTitle = employeeName ? `${employeeName} - ${title}` : title;
  const pageTitle = campaignName ? `${campaignName} - ${baseTitle}` : baseTitle;
  // Filters already fixed by how the user got here (e.g. a dashboard count link) are redundant, so hide them.
  const hiddenFilters = [
    campaignId ? "Campaign name" : null,
    isLeadStatusFixed ? LEAD_STATUS_FILTER_LABEL : null,
    employeeId ? "Assigned list" : null,
  ].filter(Boolean);

  const handleLeadStatusUpdated = () => {
    setListRefreshToken((current) => current + 1);
    setSuccessToast(SUCCESS_TOAST);
  };

  useEffect(() => {
    if (!location.state?.showSuccessToast) {
      return;
    }

    setSuccessToast(SUCCESS_TOAST);

    const { showSuccessToast, ...restState } = location.state;
    navigate(location.pathname, {
      replace: true,
      state: restState,
    });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }

    const timer = setTimeout(() => setSuccessToast(null), 5000);
    return () => clearTimeout(timer);
  }, [successToast]);

  useEffect(() => {
    setLeadStatusFilter("All");
  }, [campaignId, presetLeadStatus]);

  useEffect(() => {
    setPage(1);
  }, [campaignId, leadStatus]);

  useEffect(() => {
    let isMounted = true;

    const loadLeads = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await campaignService.getCampaignLeads(campaignId || 0, {
          page: page - 1,
          size: PAGE_SIZE,
          search: searchValue,
          leadStatus,
          employeeId,
        });

        if (!isMounted) {
          return;
        }

        setRows(result.rows);
        setTotalCount(result.total);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setRows([]);
        setTotalCount(0);
        setErrorMessage(error.message || "Failed to load campaign leads.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadLeads();

    return () => {
      isMounted = false;
    };
  }, [campaignId, page, searchValue, leadStatus, listRefreshToken]);

  const handleSearchChange = (value) => {
    setPage(1);
    setSearchValue(value);
  };

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        boxSizing: "border-box",
        px: { xs: 2, sm: 3 },
        py: { xs: 1, sm: 1 },
      }}
    >
      <Stack spacing={1} width="100%">
        <Box
          component="section"
          sx={{
            bgcolor: "common.white",
            borderRadius: 3,
            p: 2,
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <Stack spacing={2.5} width="100%">
            <Box component="section" width="100%">
              <CampaignToolbarSection
                title={pageTitle}
                totalCount={totalCount}
                searchValue={searchValue}
                onSearchChange={handleSearchChange}
                hiddenFilters={hiddenFilters}
                leadStatusValue={leadStatusFilter}
                onLeadStatusChange={setLeadStatusFilter}
              />
            </Box>



            {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}

            <Box component="section" width="100%">
              <CampaignsTableSection
                campaignStatus={campaignStatus}
                campaignId={campaignId}
                campaignName={campaignName}
                returnPath={location.pathname}
                rows={rows}
                isLoading={isLoading}
                hideEditAction={hideEditAction}
                hideSelection={isSelectionHidden}
                onLeadStatusUpdated={handleLeadStatusUpdated}
              />
            </Box>

            {totalCount > 0 ? (
              <Box component="nav" width="100%" aria-label="Campaign leads pagination">
                <CampaignListPaginationSection
                  totalItems={totalCount}
                  itemsPerPage={PAGE_SIZE}
                  currentPage={page}
                  onPageChange={setPage}
                />
              </Box>
            ) : null}
          </Stack>
        </Box>
      </Stack>

      {successToast ? (
        <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}>
          <ToastMessage
            messageTitle={successToast.title}
            messageBody={successToast.body}
          />
        </Backdrop>
      ) : null}
    </Box>
  );
};
