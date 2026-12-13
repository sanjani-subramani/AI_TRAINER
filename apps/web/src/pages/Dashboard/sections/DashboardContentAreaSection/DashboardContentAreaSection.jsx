import AddIcon from "@mui/icons-material/Add";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import EditIcon from "@mui/icons-material/Edit";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PhoneIcon from "@mui/icons-material/Phone";
import SettingsSuggestIcon from "@mui/icons-material/SettingsSuggest";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Card, CardContent, Chip, Divider, IconButton, Menu, MenuItem, Stack, Tooltip, Typography, Popover } from "@mui/material";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { ConfirmationModal } from "../../../../components/shared/ConfirmationModal";
import { Loading } from "../../../../components/shared/Loading";
import { campaignService } from "../../../../services/campaign/campaignService";
import { dashboardStore } from "../../../../stores/dashboardStore";
import { ROUTES } from "../../../../utils/constants";
import { hasPermission } from "../../../../utils/permissionUtils";
import { CalendarPopover } from "../../../../components/shared/CalendorPopover";
import { CampaignListPaginationSection } from "../../../CampaignList/All/CampaignListPaginationSection";
import allIcon from "../../../../assets/images/campaign_dashboard/speaker.png";
import unallocatedIcon from "../../../../assets/images/campaign_dashboard/unallocated.png";
import activeIcon from "../../../../assets/images/campaign_dashboard/Active.png";
import convertedIcon from "../../../../assets/images/campaign_dashboard/converted.png";
import voidIcon from "../../../../assets/images/campaign_dashboard/void.png";
import inactiveIcon from "../../../../assets/images/campaign_dashboard/inactive.png";

import { buildDonutChart, buildLineChart, buildSummaryCards } from "../../../../utils/dashboardStats";
import dayjs from "dayjs";

const getDefaultAppliedDateRange = () => ({
  startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
  preset: "This Month till day",
});

const DATE_RANGE_PRESET_PHRASES = {
  Today: "today",
  Yesterday: "yesterday",
  "Last week": "last week",
  "Last 7 days": "the last 7 days",
  "This month": "this month",
  "This Month till day": "this month till day",
};

const formatCampaignPerformanceRangeLabel = ({ preset, startDate, endDate } = {}) => {
  if (preset && DATE_RANGE_PRESET_PHRASES[preset]) {
    return DATE_RANGE_PRESET_PHRASES[preset];
  }

  if (startDate && endDate) {
    return `${dayjs(startDate).format("MMM D, YYYY")} - ${dayjs(endDate).format("MMM D, YYYY")}`;
  }

  return "the selected period";
};

const SUMMARY_CARD_ICONS = {
  all: (<Box component="img" src={allIcon} alt="" sx={{ width: 24, height: 22, objectFit: "contain", display: "block" }}/>),
  unallocated: (<Box component="img" src={unallocatedIcon} alt="" sx={{ width: 24, height: 23, objectFit: "contain", display: "block" }}/>),
  active: (<Box component="img" src={activeIcon} alt="" sx={{ width: 24, height: 24, objectFit: "contain", display: "block" }}/>),
  converted: (<Box component="img" src={convertedIcon} alt="" sx={{ width: 24, height: 24, objectFit: "contain", display: "block" }}/>),
  void: (<Box component="img" src={voidIcon} alt="" sx={{ width: 18, height: 24, objectFit: "contain", display: "block" }}/>),
  inactive: (<Box component="img" src={inactiveIcon} alt="" sx={{ width: 24, height: 17, objectFit: "contain", display: "block" }}/>),
};
const campaignListViewAllLabels = {
    All: "View all campaigns",
    "Un-allocated": "View all Un-allocated leads",
    Active: "View all active leads",
    Converted: "View all converted leads",
    Void: "View all Void leads",
    Inactive: "View all Inactive leads",
};
const campaignListViewAllRoutes = {
    All: ROUTES.campaignsListAll,
    "Un-allocated": ROUTES.campaignsListUnallocated,
    Active: ROUTES.campaignsListActive,
    Converted: ROUTES.campaignsListConverted,
    Void: ROUTES.campaignsListVoid,
    Inactive: ROUTES.campaignsListInactive,
};
const campaignMetricColumnToCard = {
    all: "All",
    unAllocated: "Un-allocated",
    active: "Active",
    converted: "Converted",
    void: "Void",
    inactive: "Inactive",
};
const campaignListFilteredViews = {
    "Un-allocated": {
        editActionLabel: "Assign",
        metricColumns: [
            {
                key: "unAllocatedLeadList",
                label: "Un-allocated Lead List",
                dataKey: "Unallocated Lead List",
                value: "5",
                showPercent: false,
            },
        ],
    },
    Active: {
        editActionLabel: "Move",
        metricColumns: [
            { key: "all", label: "All", dataKey: "All", value: "15", showPercent: false },
            { key: "hot", label: "Hot", dataKey: "Hot", value: "5", showPercent: true },
            { key: "warm", label: "Warm", dataKey: "Warm", value: "5", showPercent: true },
            { key: "cold", label: "Cold", dataKey: "Cold", value: "5", showPercent: true },
        ],
    },
    Converted: {
        editActionLabel: "Move",
        metricColumns: [
            { key: "converted", label: "Converted", dataKey: "Converted", value: "5", showPercent: false },
        ],
    },
    Void: {
        editActionLabel: "Allocate",
        metricColumns: [
            { key: "all", label: "All", dataKey: "All", value: "15", showPercent: false },
            { key: "rnr", label: "RNR", dataKey: "RNR", value: "5", showPercent: true },
            { key: "notInterested", label: "Not interested", dataKey: "Not Interested", value: "5", showPercent: true },
            { key: "notNow", label: "Not now", dataKey: "Not Now", value: "5", showPercent: true },
        ],
    },
    Inactive: {
        editActionLabel: "Allocate",
        metricColumns: [
            { key: "all", label: "All", dataKey: "All", value: "15", showPercent: false },
            { key: "rnr", label: "RNR", dataKey: "RNR", value: "5", showPercent: true },
            { key: "notInterested", label: "Not interested", dataKey: "Not Interested", value: "5", showPercent: true },
            { key: "notNow", label: "Not now", dataKey: "Not Now", value: "5", showPercent: true },
        ],
    },
};
const chartLegend = [
    { label: "Un-allocated", color: "#B983FF" },
    { label: "Active", color: "#22C55E" },
    { label: "Converted", color: "#FB923C" },
    { label: "Inactive", color: "#2563EB" },
    { label: "Void", color: "#EAB308" },
];
const DONUT_LEGEND_PAGE_SIZE = 4;
const DONUT_LEGEND_SLIDE_MS = 3000;
const lineChartPlotWidth = 550;
const lineChartPlotHeight = 140;
const lineChartViewHeight = 145;
const getLineChartX = (index, pointCount) => {
    if (pointCount <= 1) {
        return 0;
    }
    return (index / (pointCount - 1)) * lineChartPlotWidth;
};
const getLineChartGridY = (index, labelCount) => {
    if (labelCount <= 1) {
        return 0;
    }
    return (index / (labelCount - 1)) * lineChartPlotHeight;
};
const lineChartDimmedColor = "#D1D5DB";
const getLineChartStrokeColor = (selectedCard, hoveredSeries, series) => {
    if (hoveredSeries) {
        return hoveredSeries === series.label ? series.color : lineChartDimmedColor;
    }
    if (selectedCard === "All" || selectedCard === series.label) {
        return series.color;
    }
    return lineChartDimmedColor;
};
const getLineChartSeriesRenderOrder = (selectedCard, hoveredSeries, seriesList) => {
    const focus = hoveredSeries || (selectedCard !== "All" ? selectedCard : null);
    if (!focus) {
        return seriesList;
    }
    const dimmed = seriesList.filter((series) => series.label !== focus);
    const highlighted = seriesList.filter((series) => series.label === focus);
    return [...dimmed, ...highlighted];
};
const calculatePercentage = (value, total) => {
    const val = typeof value === 'number' ? value : parseFloat(value) || 0;
    const tot = typeof total === 'number' ? total : parseFloat(total) || 0;
    if (tot === 0) {
        return val > 0 ? "100.00%" : "00.00%";
    }
    return ((val / tot) * 100).toFixed(2).padStart(5, "0") + "%";
};
const toMetricNumber = (value) => {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : 0;
    }
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const SUPPORTED_MOVE_STATUSES = ["Active", "Converted", "Inactive", "Void"];

const CLOSED_MOVE_CONFIRMATION = {
    open: false,
    step: "move",
    campaignId: null,
    campaignName: "",
    employeeName: "",
    status: "",
    availableStatuses: [],
    employeeId: null,
};

/** Unique lead statuses present on a dashboard allocation row (count > 0). */
const getUniqueLeadStatusesFromRow = (row) => {
    if (!row || typeof row !== "object") {
        return [];
    }

    const statusFieldCandidates = [
        { label: "Active", keys: ["Active"] },
        { label: "Converted", keys: ["Converted"] },
        { label: "Inactive", keys: ["Inactive"] },
        { label: "Void", keys: ["Void"] },
    ];

    const uniqueStatuses = [];

    statusFieldCandidates.forEach(({ label, keys }) => {
        const hasLeads = keys.some((key) => toMetricNumber(row[key]) > 0);
        if (hasLeads) {
            uniqueStatuses.push(label);
        }
    });

    return uniqueStatuses;
};

const toMoveFromStatus = (statusLabel) => {
    if (!statusLabel) {
        return undefined;
    }
    return String(statusLabel).toUpperCase().replace(/-/g, "");
};
const formatCampaignListMetric = (value) => {
    const numericValue = toMetricNumber(value);
    if (numericValue === 0) {
        return { display: "-", showPercent: false };
    }
    return { display: value, showPercent: true };
};
const columns = [
    { key: "name", label: "Campaign Name", width: 190 },
    { key: "all", label: "All", width: 90 },
    { key: "unAllocated", label: "Un-allocated", width: 130 },
    { key: "active", label: "Active", width: 120 },
    { key: "converted", label: "Converted", width: 120 },
    { key: "void", label: "Void", width: 110 },
    { key: "inactive", label: "Inactive", width: 120 },
    { key: "addLeads", label: "Add leads", width: 170 },
];

/** Resolve API field name for the All-campaigns / All-status table (backend keys differ by campaign filter). */
const getAllStatusMetricFieldKey = (columnKey, row) => {
    if (columnKey === "unAllocated") {
        if (row["Unallocated"] != null) {
            return "Unallocated";
        }
        if (row["Unallocated Lead"] != null) {
            return "Unallocated Lead";
        }
        return "Unallocated";
    }
    const labelByKey = {
        all: "All",
        active: "Active",
        converted: "Converted",
        void: "Void",
        inactive: "Inactive",
    };
    return labelByKey[columnKey] ?? columnKey;
};
const campaignTableMinWidth = columns.reduce((sum, column) => sum + column.width, 0);
const campaignTableColumns = columns.map((column) => `${column.width}fr`).join(" ");
const ChartLegendRow = ({ items }) => (<Box component="section" aria-label="Chart legend" sx={{ width: "100%", minHeight: 24, display: "flex", alignItems: "center" }}>
    <Box sx={{
        display: "grid",
        gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: `repeat(${items.length}, minmax(0, 1fr))`,
        },
        gap: 1.5,
        width: "100%",
    }}>
      {items.map((item, index) => (<Stack key={`${item.label}-${index}`} direction="row" spacing={1} alignItems="center" justifyContent={{
            xs: "flex-start",
            sm: "center",
        }} sx={{ minWidth: 0 }}>
          <Box sx={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            backgroundColor: item.color,
            flexShrink: 0,
        }}/>
          <Typography variant="caption" sx={{ color: "#6B7280", fontWeight: 500, lineHeight: 1.2 }}>
            {item.label}
          </Typography>
        </Stack>))}
    </Box>
  </Box>);
const CampaignListDonutLegend = ({ items }) => {
    const [page, setPage] = useState(0);
    const pageCount = Math.max(1, Math.ceil(items.length / DONUT_LEGEND_PAGE_SIZE));
    const legendKey = items.map((item) => item.label).join("|");

    useEffect(() => {
        setPage(0);
    }, [legendKey]);

    useEffect(() => {
        if (pageCount <= 1) {
            return undefined;
        }
        const timerId = setInterval(() => {
            setPage((current) => (current + 1) % pageCount);
        }, DONUT_LEGEND_SLIDE_MS);
        return () => clearInterval(timerId);
    }, [pageCount, legendKey]);

    const visibleItems = items.slice(
        page * DONUT_LEGEND_PAGE_SIZE,
        page * DONUT_LEGEND_PAGE_SIZE + DONUT_LEGEND_PAGE_SIZE,
    );

    return (
      <Stack spacing={1} sx={{ width: "100%" }}>
        <ChartLegendRow items={visibleItems}/>
        {pageCount > 1 ? (
          <Stack direction="row" spacing={0.75} justifyContent="center" alignItems="center" aria-label="Campaign list legend pages">
            {Array.from({ length: pageCount }, (_, index) => (
              <Box
                key={`donut-legend-dot-${index}`}
                component="button"
                type="button"
                aria-label={`Show legend page ${index + 1}`}
                aria-current={index === page ? "true" : undefined}
                onClick={() => setPage(index)}
                sx={{
                    width: 8,
                    height: 8,
                    p: 0,
                    border: 0,
                    borderRadius: "50%",
                    cursor: "pointer",
                    backgroundColor: index === page ? "#F2994A" : "#D1D5DB",
                }}
              />
            ))}
          </Stack>
        ) : null}
      </Stack>
    );
};
const chartPanelLayoutSx = {
    width: "100%",
    flex: 1,
    minHeight: 300,
    display: "grid",
    gridTemplateRows: "auto 1fr auto",
    rowGap: 2.5,
};
const chartGraphRowSx = {
    width: "100%",
    minHeight: 0,
    display: "flex",
    alignItems: "flex-end",
};
const dashboardSectionCardSx = {
    borderRadius: (theme) => theme.shape.borderRadius,
    boxShadow: "0px 2px 4px rgba(0,0,0,0.25)",
    overflow: "hidden",
};
const campaignListActionButtonSx = {
    textTransform: "none",
    borderRadius: 10,
    borderColor: "rgba(34,43,69,0.2)",
    color: "text.primary",
    fontSize: 12,
    minHeight: 28,
    px: 1.5,
    py: 0.25,
    whiteSpace: "nowrap",
    "&:hover": { borderColor: "rgba(34,43,69,0.2)", backgroundColor: "transparent" },
};
export const DashboardContentAreaSection = ({
    refreshToken = 0,
    isUserDashboard = false,
    onOpenCreateCampaign,
    onOpenCampaignDetails,
    onOpenUploadLeads,
    onActionSuccess,
}) => {
    const navigate = useNavigate();
    const canAddCampaign = hasPermission("campaign-add");
    // The Dashboard itself is open to every role; links into campaign screens need campaign-view.
    const canViewCampaign = hasPermission("campaign-view");
    const canEditCampaign = hasPermission("campaign-edit");
    const canOpenAssignLeads = hasPermission("assignleads-view");
    const canAssignLeads = hasPermission("assignleads-edit");
    const canStartCalling = hasPermission("execution-view");
    const [anchorEl, setAnchorEl] = useState(null);
    const handleCalendarClick = (event) => {
        setAnchorEl(event.currentTarget);
    };
    const handleCalendarClose = () => {
        setAnchorEl(null);
    };
    const openCalendar = Boolean(anchorEl);
    const calendarId = openCalendar ? "calendar-popover" : undefined;
    const [campaignMenuAnchorEl, setCampaignMenuAnchorEl] = useState(null);
    const [selectedCampaignName, setSelectedCampaignName] = useState(
        () => dashboardStore.getState().selectedCampaignName,
    );
    const [storedCampaignId, setStoredCampaignId] = useState(
        () => dashboardStore.getState().selectedCampaignId ?? null,
    );
    const openCampaignMenu = Boolean(campaignMenuAnchorEl);
    const handleCampaignMenuOpen = (event) => {
        setCampaignMenuAnchorEl(event.currentTarget);
        if (allCampaigns.length === 0) {
            campaignService.getAllCampaigns().then((allCamps) => {
                setAllCampaigns(allCamps || []);
            }).catch(() => {});
        }
    };
    const handleCampaignMenuClose = () => {
        setCampaignMenuAnchorEl(null);
    };
    const handleCampaignMenuSelect = (name, id = null) => {
        const nextCampaignId = name === "All campaign" ? null : id;
        setSelectedCampaignName(name);
        setStoredCampaignId(nextCampaignId);
        dashboardStore.setSelectedCampaign(name, nextCampaignId);
        setCampaignMenuAnchorEl(null);
    };
    const [selectedCard, setSelectedCard] = useState(() => dashboardStore.getState().selectedCard);
    const handleSelectCard = (label) => {
        setSelectedCard(label);
        dashboardStore.setSelectedCard(label);
    };
    const handleCalendarStateChange = useCallback((calendarState) => {
        dashboardStore.setCalendar(calendarState);
    }, []);
    const [appliedDateRange, setAppliedDateRange] = useState(
        () => dashboardStore.getState().appliedDateRange ?? getDefaultAppliedDateRange(),
    );
    const [dashboardStats, setDashboardStats] = useState(null);
    const [isDashboardStatsLoading, setIsDashboardStatsLoading] = useState(true);
    const [dashboardStatsError, setDashboardStatsError] = useState("");
    const [hasCompletedInitialLoad, setHasCompletedInitialLoad] = useState(false);
    const handleDateApply = ({ dateRange, activePreset }) => {
        if (dateRange?.start && dateRange?.end) {
            const nextRange = {
                startDate: dateRange.start.format("YYYY-MM-DD"),
                endDate: dateRange.end.format("YYYY-MM-DD"),
                preset:
                  activePreset === "Month till day"
                    ? "This Month till day"
                    : (activePreset || "Custom range"),
              };
            setAppliedDateRange(nextRange);
            dashboardStore.setAppliedDateRange(nextRange);
        }
        else {
            const nextRange = getDefaultAppliedDateRange();
            setAppliedDateRange(nextRange);
            dashboardStore.setAppliedDateRange(nextRange);
        }
        handleCalendarClose();
    };
    const [hoveredSeries, setHoveredSeries] = useState(null);
    const [mousePos, setMousePos] = useState(null);
    const isAllCampaigns = selectedCampaignName === "All campaign";
    // A specific campaign's "All" view returns an employee-wise allocation breakdown, not a campaign list.
    const isSingleCampaignAllocationView = !isAllCampaigns && selectedCard === "All";
    const campaignListTitle = isAllCampaigns
        ? `${selectedCard} campaign list`
        : selectedCard === "All"
            ? `${selectedCampaignName} – Lead allocation`
            : `${selectedCampaignName} – ${selectedCard} leads`;
    const allStatusColumns = isSingleCampaignAllocationView
        ? columns.map((column) => {
            if (column.key === "name") return { ...column, label: "Allocated to" };
            if (column.key === "addLeads") return { ...column, label: "Action" };
            return column;
        })
        : columns;
    const filteredView = campaignListFilteredViews[selectedCard];
    const filteredColumns = useMemo(() => {
        if (!filteredView) return [];
        const metricWidth = filteredView.metricColumns.length === 1 ? 520 : 150;
        return [
            { key: "name", label: isAllCampaigns || selectedCard === "Un-allocated" ? "Campaign Name" : "Employee Name", width: 220, type: "name" },
            ...filteredView.metricColumns.map((metric) => ({
                key: metric.key,
                label: metric.label,
                dataKey: metric.dataKey ?? metric.label,
                width: metricWidth,
                type: "metric",
                value: metric.value,
                showPercent: metric.showPercent,
            })),
            { key: "editAction", label: "Edit action", width: 190, type: "editAction" },
        ];
    }, [filteredView, isAllCampaigns, selectedCard]);
    const filteredTableMinWidth = filteredColumns.reduce((sum, column) => sum + column.width, 0);
    const filteredTableColumns = filteredColumns.map((column) => `${column.width}fr`).join(" ");
    const [dashboardListData, setDashboardListData] = useState({ content: [], totalPages: 0, totalElements: 0 });
    const [allCampaigns, setAllCampaigns] = useState([]);
    const [isCampaignListLoading, setIsCampaignListLoading] = useState(true);
    const [campaignListError, setCampaignListError] = useState("");
    
    const selectedCampaignId = useMemo(() => {
        if (isAllCampaigns) {
            return undefined;
        }

        return allCampaigns.find((campaign) => campaign.name === selectedCampaignName)?.id
            ?? storedCampaignId
            ?? undefined;
    }, [allCampaigns, isAllCampaigns, selectedCampaignName, storedCampaignId]);

    useEffect(() => {
        let isMounted = true;

        const loadDashboardStats = async () => {
            setIsDashboardStatsLoading(true);
            setDashboardStatsError("");

            try {
                const data = await campaignService.getDashboardStats({
                    campaignId: selectedCampaignId,
                    startDate: appliedDateRange.startDate,
                    endDate: appliedDateRange.endDate,
                });

                if (isMounted) {
                    setDashboardStats(data);
                }
            }
            catch (error) {
                if (isMounted) {
                    setDashboardStatsError(error.message || "Failed to load dashboard statistics.");
                }
            }
            finally {
                if (isMounted) {
                    setIsDashboardStatsLoading(false);
                }
            }
        };

        loadDashboardStats();

        return () => {
            isMounted = false;
        };
    }, [selectedCampaignId, appliedDateRange, refreshToken]);

    const summaryCards = useMemo(
        () => buildSummaryCards(dashboardStats?.campaigns ?? [], isAllCampaigns, SUMMARY_CARD_ICONS)
            .filter((card) => !isUserDashboard || card.label !== "Un-allocated"),
        [dashboardStats, isAllCampaigns, isUserDashboard],
    );
    const campaignPerformanceSubtitle = useMemo(
        () => `All campaign performance over ${formatCampaignPerformanceRangeLabel(appliedDateRange)}`,
        [appliedDateRange],
    );
    const donutChart = useMemo(
        () => buildDonutChart(dashboardStats?.campaigns ?? []),
        [dashboardStats],
    );
    const lineChart = useMemo(
        () => buildLineChart(dashboardStats?.chart),
        [dashboardStats],
    );
    const { xAxisLabels, yAxisLabels, lineSeries } = lineChart;
    const { legend: donutLegend, conic: donutConic } = donutChart;
    const selectedCardIcon = summaryCards.find((card) => card.label === selectedCard)?.icon;
    const [currentPage, setCurrentPage] = useState(() => dashboardStore.getState().currentPage);
    const itemsPerPage = 10;
    const handlePageChange = (page) => {
        setCurrentPage(page);
        dashboardStore.setCurrentPage(page);
    };
    const previousSelectedCardRef = useRef(selectedCard);
    const previousSelectedCampaignIdRef = useRef(selectedCampaignId);
    const previousAppliedDateRangeRef = useRef(appliedDateRange);

    useEffect(() => {
        return dashboardStore.subscribe(() => {
            const { selectedCampaignName: nextName, selectedCampaignId: nextId } =
                dashboardStore.getState();
            setSelectedCampaignName(nextName);
            setStoredCampaignId(nextId ?? null);
        });
    }, []);

    useEffect(() => {
        let shouldResetPage = false;
        
        if (previousSelectedCardRef.current !== selectedCard) {
            previousSelectedCardRef.current = selectedCard;
            shouldResetPage = true;
        }
        
        if (previousSelectedCampaignIdRef.current !== selectedCampaignId) {
            previousSelectedCampaignIdRef.current = selectedCampaignId;
            shouldResetPage = true;
        }
        
        if (
            previousAppliedDateRangeRef.current.startDate !== appliedDateRange.startDate || 
            previousAppliedDateRangeRef.current.endDate !== appliedDateRange.endDate
        ) {
            previousAppliedDateRangeRef.current = appliedDateRange;
            shouldResetPage = true;
        }

        if (shouldResetPage) {
            handlePageChange(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCard, selectedCampaignId, appliedDateRange]);
    
    const getRowPrimaryData = (row) => {
        const name = row["Campaign Name"] || row["Employee Name"] || row["Allocation List"] || row["Unallocated Lead List"] || "Unknown";
        let meta = "—";
        if (row["Campaign Created Date"] && row["Category"]) {
            meta = `${dayjs(row["Campaign Created Date"]).format("DD-MM-YYYY")}, ${row["Category"]}`;
        }
        return { name, meta };
    };

    const paginatedCampaigns = dashboardListData.content || [];

    const [assignConfirmation, setAssignConfirmation] = useState({
        open: false,
        campaignId: null,
        campaignName: "",
    });
    const [moveConfirmation, setMoveConfirmation] = useState(CLOSED_MOVE_CONFIRMATION);



    useEffect(() => {
        let isMounted = true;

        const loadCampaigns = async () => {
            setIsCampaignListLoading(true);
            setCampaignListError("");

            try {
                const listData = await campaignService.getDashboardList({
                    campaignId: selectedCampaignId,
                    leadStatus: selectedCard === "All" ? undefined : selectedCard,
                    startDate: appliedDateRange.startDate,
                    endDate: appliedDateRange.endDate,
                    page: currentPage - 1,
                    size: itemsPerPage,
                });
                
                if (isMounted) {
                    setDashboardListData(listData || { content: [], totalPages: 0, totalElements: 0 });
                }
            }
            catch (error) {
                if (isMounted) {
                    setCampaignListError(error.message || "Failed to load campaigns.");
                }
            }
            finally {
                if (isMounted) {
                    setIsCampaignListLoading(false);
                }
            }
        };

        loadCampaigns();

        return () => {
            isMounted = false;
        };
    }, [selectedCampaignId, selectedCard, appliedDateRange, currentPage, itemsPerPage, refreshToken]);

    const handleCampaignNameClick = (event, campaignId) => {
        event.preventDefault();
        if (campaignId) {
            onOpenCampaignDetails?.(campaignId);
        }
    };

    const handleUploadLeadsClick = (campaignId) => {
        if (!campaignId) {
            return;
        }

        onOpenUploadLeads?.(campaignId);
    };

    const handleAssignLeadsClick = (campaignId, campaignName) => {
        if (!campaignId) {
            return;
        }

        setAssignConfirmation({
            open: true,
            campaignId,
            campaignName,
        });
    };

    const handleAssignConfirmationClose = () => {
        setAssignConfirmation({
            open: false,
            campaignId: null,
            campaignName: "",
        });
    };

    const handleAssignConfirmationConfirm = () => {
        const { campaignId, campaignName } = assignConfirmation;

        handleAssignConfirmationClose();

        if (!campaignId) {
            return;
        }

        navigate(ROUTES.assignLeads, {
            state: {
                campaignId,
                campaignName,
            },
        });
    };

    const handleMoveClick = (campaignId, campaignName, employeeId, row) => {
        if (!campaignId) {
            return;
        }

        const employeeName =
            row?.["Allocation List"] ||
            row?.["Employee Name"] ||
            campaignName ||
            "Unknown";

        let availableStatuses = [];

        if (selectedCard && selectedCard !== "All") {
            availableStatuses = SUPPORTED_MOVE_STATUSES.includes(selectedCard)
                ? [selectedCard]
                : [];
        } else {
            availableStatuses = getUniqueLeadStatusesFromRow(row).filter((status) =>
                SUPPORTED_MOVE_STATUSES.includes(status),
            );
        }

        if (availableStatuses.length === 0) {
            return;
        }

        if (availableStatuses.length === 1) {
            setMoveConfirmation({
                open: true,
                step: "move",
                campaignId,
                campaignName,
                employeeName,
                status: availableStatuses[0],
                availableStatuses,
                employeeId: employeeId || null,
            });
            return;
        }

        setMoveConfirmation({
            open: true,
            step: "statusSelect",
            campaignId,
            campaignName,
            employeeName,
            status: "",
            availableStatuses,
            employeeId: employeeId || null,
        });
    };

    const handleMoveConfirmationClose = () => {
        setMoveConfirmation(CLOSED_MOVE_CONFIRMATION);
    };

    const handleMoveConfirmationConfirm = async (selectedOption) => {
        if (moveConfirmation.step === "statusSelect") {
            if (!selectedOption) {
                return;
            }

            setMoveConfirmation((current) => ({
                ...current,
                step: "move",
                status: selectedOption,
            }));
            return;
        }

        const { campaignId, campaignName, status, employeeId } = moveConfirmation;

        handleMoveConfirmationClose();

        if (!campaignId || !status) {
            return;
        }

        if (
            selectedOption === "unallocated" ||
            selectedOption === "reallocated" ||
            selectedOption === "inactive" ||
            selectedOption === "reassignCurrent"
        ) {
            let toStatus;
            if (selectedOption === "unallocated") toStatus = "UNALLOCATED";
            else if (selectedOption === "reallocated" || selectedOption === "reassignCurrent") toStatus = "ACTIVE";
            else if (selectedOption === "inactive") toStatus = "INACTIVE";

            try {
                await campaignService.updateLeadStatus({
                    campaignId,
                    employeeId,
                    fromStatus: toMoveFromStatus(status),
                    toStatus,
                });
                if (onActionSuccess) {
                    onActionSuccess();
                }
                setLocalRefresh((prev) => prev + 1);
            } catch (error) {
                console.error("Failed to update lead status", error);
            }
        } else if (
            selectedOption === "anotherUser" ||
            selectedOption === "reassignAnother"
        ) {
            navigate(ROUTES.assignLeads, {
                state: {
                    campaignId,
                    campaignName: selectedCampaignName || campaignName,
                    isReassign: true,
                    action: selectedOption,
                    status,
                    employeeId,
                },
            });
        }
    };

    useEffect(() => {
        if (
            hasCompletedInitialLoad
            || isDashboardStatsLoading
            || isCampaignListLoading
        ) {
            return;
        }

        setHasCompletedInitialLoad(true);
    }, [hasCompletedInitialLoad, isDashboardStatsLoading, isCampaignListLoading]);

    // Fresh Dashboard land: keep the shell empty so only the global page loader is visible.
    if (!hasCompletedInitialLoad) {
        return null;
    }

    return (<Box component="section" sx={{ width: "100%", margin: "0 auto", maxWidth: "100%", px: { xs: 2, sm: 3, md: 4 }, pt: { xs: 1.5, sm: 2, md: 2.5 }, pb: { xs: 2, sm: 3, md: 4 } }}>
      <Stack spacing={2.5}>
        <Card elevation={0} sx={dashboardSectionCardSx}>
          <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ xs: "flex-start", md: "center" }} justifyContent={isUserDashboard ? "flex-end" : "space-between"}>
                {!isUserDashboard && (
                  <>
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      onClick={handleCampaignMenuOpen}
                      role="button"
                      aria-haspopup="menu"
                      aria-expanded={openCampaignMenu ? "true" : undefined}
                      sx={{ cursor: "pointer", userSelect: "none" }}
                    >
                      <Typography variant="body1" color="text.primary">
                        {selectedCampaignName}
                      </Typography>
                      <ArrowDropDownIcon sx={{ color: "text.secondary" }}/>
                    </Stack>
                    <Menu
                      anchorEl={campaignMenuAnchorEl}
                      open={openCampaignMenu}
                      onClose={handleCampaignMenuClose}
                      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                      transformOrigin={{ vertical: "top", horizontal: "left" }}
                      slotProps={{ paper: { sx: { maxHeight: 320, minWidth: 200 } } }}
                    >
                      <MenuItem
                        selected={selectedCampaignName === "All campaign"}
                        onClick={() => handleCampaignMenuSelect("All campaign")}
                      >
                        All campaign
                      </MenuItem>
                      {allCampaigns.map((campaign) => (
                        <MenuItem
                          key={campaign.id}
                          selected={selectedCampaignName === campaign.name}
                          onClick={() => handleCampaignMenuSelect(campaign.name, campaign.id)}
                        >
                          {campaign.name}
                        </MenuItem>
                      ))}
                    </Menu>
                  </>
                )}
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                  <Button
                    aria-describedby={calendarId}
                    data-tour="dashboard-date-range"
                    onClick={handleCalendarClick}
                    variant="outlined" startIcon={<CalendarTodayOutlinedIcon sx={{ fontSize: 16 }}/>} sx={{
            textTransform: "none",
            borderColor: "rgba(34,43,69,0.12)",
            color: "text.primary",
            borderRadius: 2,
            fontSize: 12,
            minHeight: 28,
            px: 1.25,
            py: 0.5,
        }}>
                    {appliedDateRange?.preset === "Custom range"
                      ? formatCampaignPerformanceRangeLabel(appliedDateRange)
                      : (appliedDateRange?.preset || "This month till day")}
                  </Button>
                  <Popover
                    id={calendarId}
                    open={openCalendar}
                    anchorEl={anchorEl}
                    onClose={handleCalendarClose}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    transformOrigin={{
                      vertical: "top",
                      horizontal: "left",
                    }}
                    sx={{ mt: 1 }}
                  >
                    <CalendarPopover
                      key={
                        openCalendar
                          ? `calendar-${appliedDateRange?.preset}-${appliedDateRange?.startDate}-${appliedDateRange?.endDate}`
                          : "calendar-closed"
                      }
                      initialState={{
                        dateRange: {
                          start: appliedDateRange?.startDate
                            ? dayjs(appliedDateRange.startDate)
                            : null,
                          end: appliedDateRange?.endDate
                            ? dayjs(appliedDateRange.endDate)
                            : null,
                        },
                        currentMonth: appliedDateRange?.startDate
                          ? dayjs(appliedDateRange.startDate)
                          : dayjs(),
                        activePreset:
                          appliedDateRange?.preset === "Month till day"
                            ? "This Month till day"
                            : (appliedDateRange?.preset || "Custom range"),
                      }}
                      onStateChange={handleCalendarStateChange}
                      onCancel={handleCalendarClose}
                      onApply={handleDateApply}
                    />
                  </Popover>
                  {isUserDashboard ? (
                    <Button
                      type="button"
                      variant="contained"
                      startIcon={<PhoneIcon sx={{ fontSize: 16 }} />}
                      disabled={!canStartCalling}
                      onClick={() => navigate(ROUTES.execution || "/execution")}
                      sx={{
                        textTransform: "none",
                        backgroundColor: "brand.main",
                        borderRadius: 2,
                        fontSize: 12,
                        minHeight: 28,
                        px: 1.5,
                        py: 0.5,
                        boxShadow: "none",
                        "&:hover": {
                          backgroundColor: "brand.main",
                          boxShadow: "none",
                        },
                        "&.Mui-disabled": { backgroundColor: "action.disabledBackground" },
                      }}
                    >
                      Start calling
                    </Button>
                  ) : (
                    <Tooltip
                      title={
                        isAllCampaigns
                          ? !canAddCampaign
                            ? "You do not have permission to add campaigns"
                            : ""
                          : !canEditCampaign
                          ? "You do not have permission to upload leads"
                          : ""
                      }
                    >
                      <span>
                        <Button
                          type="button"
                          variant="contained"
                          data-tour="dashboard-add-campaign"
                          disabled={isAllCampaigns ? !canAddCampaign : !canEditCampaign}
                          endIcon={<AddIcon sx={{ fontSize: 16 }} />}
                          onClick={() => {
                            if (isAllCampaigns) {
                              if (!canAddCampaign) return;
                              onOpenCreateCampaign?.();
                            } else {
                              if (!canEditCampaign) return;
                              onOpenUploadLeads?.(selectedCampaignId);
                            }
                          }}
                          sx={{
                            textTransform: "none",
                            backgroundColor: "brand.main",
                            borderRadius: 2,
                            fontSize: 12,
                            minHeight: 28,
                            px: 1.25,
                            py: 0.5,
                            boxShadow: "none",
                            "&:hover": {
                              backgroundColor: "brand.main",
                              boxShadow: "none",
                            },
                          }}
                        >
                          {isAllCampaigns ? "Add new campaign" : "Add new leads"}
                        </Button>
                      </span>
                    </Tooltip>

                  )}
                </Stack>
              </Stack>
              <Divider />
              {dashboardStatsError ? (
                <Typography variant="body2" color="error">
                  {dashboardStatsError}
                </Typography>
              ) : null}
              {isDashboardStatsLoading && !dashboardStats ? (
                <Loading label="Loading dashboard statistics..." />
              ) : (
              <Box
                data-tour="dashboard-cards"
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: `repeat(${Math.min(summaryCards.length, 2)}, minmax(0, 1fr))`,
                    md: `repeat(${Math.min(summaryCards.length, 3)}, minmax(0, 1fr))`,
                    lg: `repeat(${summaryCards.length}, minmax(0, 1fr))`,
                  },
                  gap: 2,
                  width: "100%",
                }}
              >
                {summaryCards.map((card) => {
            const content = (<Card className="summaryCard" elevation={0} sx={{
                    height: "100%",
                    borderRadius: 2.5,
                    border: "1px solid rgba(34,43,69,0.2)",
                    transition: "background-color 0.2s ease",
                    backgroundColor: selectedCard === card.label ? "#F2994A0F" : "#FFFFFF",
                }}>
                      <CardContent sx={{
                    p: 1.5,
                    "&:last-child": { pb: 1.5 },
                    height: "100%",
                }}>
                        <Box sx={{
                    display: "grid",
                    gridTemplateColumns: "auto 1fr",
                    columnGap: 1.75,
                    rowGap: 1,
                    alignItems: "start",
                    minHeight: 110,
                    pt: 1.25,
                    boxSizing: "border-box",
                }}>
                            <Box className="summaryCardIconCircle" sx={{
                    width: 40,
                    height: 40,
                    gridColumn: 1,
                    gridRow: 1,
                    mt: 0.75,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "50%",
                    transition: "background-color 0.2s ease, border-color 0.2s ease",
                    backgroundColor: selectedCard === card.label ? "#FFFFFF" : "#F2994A33",
                    border: selectedCard === card.label
                        ? "1px solid rgba(34,43,69,0.2)"
                        : "1px solid transparent",
                }}>
                              {card.icon}
                            </Box>
                            <Stack spacing={0} sx={{ gridColumn: 2, gridRow: 1, alignSelf: "start", minWidth: 0 }}>
                              <Typography variant="h6" sx={{
                    fontSize: 22,
                    lineHeight: 1.1,
                    fontWeight: 600,
                    color: "text.primary",
                    display: "block",
                }}>
                                {card.value}
                              </Typography>
                              <Typography variant="body2" sx={{
                    color: "rgba(0,0,0,0.5)",
                    display: "block",
                    mt: 2,
                }}>
                                {card.label}
                              </Typography>
                            </Stack>
                          {card.percent ? (<Chip label={card.percent} size="small" sx={{
                        gridColumn: 1,
                        gridRow: 2,
                        justifySelf: "start",
                        height: 20,
                        backgroundColor: "#F0F2F3",
                        color: "text.primary",
                        borderRadius: 1.25,
                        "& .MuiChip-label": {
                            px: 0.75,
                            fontSize: 10,
                            fontWeight: 400,
                        },
                    }}/>) : null}
                        </Box>
                      </CardContent>
                    </Card>);
            return (<Box key={card.label} onClick={() => handleSelectCard(card.label)} sx={{
                    minWidth: 0,
                    cursor: "pointer",
                    "&:hover .summaryCard": { backgroundColor: "#F2994A0F" },
                    "&:hover .summaryCardIconCircle": { backgroundColor: "#FFFFFF" },
                }}>
                      {content}
                    </Box>);
        })}
              </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: isAllCampaigns ? "repeat(2, minmax(0, 1fr))" : "1fr",
            },
            gap: 2.5,
            width: "100%",
            alignItems: "stretch",
          }}
        >
          <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
            <Card elevation={0} sx={{
            ...dashboardSectionCardSx,
            flex: 1,
            display: "flex",
            flexDirection: "column",
            height: "100%",
        }}>
              <CardContent sx={{
            p: 2.5,
            "&:last-child": { pb: 2.5 },
            flex: 1,
            display: "flex",
            flexDirection: "column",
        }}>
                <Box sx={chartPanelLayoutSx} data-tour="dashboard-trend-chart">
                  <Box sx={{ width: "100%" }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, color: "#111827" }}>
                      {selectedCampaignName}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.35)" }}>
                      {campaignPerformanceSubtitle}
                    </Typography>
                  </Box>
                  <Box sx={{ ...chartGraphRowSx, overflowX: "auto" }}>
                    <Box sx={{ width: "100%", minWidth: 280 }}>
                      <Box sx={{
            display: "grid",
            gridTemplateColumns: "28px 1fr",
            columnGap: 0.75,
            width: "100%",
            alignItems: "start",
        }}>
                        <Box sx={{ position: "relative", height: lineChartViewHeight }}>
                          {yAxisLabels.map((label, index) => (<Typography key={`y-axis-${index}`} variant="caption" sx={{
                position: "absolute",
                right: 0,
                top: `${(getLineChartGridY(index, yAxisLabels.length) / lineChartViewHeight) * 100}%`,
                transform: "translateY(-50%)",
                color: "#8A94A6",
                fontSize: 11,
                lineHeight: 1,
            }}>
                              {label}
                            </Typography>))}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Box sx={{
                position: "relative",
                width: "100%",
                height: lineChartViewHeight,
            }} onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }} onMouseLeave={() => {
                setHoveredSeries(null);
                setMousePos(null);
            }}>
                            <svg width="100%" height="100%" viewBox={`0 -1 ${lineChartPlotWidth} ${lineChartViewHeight + 1}`} preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
                              {yAxisLabels.map((label, index) => {
                const y = getLineChartGridY(index, yAxisLabels.length);
                return (<line key={`grid-${index}`} x1="0" y1={y} x2={lineChartPlotWidth} y2={y} stroke="#C4C9D4" strokeWidth="1" strokeDasharray="4 4"/>);
            })}
                              {getLineChartSeriesRenderOrder(selectedCard, hoveredSeries, lineSeries).map((series) => {
                                const isHighlighted = hoveredSeries === series.label || (selectedCard !== "All" && selectedCard === series.label);
                                return (<polyline key={series.label} fill="none" stroke={getLineChartStrokeColor(selectedCard, hoveredSeries, series)} strokeWidth={isHighlighted ? "3" : "2"} vectorEffect="non-scaling-stroke" points={series.points} strokeLinecap="round" strokeLinejoin="round" onMouseEnter={() => setHoveredSeries(series.label)} onMouseLeave={() => { setHoveredSeries(null); setMousePos(null); }} style={{ cursor: "pointer", transition: "stroke 0.2s, stroke-width 0.2s" }}/>);
                              })}
                            </svg>
                            {hoveredSeries && mousePos && (
                              <Box sx={{
                                position: "absolute",
                                left: mousePos.x,
                                top: mousePos.y - 35,
                                backgroundColor: "#111827",
                                color: "common.white",
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                                pointerEvents: "none",
                                fontSize: 12,
                                fontWeight: 500,
                                whiteSpace: "nowrap",
                                transform: "translateX(-50%)",
                                boxShadow: "0px 2px 4px rgba(0,0,0,0.25)",
                                zIndex: 10
                              }}>
                                {hoveredSeries}
                              </Box>
                            )}
                          </Box>
                          <Box sx={{
                display: "grid",
                gridTemplateColumns: `repeat(${Math.max(xAxisLabels.length, 1)}, minmax(0, 1fr))`,
                mt: 1,
                width: "100%",
            }}>
                            {xAxisLabels.map((label, index) => (<Typography key={`x-axis-${index}`} variant="caption" sx={{ color: "#8A94A6", textAlign: "center", fontSize: 11 }}>
                                {label}
                              </Typography>))}
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                  <ChartLegendRow items={chartLegend}/>
                </Box>
              </CardContent>
            </Card>
          </Box>
          {isAllCampaigns ? (
          <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
            <Card elevation={0} sx={{
            ...dashboardSectionCardSx,
            flex: 1,
            display: "flex",
            flexDirection: "column",
            height: "100%",
        }}>
              <CardContent sx={{
            p: 2.5,
            "&:last-child": { pb: 2.5 },
            flex: 1,
            display: "flex",
            flexDirection: "column",
        }}>
                <Box sx={chartPanelLayoutSx}>
                  <Box sx={{ width: "100%" }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, color: "#111827" }}>
                      Campaign list
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.35)" }}>
                      Sales breakdown by marketing channel
                    </Typography>
                  </Box>
                  <Box sx={{
            ...chartGraphRowSx,
            alignItems: "center",
            justifyContent: "center",
        }}>
                    <Box sx={{
            width: 200,
            height: 200,
            borderRadius: "50%",
            background: donutConic,
            boxShadow: "0px 4px 14px rgba(0, 0, 0, 0.18)",
            position: "relative",
            flexShrink: 0,
        }}>
                      <Box sx={{
            position: "absolute",
            inset: 45,
            borderRadius: "50%",
            backgroundColor: "#FFFFFF",
            boxShadow: "inset 0px 2px 6px rgba(0, 0, 0, 0.18)",
        }}/>
                    </Box>
                  </Box>
                  <CampaignListDonutLegend items={donutLegend}/>
                </Box>
              </CardContent>
            </Card>
          </Box>
          ) : null}
        </Box>
        <Card elevation={0} sx={dashboardSectionCardSx}>
          <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
            <Stack spacing={2}>
              <Stack spacing={1.5}>
                <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ xs: "flex-start", md: "center" }} justifyContent="space-between">
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            backgroundColor: "rgba(242,153,74,0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
        }}>
                      {selectedCardIcon}
                    </Box>
                    <Typography variant="body1" color="text.primary" data-tour="dashboard-campaign-list">
                      {campaignListTitle}
                    </Typography>
                  </Stack>
                  <Tooltip title={!canViewCampaign ? "You do not have permission to view campaigns" : ""}>
                  <span>
                  <Button
                    variant="outlined"
                    disabled={!canViewCampaign}
                    endIcon={<KeyboardArrowRightIcon sx={{ fontSize: 16 }}/>}
                    sx={campaignListActionButtonSx}
                    onClick={() => {
                      if (!canViewCampaign) return;
                      if (isSingleCampaignAllocationView) {
                        if (selectedCampaignId) onOpenCampaignDetails?.(selectedCampaignId);
                        return;
                      }
                      const route = campaignListViewAllRoutes[selectedCard];
                      if (route) {
                        navigate(route, {
                          state: {
                            campaignId: selectedCampaignId,
                            campaignName: selectedCampaignName,
                            leadStatus: selectedCard === "All" ? undefined : selectedCard,
                          }
                        });
                      }
                    }}
                  >
                    {isSingleCampaignAllocationView ? "View campaign details" : campaignListViewAllLabels[selectedCard]}
                  </Button>
                  </span>
                  </Tooltip>
                </Stack>
                <Divider />
              </Stack>
              {selectedCard === "All" ? (
              <Box sx={{ width: "100%", overflowX: "auto" }}>
                {isCampaignListLoading ? <Loading label="Loading campaigns..." /> : null}
                {!isCampaignListLoading && campaignListError ? (
                  <Typography variant="body2" color="error" sx={{ py: 2, textAlign: "center", width: "100%" }}>
                    {campaignListError}
                  </Typography>
                ) : null}
                {!isCampaignListLoading && !campaignListError ? (
                <Box sx={{ width: "100%", minWidth: campaignTableMinWidth }}>
                  <Box sx={{
            display: "grid",
            gridTemplateColumns: campaignTableColumns,
            width: "100%",
            border: "1px solid rgba(34,43,69,0.1)",
            borderBottom: "none",
            backgroundColor: "#FFFFFF",
        }}>
                    {allStatusColumns.map((column) => (<Box key={column.key} sx={{
                minHeight: 52,
                minWidth: 0,
                px: 2,
                py: 2,
                backgroundColor: "#F8FAFC",
                borderRight: "1px solid rgba(34,43,69,0.1)",
                borderBottom: "1px solid rgba(34,43,69,0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: column.key === "converted"
                    ? "flex-start"
                    : "space-between",
                "&:last-child": {
                    borderRight: "none",
                },
            }}>
                        <Typography variant="subtitle2" sx={{
                color: "#212B36",
                fontWeight: 600,
                fontSize: 14,
            }}>
                          {column.label}
                        </Typography>
                        {column.key !== "converted" &&
                column.key !== "addLeads" ? (<IconButton size="small" sx={{ ml: 1 }}>
                            <MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }}/>
                          </IconButton>) : null}
                        {column.key === "addLeads" ? (<IconButton size="small" sx={{ ml: 1 }}>
                            <MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }}/>
                          </IconButton>) : null}
                      </Box>))}
                    {isSingleCampaignAllocationView && paginatedCampaigns.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{
                          gridColumn: "1 / -1",
                          py: 2,
                          textAlign: "center",
                          borderBottom: "1px solid rgba(34,43,69,0.1)",
                      }}>
                        No leads for this campaign in the selected period.
                      </Typography>
                    ) : null}
                    {(isSingleCampaignAllocationView && paginatedCampaigns.length === 0 ? [] : paginatedCampaigns.length > 0 ? paginatedCampaigns : [{
                        isMockEmptyRow: true,
                        "Campaign ID": 'new_campaign_row',
                        "Campaign Name": 'Add new campaign',
                        "All": 0,
                        "Unallocated": 0,
                        "Active": 0,
                        "Converted": 0,
                        "Void": 0,
                        "Inactive": 0,
                    }]).map((row, index) => {
                      const { name, meta } = getRowPrimaryData(row);
                      const rowKey = row["Campaign ID"] || row["Employee ID"] || index;
                      
                      return (
                      <Box key={rowKey} sx={{ display: "contents" }}>
                        <Box sx={{
                            px: 2,
                            py: 1.25,
                            borderRight: "1px solid rgba(34,43,69,0.1)",
                            borderBottom: "1px solid rgba(34,43,69,0.1)",
                            display: "flex",
                            alignItems: "center",
                            minHeight: 52,
                            minWidth: 0,
                        }}>
                          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                            <Typography
                              component="a"
                              href="#"
                              onClick={(event) => {
                                event.preventDefault();
                                if (row.isMockEmptyRow) {
                                  if (!canAddCampaign) return;
                                  onOpenCreateCampaign?.();
                                } else if (row["Campaign ID"] && canViewCampaign) {
                                  handleCampaignNameClick(event, row["Campaign ID"]);
                                }
                              }}
                              sx={{
                                fontSize: 14,
                                fontWeight: 600,
                                lineHeight: "14px",
                                color: row.isMockEmptyRow && !canAddCampaign ? "#8A8A8A" : "#111111",
                                textDecoration: (row.isMockEmptyRow ? canAddCampaign : canViewCampaign && row["Campaign ID"]) ? "underline" : "none",
                                cursor: (row.isMockEmptyRow ? canAddCampaign : canViewCampaign && row["Campaign ID"]) ? "pointer" : "default",
                              }}
                            >
                              {row.isMockEmptyRow ? "Add new campaign" : name}
                            </Typography>
                            <Typography sx={{
                                fontSize: 8,
                                color: "#8A8A8A",
                                lineHeight: "14px",
                            }}>
                              {row.isMockEmptyRow || isSingleCampaignAllocationView ? "" : meta}
                            </Typography>
                          </Stack>
                        </Box>
                        
                        {columns.filter(col => col.key !== "name" && col.key !== "addLeads").map(col => {
                          const valKey = getAllStatusMetricFieldKey(col.key, row);
                          const metric = formatCampaignListMetric(row[valKey]);
                          const showChip = col.key !== "all" && metric.showPercent;
                          const metricRoute = campaignListViewAllRoutes[campaignMetricColumnToCard[col.key]];
                          
                          return (
                            <Box key={col.key} sx={{
                                px: 2,
                                py: 1.25,
                                borderRight: "1px solid rgba(34,43,69,0.1)",
                                borderBottom: "1px solid rgba(34,43,69,0.1)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: showChip ? "space-between" : "flex-start",
                                minHeight: 52,
                                gap: 1,
                                minWidth: 0,
                            }}>
                              {metric.display !== "-" && metricRoute && !row.isMockEmptyRow && canViewCampaign ? (
                                <Typography
                                  component={RouterLink}
                                  to={metricRoute}
                                  state={{
                                    campaignId: row["Campaign ID"] || selectedCampaignId,
                                    campaignName: row["Campaign ID"] ? name : selectedCampaignName,
                                    leadStatus: campaignMetricColumnToCard[col.key],
                                    employeeId: row["Employee ID"],
                                    employeeName: row["Employee Name"],
                                    hideSelection: true,
                                  }}
                                  sx={{
                                    fontSize: 14,
                                    color: "#1976D2",
                                    textDecoration: "underline",
                                  }}
                                >
                                  {metric.display}
                                </Typography>
                              ) : (
                                <Typography sx={{ fontSize: 14, color: "#1976D2" }}>
                                  {metric.display}
                                </Typography>
                              )}
                              {showChip ? (
                                <Chip label={calculatePercentage(row[valKey], row["All"])} size="small" sx={{
                                    height: 20,
                                    backgroundColor: "#F0F2F3",
                                    color: "text.primary",
                                    borderRadius: 1.25,
                                    "& .MuiChip-label": { px: 0.75, fontSize: 10 },
                                }}/>
                              ) : null}
                            </Box>
                          );
                        })}

                        <Box sx={{
                            px: 2,
                            py: 0.75,
                            borderBottom: "1px solid rgba(34,43,69,0.1)",
                            display: "flex",
                            alignItems: "center",
                            minHeight: 52,
                            minWidth: 0,
                        }}>
                          {(() => {
                            const isUnallocatedRow =
                              typeof name === "string" &&
                              (name.toLowerCase().includes("unallocated") ||
                                name.toLowerCase().includes("un-allocated"));
                            const actionLabel = isAllCampaigns ? "Upload File" : isUnallocatedRow ? "Allocate" : "Move";
                            // Upload File -> campaign-edit
                            // Allocate -> assignleads-view (assigning is checked on the lead list)
                            // Move (lead status change / reassign) -> campaign-edit and assignleads-edit
                            const isActionAllowed = isAllCampaigns
                              ? canEditCampaign
                              : isUnallocatedRow
                                ? canOpenAssignLeads
                                : canEditCampaign && canAssignLeads;
                            const handleClick = () => {
                              if (!isActionAllowed) return;
                              if (isAllCampaigns) {
                                handleUploadLeadsClick(row["Campaign ID"]);
                              } else if (isUnallocatedRow) {
                                handleAssignLeadsClick(row["Campaign ID"] || selectedCampaignId, row["Campaign Name"] || selectedCampaignName || name);
                              } else {
                                handleMoveClick(row["Campaign ID"] || selectedCampaignId, name, row["Employee ID"], row);
                              }
                            };
                            const isDisabled = row.isMockEmptyRow || !isActionAllowed;
                            return (
                              <Tooltip title={!row.isMockEmptyRow && !isActionAllowed ? "You do not have permission to perform this action" : ""}>
                                <span>
                                  <Button
                                    variant="text"
                                    disabled={isDisabled}
                                    startIcon={<AddCircleIcon sx={{ color: isDisabled ? "#C4C4C4" : "brand.main", fontSize: 18 }}/>}
                                    onClick={handleClick}
                                    sx={{
                                        textTransform: "none",
                                        color: isDisabled ? "#C4C4C4" : "brand.main",
                                        fontWeight: 600,
                                        fontSize: 14,
                                        letterSpacing: "0.5px",
                                        minHeight: 40,
                                        px: 1,
                                        "&.Mui-disabled": { color: "#C4C4C4" }
                                    }}
                                  >
                                    {actionLabel}
                                  </Button>
                                </span>
                              </Tooltip>
                            );
                          })()}
                        </Box>
                      </Box>
                      );
                    })}
                  </Box>
                </Box>
                ) : null}
              </Box>
              ) : (
              <Box sx={{ width: "100%", overflowX: "auto" }}>
                <Box sx={{ width: "100%", minWidth: filteredTableMinWidth }}>
                  <Box sx={{
                      display: "grid",
                      gridTemplateColumns: filteredTableColumns,
                      width: "100%",
                      border: "1px solid rgba(34,43,69,0.1)",
                      borderBottom: "none",
                      backgroundColor: "#FFFFFF",
                  }}>
                    {filteredColumns.map((column) => (
                      <Box key={column.key} sx={{
                          minHeight: 52,
                          minWidth: 0,
                          px: 2,
                          py: 2,
                          backgroundColor: "#F8FAFC",
                          borderRight: "1px solid rgba(34,43,69,0.1)",
                          borderBottom: "1px solid rgba(34,43,69,0.1)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          "&:last-child": { borderRight: "none" },
                      }}>
                        <Typography variant="subtitle2" sx={{ color: "#212B36", fontWeight: 600, fontSize: 14 }}>
                          {column.label}
                        </Typography>
                        <IconButton size="small" sx={{ ml: 1 }}>
                          <MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }}/>
                        </IconButton>
                      </Box>
                    ))}

                    {paginatedCampaigns.map((row, index) => {
                      const { name, meta } = getRowPrimaryData(row);
                      const rowKey = row["Campaign ID"] || row["Employee ID"] || index;
                      
                      return (
                      <Box key={rowKey} sx={{ display: "contents" }}>
                        {filteredColumns.map((column) => {
                          if (column.type === "name") {
                            return (
                              <Box key={column.key} sx={{
                                  px: 2,
                                  py: 1.25,
                                  borderRight: "1px solid rgba(34,43,69,0.1)",
                                  borderBottom: "1px solid rgba(34,43,69,0.1)",
                                  display: "flex",
                                  alignItems: "center",
                                  minHeight: 52,
                                  minWidth: 0,
                              }}>
                                <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                                  <Typography component={RouterLink} to="#" sx={{
                                      fontSize: 14,
                                      fontWeight: 600,
                                      lineHeight: "14px",
                                      color: "#111111",
                                      textDecoration: "underline",
                                  }}>
                                    {name}
                                  </Typography>
                                  <Typography sx={{ fontSize: 8, color: "#8A8A8A", lineHeight: "14px" }}>
                                    {meta}
                                  </Typography>
                                </Stack>
                              </Box>
                            );
                          }
                          if (column.type === "metric") {
                            const fieldKey = column.dataKey ?? column.label;
                            const metric = formatCampaignListMetric(row[fieldKey]);
                            const showChip = column.showPercent && metric.showPercent;
                            const metricRoute = campaignListViewAllRoutes[selectedCard];

                            return (
                              <Box key={column.key} sx={{
                                  px: 2,
                                  py: 1.25,
                                  borderRight: "1px solid rgba(34,43,69,0.1)",
                                  borderBottom: "1px solid rgba(34,43,69,0.1)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: showChip ? "space-between" : "flex-start",
                                  minHeight: 52,
                                  gap: 1,
                                  minWidth: 0,
                              }}>
                                {metric.display !== "-" && metricRoute && canViewCampaign ? (
                                  <Typography
                                    component={RouterLink}
                                    to={metricRoute}
                                    state={{
                                      campaignId: row["Campaign ID"] || selectedCampaignId,
                                      campaignName: row["Campaign ID"] ? name : selectedCampaignName,
                                      leadStatus: selectedCard,
                                      employeeId: row["Employee ID"],
                                      employeeName: row["Employee Name"],
                                      hideSelection: true,
                                    }}
                                    sx={{
                                      fontSize: 14,
                                      color: "#1976D2",
                                      textDecoration: "underline",
                                    }}
                                  >
                                    {metric.display}
                                  </Typography>
                                ) : (
                                  <Typography sx={{ fontSize: 14, color: "#1976D2" }}>
                                    {metric.display}
                                  </Typography>
                                )}
                                {showChip ? (
                                  <Chip label={calculatePercentage(row[fieldKey], row["All"])} size="small" sx={{
                                      height: 20,
                                      backgroundColor: "#F0F2F3",
                                      color: "text.primary",
                                      borderRadius: 1.25,
                                      "& .MuiChip-label": { px: 0.75, fontSize: 10 },
                                  }}/>
                                ) : null}
                              </Box>
                            );
                          }
                          const primaryMetricKey = filteredView.metricColumns[0]?.dataKey;
                          const primaryMetricValue = primaryMetricKey ? row[primaryMetricKey] : 0;
                          const actionLabel = filteredView.editActionLabel;
                          // Assign opens the assign-leads flow (view is enough; assigning is checked there).
                          // Move / Allocate open the move popup (lead status change / reassign).
                          const hasActionPermission =
                            actionLabel === "Assign"
                              ? canOpenAssignLeads
                              : canEditCampaign && canAssignLeads;
                          const isActionDisabled = toMetricNumber(primaryMetricValue) === 0 || !hasActionPermission;
                          const isActionable = !isActionDisabled && (actionLabel === "Assign" || actionLabel === "Move" || actionLabel === "Allocate");

                          return (
                            <Tooltip
                              key={column.key}
                              title={toMetricNumber(primaryMetricValue) !== 0 && !hasActionPermission ? "You do not have permission to perform this action" : ""}
                            >
                            <Box
                              role={isActionable ? "button" : undefined}
                              tabIndex={isActionable ? 0 : undefined}
                              onClick={() => {
                                if (!isActionable) return;
                                const resolvedCampaignId = row["Campaign ID"] || selectedCampaignId;
                                const resolvedCampaignName =
                                  row["Campaign Name"] || selectedCampaignName || name;
                                if (actionLabel === "Assign") {
                                  handleAssignLeadsClick(resolvedCampaignId, resolvedCampaignName);
                                } else if (actionLabel === "Move" || actionLabel === "Allocate") {
                                  handleMoveClick(resolvedCampaignId, resolvedCampaignName, row["Employee ID"], row);
                                }
                              }}
                              onKeyDown={(event) => {
                                if (isActionable && (event.key === "Enter" || event.key === " ")) {
                                  event.preventDefault();
                                  const resolvedCampaignId = row["Campaign ID"] || selectedCampaignId;
                                  const resolvedCampaignName =
                                    row["Campaign Name"] || selectedCampaignName || name;
                                  if (actionLabel === "Assign") {
                                    handleAssignLeadsClick(resolvedCampaignId, resolvedCampaignName);
                                  } else if (actionLabel === "Move" || actionLabel === "Allocate") {
                                    handleMoveClick(resolvedCampaignId, resolvedCampaignName, row["Employee ID"], row);
                                  }
                                }
                              }}
                              sx={{
                                px: 2,
                                py: 1.25,
                                borderBottom: "1px solid rgba(34,43,69,0.1)",
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                                minHeight: 52,
                                minWidth: 0,
                                cursor: isActionable ? "pointer" : "default",
                                opacity: isActionDisabled ? 0.5 : 1,
                            }}
                            >
                              <Box sx={{
                                  width: 16,
                                  height: 16,
                                  borderRadius: "50%",
                                  backgroundColor: isActionDisabled ? "#9E9E9E" : "brand.main",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                              }}>
                                <EditIcon sx={{ fontSize: 10, color: "common.white" }}/>
                              </Box>
                              <Typography sx={{ fontSize: 14, fontWeight: 600, color: isActionDisabled ? "#9E9E9E" : "brand.main", letterSpacing: "0.5px" }}>
                                {actionLabel}
                              </Typography>
                            </Box>
                            </Tooltip>
                          );
                        })}
                      </Box>
                      );
                    })}
                  </Box>
                </Box>
              </Box>
              )}
              {dashboardListData.totalElements > 0 && (
                <Box sx={{ width: "100%", mt: 2 }}>
                  <CampaignListPaginationSection
                    totalItems={dashboardListData.totalElements}
                    itemsPerPage={itemsPerPage}
                    currentPage={currentPage}
                    onPageChange={handlePageChange}
                  />
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
      <ConfirmationModal
        open={assignConfirmation.open}
        onClose={handleAssignConfirmationClose}
        onConfirm={handleAssignConfirmationConfirm}
      />
      <ConfirmationModal
        open={moveConfirmation.open}
        status={moveConfirmation.step === "move" ? moveConfirmation.status : undefined}
        title={
          moveConfirmation.step === "statusSelect"
            ? "Please select a status to proceed"
            : undefined
        }
        message={
          moveConfirmation.step === "statusSelect"
            ? `The following employee ${moveConfirmation.employeeName || "Unknown"} contains leads with multiple status`
            : undefined
        }
        options={
          moveConfirmation.step === "statusSelect"
            ? moveConfirmation.availableStatuses.map((statusLabel) => ({
                value: statusLabel,
                label: statusLabel,
              }))
            : undefined
        }
        onClose={handleMoveConfirmationClose}
        onConfirm={handleMoveConfirmationConfirm}
      />
    </Box>);
};
