import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import SearchIcon from "@mui/icons-material/Search";
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Popover,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import { CalendarPopover } from "../../../components/shared/CalendorPopover";
import { CampaignListPaginationSection } from "../../CampaignList/All/CampaignListPaginationSection";
import { branchService } from "../../../services/branch/branchService";
import { ROUTES } from "../../../utils/constants";
import { hasPermission } from "../../../utils/permissionUtils";

const BRANCH_COLUMNS = [
  { key: "branchCode", label: "Branch code", type: "name" },
  { key: "branchName", label: "Branch name" },
  { key: "aro", label: "ARO" },
  { key: "createdDate", label: "Created date" },
  { key: "cluster", label: "Cluster" },
  { key: "zone", label: "Zone" },
  { key: "state", label: "State" },
];

const BRANCH_TABLE_COLUMNS = "minmax(160px, 1.4fr) repeat(6, minmax(110px, 1fr))";
const CELL_BORDER = "1px solid rgba(34,43,69,0.1)";

const FILTER_CONTROL_HEIGHT = 36;
const FILTER_CONTROL_SHADOW = "0px 2px 6px 0px rgba(0,0,0,0.2)";
const FILTER_TEXT_SIZE = "13px";
const FILTER_OUTLINE_SX = {
  "& .MuiOutlinedInput-notchedOutline": { top: 0, border: "none" },
  "& .MuiOutlinedInput-root": { backgroundColor: "common.white" },
};

const headerCellSx = {
  minHeight: 52,
  minWidth: 0,
  px: 2,
  py: 2,
  backgroundColor: "#F8FAFC",
  borderRight: CELL_BORDER,
  borderBottom: CELL_BORDER,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  "&:last-child": { borderRight: "none" },
};

const bodyCellSx = {
  px: 2,
  py: 1.25,
  borderRight: CELL_BORDER,
  borderBottom: CELL_BORDER,
  display: "flex",
  alignItems: "center",
  minHeight: 52,
  minWidth: 0,
  "&:last-child": { borderRight: "none" },
};

const displayValue = (value) => (value ? value : "-");

const formatDateRangeLabel = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return "";
  }

  return `${dayjs(startDate).format("DD MMM YYYY")} to ${dayjs(endDate).format("DD MMM YYYY")}`;
};

const BranchListSection = () => {
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [displayDate, setDisplayDate] = useState("");
  const [calendarAnchor, setCalendarAnchor] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const canAddBranch = hasPermission("branch-add");
  const canViewBranch = hasPermission("branch-view");

  const loadBranches = useCallback(async () => {
    setError("");
    try {
      const result = await branchService.getBranches({
        page,
        size: pageSize,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: appliedSearch || undefined,
      });
      setBranches(result.rows);
      setTotal(result.total);
    } catch (loadError) {
      setError(loadError?.message || "Failed to load branches.");
      setBranches([]);
      setTotal(0);
    }
  }, [page, pageSize, startDate, endDate, appliedSearch]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const handleCalendarClose = () => {
    setCalendarAnchor(null);
  };

  const handleCalendarApply = ({ dateRange } = {}) => {
    const nextStart = dateRange?.start;
    const nextEnd = dateRange?.end;

    if (!nextStart || !nextEnd) {
      handleCalendarClose();
      return;
    }

    const nextStartDate = nextStart.format("YYYY-MM-DD");
    const nextEndDate = nextEnd.format("YYYY-MM-DD");
    setStartDate(nextStartDate);
    setEndDate(nextEndDate);
    setDisplayDate(formatDateRangeLabel(nextStartDate, nextEndDate));
    setPage(0);
    handleCalendarClose();
  };

  const handleClearDateFilter = () => {
    setStartDate("");
    setEndDate("");
    setDisplayDate("");
    setPage(0);
  };

  const handleSearchSubmit = () => {
    setAppliedSearch(searchInput.trim());
    setPage(0);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSearchSubmit();
    }
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setAppliedSearch("");
    setPage(0);
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        px: { xs: 2, md: 3 },
        py: 2,
        bgcolor: "background.default",
      }}
    >
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: 1,
          borderColor: "#f1f1f1",
          bgcolor: "common.white",
          overflow: "hidden",
          p: 2.5,
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          sx={{ pb: 2 }}
        >
          <Box>
            <Typography variant="subtitle1" fontWeight={600}>
              Branch information
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Branches - {total}
            </Typography>
          </Box>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="flex-end"
          >
            <TextField
              size="small"
              placeholder="Search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Search"
                      onClick={handleSearchSubmit}
                      edge="end"
                    >
                      <SearchIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                minWidth: { sm: 200 },
                boxShadow: FILTER_CONTROL_SHADOW,
                borderRadius: "4px",
                "& .MuiInputBase-root": { height: FILTER_CONTROL_HEIGHT },
                "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                "& .MuiInputBase-input::placeholder": { color: "text.secondary", opacity: 1 },
                ...FILTER_OUTLINE_SX,
              }}
            />
            <Button
              variant="outlined"
              size="small"
              startIcon={<CalendarTodayOutlinedIcon fontSize="small" />}
              onClick={(event) => setCalendarAnchor(event.currentTarget)}
              sx={{
                textTransform: "none",
                color: displayDate ? "text.primary" : "text.secondary",
                borderColor: "divider",
                minWidth: 200,
                height: FILTER_CONTROL_HEIGHT,
                boxShadow: FILTER_CONTROL_SHADOW,
                fontSize: FILTER_TEXT_SIZE,
              }}
            >
              {displayDate || "Select Date Range"}
            </Button>
            <Popover
              open={Boolean(calendarAnchor)}
              anchorEl={calendarAnchor}
              onClose={handleCalendarClose}
              anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
              transformOrigin={{ vertical: "top", horizontal: "left" }}
              sx={{ mt: 1 }}
            >
              <Box sx={{ maxWidth: "100%", overflowX: "auto" }}>
                <CalendarPopover
                  key={calendarAnchor ? `branch-calendar-${startDate}-${endDate}` : "branch-calendar-closed"}
                  initialState={{
                    dateRange: {
                      start: startDate ? dayjs(startDate) : null,
                      end: endDate ? dayjs(endDate) : null,
                    },
                    currentMonth: startDate ? dayjs(startDate) : dayjs(),
                    activePreset: "Custom range",
                  }}
                  onCancel={handleCalendarClose}
                  onApply={handleCalendarApply}
                />
              </Box>
            </Popover>
            <Tooltip title={!canAddBranch ? "You do not have permission to add branches" : ""}>
              <span>
                <Button
                  variant="outlined"
                  disabled={!canAddBranch}
                  endIcon={<AddIcon />}
                  onClick={() => {
                    if (!canAddBranch) return;
                    navigate(ROUTES.branchCreation);
                  }}
                  sx={{
                    textTransform: "none",
                    color: canAddBranch ? "#072e77" : "text.disabled",
                    borderColor: canAddBranch ? "#072e77" : "action.disabledBackground",
                  }}
                >
                  Add
                </Button>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        {appliedSearch || displayDate ? (
          <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap sx={{ pb: 1.5 }}>
            {appliedSearch ? (
              <Chip
                label={appliedSearch}
                size="small"
                variant="outlined"
                onDelete={handleClearSearch}
                sx={{ borderRadius: 1 }}
              />
            ) : null}
            {displayDate ? (
              <Chip
                label={displayDate}
                size="small"
                variant="outlined"
                onDelete={handleClearDateFilter}
                sx={{ borderRadius: 1 }}
              />
            ) : null}
          </Stack>
        ) : null}

        <Box sx={{ width: "100%", overflowX: "auto" }}>
          <Box sx={{ width: "100%", minWidth: 860 }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: BRANCH_TABLE_COLUMNS,
                width: "100%",
                border: CELL_BORDER,
                borderBottom: "none",
                backgroundColor: "#FFFFFF",
              }}
            >
              {BRANCH_COLUMNS.map((column) => (
                <Box key={column.key} sx={headerCellSx}>
                  <Typography
                    variant="subtitle2"
                    sx={{ color: "#212B36", fontWeight: 600, fontSize: 14 }}
                  >
                    {column.label}
                  </Typography>
                  <IconButton size="small" sx={{ ml: 1 }}>
                    <MoreVertIcon sx={{ fontSize: 16, color: "#727E84" }} />
                  </IconButton>
                </Box>
              ))}

              {branches.length === 0 ? (
                <Box sx={{ display: "contents" }}>
                  {BRANCH_COLUMNS.map((column, columnIndex) => (
                    <Box
                      key={`empty-${column.key}`}
                      sx={{
                        ...bodyCellSx,
                        justifyContent: columnIndex === 0 ? "center" : "flex-start",
                      }}
                    >
                      <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
                        {columnIndex === 0 ? "No branches available" : ""}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                branches.map((branch, index) => (
                  <Box key={branch.id ?? index} sx={{ display: "contents" }}>
                    {BRANCH_COLUMNS.map((column) => {
                      const value = displayValue(branch[column.key]);
                      const isNameColumn = column.type === "name";
                      const canOpenView = isNameColumn && Boolean(branch.id) && canViewBranch;

                      return (
                        <Box
                          key={`${branch.id}-${column.key}`}
                          onClick={() => {
                            if (canOpenView) {
                              navigate(`/branch-view/${branch.id}`);
                            }
                          }}
                          sx={{
                            ...bodyCellSx,
                            backgroundColor: index % 2 === 1 ? "#FAFBFC" : "#FFFFFF",
                            cursor: canOpenView ? "pointer" : "default",
                          }}
                        >
                          {isNameColumn ? (
                            <Typography
                              sx={{
                                fontSize: 14,
                                fontWeight: 600,
                                lineHeight: "14px",
                                color: "#111111",
                                textDecoration: "underline",
                              }}
                            >
                              {value}
                            </Typography>
                          ) : (
                            <Typography sx={{ fontSize: 14, color: "#212B36" }}>
                              {value}
                            </Typography>
                          )}
                        </Box>
                      );
                    })}
                  </Box>
                ))
              )}
            </Box>
          </Box>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          justifyContent="flex-end"
          alignItems="center"
          sx={{ pt: 2 }}
        >
          <CampaignListPaginationSection
            totalItems={total}
            itemsPerPage={pageSize}
            currentPage={page + 1}
            onPageChange={(nextPage) => setPage(nextPage - 1)}
          />
        </Stack>
      </Paper>
    </Box>
  );
};

export default BranchListSection;
