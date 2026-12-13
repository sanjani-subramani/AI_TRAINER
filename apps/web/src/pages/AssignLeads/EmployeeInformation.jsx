import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import KeyboardDoubleArrowLeft from "@mui/icons-material/KeyboardDoubleArrowLeft";
import KeyboardDoubleArrowRight from "@mui/icons-material/KeyboardDoubleArrowRight";
import Search from "@mui/icons-material/Search";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Pagination,
  PaginationItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { Modal } from "../../components/ui/Modal";
import { ConfirmationModal } from "../../components/shared/ConfirmationModal";
import { AssignLeadsContinueView } from "./AssignLeadsContinueView";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { campaignService } from "../../services/campaign/campaignService";
import { employeeService } from "../../services/employee/employeeService";
import { pageBreadcrumbBackHandler } from "../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { ROUTES } from "../../utils/constants";
import { hasPermission } from "../../utils/permissionUtils";

const PAGE_SIZE = 10;
const FILTER_CONTROL_HEIGHT = 36;
const FILTER_CONTROL_SHADOW = "0px 2px 6px 0px rgba(0,0,0,0.2)";
const FILTER_TEXT_SIZE = "13px";
const FILTER_OUTLINE_SX = {
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "#d0d5dd" },
  "& .MuiOutlinedInput-root": {
    backgroundColor: "common.white",
    height: FILTER_CONTROL_HEIGHT,
    display: "flex",
    alignItems: "center",
    paddingTop: "0 !important",
    paddingBottom: "0 !important",
  },
  "& .MuiOutlinedInput-input": {
    paddingTop: "0 !important",
    paddingBottom: "0 !important",
    height: "100%",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
  },
  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    paddingTop: "0 !important",
    paddingBottom: "0 !important",
    height: "100% !important",
  },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#98a2b3" },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#072e77" },
};
const FILTER_LABEL_SX = {
  "& .MuiInputLabel-root": {
    fontSize: FILTER_TEXT_SIZE,
    lineHeight: "1.2",
  },
  "& .MuiInputLabel-root:not(.MuiInputLabel-shrink)": {
    top: "50%",
    transform: "translate(14px, -50%) scale(1)",
  },
  "& .MuiInputLabel-shrink": {
    top: 0,
    transform: "translate(14px, -6px) scale(0.75)",
  },
};

const FILTER_CONFIG = [
  { key: "zone", label: "Zone", filterType: "ZONE" },
  { key: "subzone", label: "Subzone", filterType: "SUBZONE" },
  { key: "branch", label: "Branch", filterType: "BRANCH" },
  { key: "route", label: "Route", filterType: "ROUTE" },
];

const DEFAULT_FILTERS = {
  zone: "",
  subzone: "",
  branch: "",
  route: "",
};

const columns = [
  { key: "select", label: "Select", minWidth: 84, align: "center" },
  { key: "name", label: "Name", minWidth: 120 },
  { key: "department", label: "Department", minWidth: 120 },
  { key: "nation", label: "Nation", minWidth: 95 },
  { key: "state", label: "State", minWidth: 120 },
  { key: "zone", label: "Zone", minWidth: 120 },
  { key: "subzone", label: "Subzone", minWidth: 95 },
  { key: "branch", label: "Branch", minWidth: 95 },
  { key: "route", label: "Route", minWidth: 110 },
];

const displayValue = (value) => (value ? value : "-");

export const EmployeeInformation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const campaignId = location.state?.campaignId;
  const campaignName = location.state?.campaignName ?? "";
  const initialSelectedEmployeeIds = location.state?.selectedEmployeeIds ?? [];
  const isReassign = location.state?.isReassign ?? false;
  const status = location.state?.status ?? "UNALLOCATED";
  const sourceEmployeeId = location.state?.employeeId ?? null;
  const preselectedLeadIds = location.state?.leadIds ?? [];
  const returnTo = location.state?.returnTo;

  const [isExitConfirmationOpen, setIsExitConfirmationOpen] = useState(false);
  const [isAssignLeadsContinueOpen, setIsAssignLeadsContinueOpen] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [selectedRows, setSelectedRows] = useState(() =>
    initialSelectedEmployeeIds.reduce((acc, id) => {
      acc[id] = true;
      return acc;
    }, {}),
  );
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOptions, setFilterOptions] = useState({
    zone: [],
    subzone: [],
    branch: [],
    route: [],
  });
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const selectedEmployeeIds = useMemo(
    () =>
      Object.entries(selectedRows)
        .filter(([, checked]) => checked)
        .map(([id]) => Number(id)),
    [selectedRows],
  );

  const selectedCount = selectedEmployeeIds.length;

  useEffect(() => {
    let isMounted = true;

    const loadFilterOptions = async () => {
      try {
        const results = await Promise.all(
          FILTER_CONFIG.map((filter) => employeeService.getFilterOptions(filter.filterType)),
        );

        if (!isMounted) {
          return;
        }

        setFilterOptions({
          zone: results[0] ?? [],
          subzone: results[1] ?? [],
          branch: results[2] ?? [],
          route: results[3] ?? [],
        });
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load filter options.");
        }
      }
    };

    loadFilterOptions();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadEmployees = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await employeeService.getEmployees({
          page: page - 1,
          size: PAGE_SIZE,
          search: appliedSearch,
          filters,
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
        setErrorMessage(error.message || "Failed to load employees.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadEmployees();

    return () => {
      isMounted = false;
    };
  }, [page, appliedSearch, filters]);

  const handleOpenAssignLeadsContinue = () => {
    setIsAssignLeadsContinueOpen(true);
  };

  const handleCloseAssignLeadsContinue = () => {
    if (!isAssigning) {
      setIsAssignLeadsContinueOpen(false);
    }
  };

  const handleBackClick = () => {
    setIsExitConfirmationOpen(true);
  };

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBackClick);
    return () => pageBreadcrumbBackHandler.clear();
  }, []);

  const handleExitConfirmationClose = () => {
    setIsExitConfirmationOpen(false);
  };

  const handleExitConfirmationConfirm = () => {
    setIsExitConfirmationOpen(false);
    navigate(ROUTES.dashboard);
  };

  const handleProceedAssignLeadsContinue = async () => {
    if (isAssigning || !campaignId || selectedEmployeeIds.length === 0) {
      return;
    }

    // Lead already chosen from Active/Converted list — assign and finish.
    if (preselectedLeadIds.length > 0) {
      setIsAssigning(true);
      setErrorMessage("");

      try {
        await campaignService.assignLeads(campaignId, {
          employeeIds: selectedEmployeeIds,
          leadIds: preselectedLeadIds,
          isReassign,
        });
        setIsAssignLeadsContinueOpen(false);

        if (returnTo?.path) {
          navigate(returnTo.path, {
            state: {
              ...(returnTo.state ?? {}),
              showSuccessToast: true,
            },
          });
        } else {
          navigate(ROUTES.dashboard, {
            state: { showSuccessToast: true },
          });
        }
      } catch (error) {
        setErrorMessage(error.message || "Failed to assign leads.");
        setIsAssignLeadsContinueOpen(false);
      } finally {
        setIsAssigning(false);
      }
      return;
    }

    // Dashboard / bulk flow — next step is pick leads.
    setIsAssignLeadsContinueOpen(false);
    navigate(ROUTES.assignCampaignLeads, {
      state: {
        campaignId,
        campaignName: campaignName || "Campaign",
        selectedEmployeeIds,
        selectedEmployeeCount: selectedCount,
        totalEmployees: totalCount,
        isReassign,
        status,
        ...(sourceEmployeeId != null ? { employeeId: sourceEmployeeId } : {}),
      },
    });
  };

  const allSelected =
    rows.length > 0 && rows.every((row) => selectedRows[row.id]);

  const handleToggleAll = () => {
    const nextValue = !allSelected;
    setSelectedRows((prev) => {
      const nextState = { ...prev };
      rows.forEach((row) => {
        nextState[row.id] = nextValue;
      });
      return nextState;
    });
  };

  const handleToggleAllCrossPage = async () => {
    if (selectedCount === totalCount && totalCount > 0) {
      setSelectedRows({});
    } else {
      try {
        setIsLoading(true);
        const result = await employeeService.getEmployees({
          page: 0,
          size: totalCount > 0 ? totalCount : 10000,
          search: appliedSearch,
          filters,
        });
        const nextState = { ...selectedRows };
        result.rows.forEach((row) => {
          nextState[row.id] = true;
        });
        setSelectedRows(nextState);
      } catch (error) {
        setErrorMessage("Failed to select all employees.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleToggleRow = (id) => {
    setSelectedRows((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleFilterChange = (key, value) => {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSearchInputChange = (event) => {
    setSearchInput(event.target.value);
  };

  const handleSearchSubmit = () => {
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSearchSubmit();
    }
  };

  const activeFilterChips = useMemo(() => {
    const chips = FILTER_CONFIG
      .filter((filter) => Boolean(filters[filter.key]))
      .map((filter) => ({
        key: filter.key,
        label: `${filter.label}: ${filters[filter.key]}`,
      }));

    if (appliedSearch) {
      chips.push({
        key: "search",
        label: `Search: ${appliedSearch}`,
      });
    }

    return chips;
  }, [filters, appliedSearch]);

  const handleClearFilterChip = (key) => {
    setPage(1);

    if (key === "search") {
      setSearchInput("");
      setAppliedSearch("");
      return;
    }

    setFilters((prev) => ({
      ...prev,
      [key]: "",
    }));
  };

  // With leads already chosen, Continue assigns immediately (needs edit); otherwise it only moves on
  // to the lead list, where the assign action itself is permission-checked.
  const canContinue =
    Boolean(campaignId)
    && selectedCount > 0
    && (preselectedLeadIds.length === 0 || hasPermission("assignleads-edit"));

  return (
    <Box component="section" sx={{ width: "100%" }}>
      <Stack spacing={2.75}>
        <Card
          elevation={0}
          sx={{
            borderRadius: 3,
            border: 1,
            borderColor: "#f1f1f1",
            bgcolor: "common.white",
            overflow: "hidden",
          }}
        >
          <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
            <Stack spacing={2.5}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={2}
                sx={{
                  width: "100%",
                  maxWidth: "100%",
                  overflowX: "auto",
                  pt: 1.5,
                  pb: 1,
                  scrollbarWidth: "thin",
                  "&::-webkit-scrollbar": { height: 4 },
                  "&::-webkit-scrollbar-thumb": { backgroundColor: "#d0d5dd", borderRadius: 2 },
                }}
              >
                <Box sx={{ flexShrink: 0, minWidth: "fit-content" }}>
                  <Typography color="text.primary" sx={{ fontWeight: 600, fontSize: "16px", whiteSpace: "nowrap" }}>
                    List of Employee Information
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: "nowrap" }}>
                    Total count - {totalCount}
                  </Typography>
                </Box>
                <Stack
                  direction="row"
                  spacing={1.5}
                  alignItems="center"
                  sx={{
                    flexWrap: "nowrap",
                    flexShrink: 0,
                    ml: "auto",
                    pt: 0.5,
                  }}
                >
                  <TextField
                    value={searchInput}
                    onChange={handleSearchInputChange}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search"
                    size="small"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <Search
                            fontSize="small"
                            sx={{ color: "text.secondary", cursor: "pointer" }}
                            onClick={handleSearchSubmit}
                          />
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      width: 170,
                      minWidth: 170,
                      boxShadow: FILTER_CONTROL_SHADOW,
                      borderRadius: "4px",
                      "& .MuiInputBase-root": { height: FILTER_CONTROL_HEIGHT },
                      "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                      "& .MuiInputBase-input::placeholder": { color: "text.secondary", opacity: 1 },
                      ...FILTER_OUTLINE_SX,
                    }}
                  />
                  {FILTER_CONFIG.map((filter) => (
                    <TextField
                      key={filter.key}
                      select
                      size="small"
                      label={filter.label}
                      value={filters[filter.key]}
                      onChange={(event) => handleFilterChange(filter.key, event.target.value)}
                      sx={{
                        width: 120,
                        minWidth: 120,
                        boxShadow: FILTER_CONTROL_SHADOW,
                        borderRadius: "4px",
                        "& .MuiInputBase-root": { fontWeight: 600, height: FILTER_CONTROL_HEIGHT },
                        "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                        ...FILTER_LABEL_SX,
                        ...FILTER_OUTLINE_SX,
                      }}
                    >
                      <MenuItem value="" sx={{ fontSize: FILTER_TEXT_SIZE }}>
                        All
                      </MenuItem>
                      {(filterOptions[filter.key] ?? [])
                        .filter((option) => option && option !== filter.label)
                        .map((option) => (
                          <MenuItem key={option} value={option} sx={{ fontSize: FILTER_TEXT_SIZE }}>
                            {option}
                          </MenuItem>
                        ))}
                    </TextField>
                  ))}

                  <Button
                    variant="contained"
                    disableElevation
                    data-tour="assign-employees-continue"
                    disabled={!canContinue}
                    sx={{
                      bgcolor: "#FF4A00",
                      "&:hover": { bgcolor: "#FF4A00", opacity: 0.9 },
                      minWidth: 130,
                      px: 3,
                      height: FILTER_CONTROL_HEIGHT,
                      textTransform: "none",
                      borderRadius: "4px",
                      boxShadow: FILTER_CONTROL_SHADOW,
                      fontWeight: 600,
                      fontSize: "14px",
                      whiteSpace: "nowrap",
                    }}
                    onClick={handleOpenAssignLeadsContinue}
                  >
                    Continue
                  </Button>
                </Stack>
              </Stack>

              {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
              {!campaignId ? (
                <Alert severity="warning">
                  Campaign details are missing. Please start assign leads from the dashboard.
                </Alert>
              ) : null}

              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={1.5}
                alignItems={{ xs: "flex-start", md: "center" }}
                justifyContent="space-between"
                flexWrap="wrap"
                useFlexGap
              >
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  onClick={handleToggleAllCrossPage}
                  sx={{
                    px: 1.25,
                    py: 0.5,
                    bgcolor: "#f3f4f6",
                    borderRadius: 1,
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <Checkbox
                    checked={selectedCount > 0 && selectedCount === totalCount}
                    indeterminate={selectedCount > 0 && selectedCount < totalCount}
                    size="medium"
                    sx={{ p: 0, pointerEvents: "none" }}
                    disableRipple
                  />
                  <Typography variant="body2" color="#222b45">
                    Total selected employee - {selectedCount}/{totalCount}
                  </Typography>
                </Stack>

                {activeFilterChips.length > 0 ? (
                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    flexWrap="wrap"
                    alignItems="center"
                    justifyContent="flex-end"
                  >
                    {activeFilterChips.map((chip) => (
                      <Chip
                        key={chip.key}
                        label={chip.label}
                        onDelete={() => handleClearFilterChip(chip.key)}
                        size="small"
                        sx={{
                          bgcolor: "#F3F4F6",
                          color: "#222B45",
                          fontSize: 12,
                          borderRadius: 0,
                          "& .MuiChip-deleteIcon": {
                            color: "#6B7280",
                            fontSize: 16,
                            "&:hover": { color: "#111827" },
                          },
                        }}
                      />
                    ))}
                  </Stack>
                ) : null}
              </Stack>
              <Divider />
              <TableContainer
                data-tour="assign-employee-picker"
                sx={{
                  width: "100%",
                  overflowX: "auto",
                  "&::-webkit-scrollbar": { height: 8 },
                  "&::-webkit-scrollbar-thumb": {
                    backgroundColor: "rgba(0,0,0,0.18)",
                    borderRadius: 8,
                  },
                }}
              >
                <Table
                  stickyHeader
                  sx={{
                    minWidth: 980,
                    borderCollapse: "separate",
                    borderSpacing: 0,
                  }}
                >
                  <TableHead>
                    <TableRow>
                      {columns.map((column, colIdx) => (
                        <TableCell
                          key={column.key}
                          align={column.align || "left"}
                          sx={{
                            bgcolor: "#f8f9fb",
                            color: "#1E293B",
                            fontWeight: 600,
                            fontSize: "14px",
                            borderRight: colIdx === columns.length - 1 ? "none" : "1px solid #ffffff",
                            borderColor: "divider",
                            minWidth: column.minWidth,
                            whiteSpace: "nowrap",
                            px: 2,
                            py: 2,
                          }}
                        >
                          {column.key === "select" ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="center"
                            >
                              <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600, fontSize: "14px" }}>
                                {column.label}
                              </Typography>
                              <Checkbox
                                checked={allSelected}
                                indeterminate={!allSelected && selectedCount > 0 && rows.some((row) => selectedRows[row.id])}
                                onChange={handleToggleAll}
                                size="small"
                                sx={{ p: 0 }}
                                disabled={rows.length === 0}
                              />
                            </Stack>
                          ) : (
                            column.label
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                          <Typography variant="body2" color="text.secondary">
                            {isLoading ? "Loading employees..." : "No employees found."}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      rows.map((row) => (
                        <TableRow
                          key={row.id}
                          hover
                        >
                          <TableCell
                            align="center"
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              py: 2,
                              px: 2,
                            }}
                          >
                            <Checkbox
                              checked={Boolean(selectedRows[row.id])}
                              onChange={() => handleToggleRow(row.id)}
                              size="small"
                              sx={{ p: 0 }}
                            />
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.name)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.department)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.nation)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.state)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.zone)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.subzone)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderRight: "1px solid #ffffff",
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.branch)}
                          </TableCell>
                          <TableCell
                            sx={{
                              borderColor: "divider",
                              fontSize: "14px",
                              whiteSpace: "nowrap",
                              py: 2,
                              px: 2,
                            }}
                          >
                            {displayValue(row.route)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              <Stack
                direction={{ xs: "column", md: "row" }}
                justifyContent="flex-end"
                alignItems={{ xs: "flex-start", md: "center" }}
                spacing={3}
              >
                <Pagination
                  count={totalPages}
                  page={page}
                  onChange={(_, value) => setPage(value)}
                  shape="rounded"
                  renderItem={(item) => {
                    if (item.type === "first") {
                      return (
                        <PaginationItem
                          {...item}
                          icon={<KeyboardDoubleArrowLeft fontSize="small" />}
                          sx={{ border: "1px solid #f1f1f1", bgcolor: "#fff" }}
                        />
                      );
                    }
                    if (item.type === "previous") {
                      return (
                        <PaginationItem
                          {...item}
                          icon={<ChevronLeft fontSize="small" />}
                          sx={{ border: "1px solid #f1f1f1", bgcolor: "#fff" }}
                        />
                      );
                    }
                    if (item.type === "next") {
                      return (
                        <PaginationItem
                          {...item}
                          icon={<ChevronRight fontSize="small" />}
                          sx={{ border: "1px solid #f1f1f1", bgcolor: "#fff" }}
                        />
                      );
                    }
                    if (item.type === "last") {
                      return (
                        <PaginationItem
                          {...item}
                          icon={<KeyboardDoubleArrowRight fontSize="small" />}
                          sx={{ border: "1px solid #f1f1f1", bgcolor: "#fff" }}
                        />
                      );
                    }

                    return (
                      <PaginationItem
                        {...item}
                        sx={{
                          minWidth: 32,
                          height: 32,
                          borderRadius: 2,
                          ...(item.selected
                            ? {
                                bgcolor: "brand.main",
                                color: "#fff",
                                "&:hover": { bgcolor: "brand.main" },
                              }
                            : {
                                border: "1px solid #f1f1f1",
                                bgcolor: "#fff",
                                color: "#333",
                              }),
                        }}
                      />
                    );
                  }}
                  showFirstButton
                  showLastButton
                  siblingCount={1}
                  boundaryCount={1}
                />

              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
      <ConfirmationModal
        open={isExitConfirmationOpen}
        title="Are you sure you want to exit this page?"
        message={"Are you sure you want to leave this page? You have unsaved changes.\nDo you want to leave?"}
        confirmLabel="Back"
        onClose={handleExitConfirmationClose}
        onConfirm={handleExitConfirmationConfirm}
      />
      <Modal
        open={isAssignLeadsContinueOpen}
        onClose={handleCloseAssignLeadsContinue}
        maxWidth={false}
        PaperProps={{
          sx: {
            width: "100%",
            maxWidth: 746,
            borderRadius: 2,
            m: 2,
          },
        }}
      >
        <AssignLeadsContinueView
          onClose={handleCloseAssignLeadsContinue}
          onProceed={handleProceedAssignLeadsContinue}
          selectedCount={selectedCount}
          totalCount={totalCount}
        />
      </Modal>
    </Box>
  );
};
