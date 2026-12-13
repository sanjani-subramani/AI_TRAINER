import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LockResetIcon from "@mui/icons-material/LockReset";
import SearchIcon from "@mui/icons-material/Search";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Popover,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import { CalendarPopover } from "../../../components/shared/CalendorPopover";
import { CampaignListPaginationSection } from "../../CampaignList/All/CampaignListPaginationSection";
import { branchService } from "../../../services/branch/branchService";
import { departmentService } from "../../../services/department/departmentService";
import { employeeService } from "../../../services/employee/employeeService";
import { ROUTES, getEmployeeViewPath } from "../../../utils/constants";
import { AddEmployeeModal } from "./AddEmployeeModal";
import { ChangeEmployeeStatusModal } from "./ChangeEmployeeStatusModal";
import { ChangeEmployeeRoleModal } from "./ChangeEmployeeRoleModal";
import { ResetPasswordModal } from "./ResetPasswordModal";
import EditIcon from "@mui/icons-material/Edit";
import { hasPermission } from "../../../utils/permissionUtils";

const uniqueSortedValues = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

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
  "& .MuiAutocomplete-inputRoot": {
    paddingTop: "0 !important",
    paddingBottom: "0 !important",
  },
  "& .MuiAutocomplete-input": {
    paddingTop: "0 !important",
    paddingBottom: "0 !important",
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

const tableColumns = [
  { id: "slNumber", label: "SL...", minWidth: 60 },
  { id: "employeeName", label: "Employee Name", minWidth: 140 },
  { id: "phoneNumber", label: "Phone Nu...", minWidth: 110 },
  { id: "employeeId", label: "Emp ID", minWidth: 96 },
  { id: "joiningDate", label: "Joining Date", minWidth: 110 },
  { id: "designation", label: "Designation", minWidth: 110 },
  { id: "rolesPermissions", label: "Roles & Permissio...", minWidth: 146 },
  { id: "level", label: "Level", minWidth: 92 },
  { id: "department", label: "Department", minWidth: 120 },
  { id: "executionAtBranch", label: "Execution B...", minWidth: 120 },
  { id: "executionAtRoute", label: "Route", minWidth: 90 },
  { id: "subzone", label: "Cluster", minWidth: 90 },
  { id: "zone", label: "Zone", minWidth: 120 },
  { id: "state", label: "State", minWidth: 110 },
  { id: "status", label: "Status", minWidth: 112 },
  { id: "passwordReset", label: "Password Reset", minWidth: 130 },
];

const displayValue = (value) => (value ? value : "-");

const formatDateRangeLabel = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return "";
  }

  return `${dayjs(startDate).format("DD MMM YYYY")} to ${dayjs(endDate).format("DD MMM YYYY")}`;
};

function HeaderCell({ label, menu = false, minWidth = 100 }) {
  return (
    <TableCell
      sx={{
        minWidth,
        bgcolor: "#f8f9fb",
        borderColor: "divider",
        borderRight: "1px solid #ffffff",
        "&:last-child": {
          borderRight: "none",
        },
        px: 2,
        py: 2,
        whiteSpace: "nowrap",
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography variant="body2" color="#1E293B" sx={{ fontWeight: 600, fontSize: "14px" }}>
          {label}
        </Typography>
        {menu ? (
          <Typography
            component="span"
            color="text.secondary"
            sx={{ fontSize: 14, lineHeight: 1, letterSpacing: 1 }}
          >
            ⋮
          </Typography>
        ) : null}
      </Stack>
    </TableCell>
  );
}

export const EmployeeInfoSection = () => {
  const navigate = useNavigate();
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [statusModalState, setStatusModalState] = useState({ open: false, employee: null });
  const [roleModalState, setRoleModalState] = useState({ open: false, employee: null });
  const [resetPasswordModalState, setResetPasswordModalState] = useState({ open: false, employee: null });
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [searchInputValue, setSearchInputValue] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [searchValue, setSearchValue] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [displayDate, setDisplayDate] = useState("");
  const [calendarAnchor, setCalendarAnchor] = useState(null);
  const [executionBranch, setExecutionBranch] = useState(null);
  const [level, setLevel] = useState(null);
  const [department, setDepartment] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);
  const [executionBranchOptions, setExecutionBranchOptions] = useState([]);
  const [levelOptions, setLevelOptions] = useState([]);
  const [departmentOptions, setDepartmentOptions] = useState([]);

  const canAddEmployee = hasPermission("employee-add");
  const canDownload = hasPermission("employee-view");
  const canViewProfile = hasPermission("employee-view");

  const loadEmployees = useCallback(async () => {
    setError("");
    try {
      const result = await employeeService.getEmployees({
        page,
        size: PAGE_SIZE,
        search: appliedSearch,
        searchField: "phoneNumber",
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        filters: {
          executionAtBranch: executionBranch || undefined,
          designationLevel: level || undefined,
          department: department || undefined,
          status: statusFilter || "ALL",
        },
      });
      setRows(result.rows);
      setTotal(result.total);
    } catch (loadError) {
      setError(loadError?.message || "Failed to load employees.");
      setRows([]);
      setTotal(0);
    }
  }, [page, appliedSearch, startDate, endDate, executionBranch, level, department, statusFilter]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    let isMounted = true;

    const loadFilterOptions = async () => {
      try {
        const [branchResult, departmentRows] = await Promise.all([
          branchService.getBranches({ size: 200 }),
          departmentService.getDepartments(),
        ]);

        if (!isMounted) {
          return;
        }

        setExecutionBranchOptions(uniqueSortedValues(branchResult.rows.map((row) => row.branchCode)));
        setDepartmentOptions(uniqueSortedValues(departmentRows.map((row) => row.department)));
        setLevelOptions(uniqueSortedValues(departmentRows.map((row) => row.designationLevel)));
      } catch {
        // Filter dropdowns are a convenience; leave them empty on failure.
      }
    };

    loadFilterOptions();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearchSubmit = () => {
    setAppliedSearch(searchInputValue.trim());
    setPage(0);
  };

  const handleClearSearch = () => {
    setSearchInputValue("");
    setSearchValue(null);
    setAppliedSearch("");
    setPage(0);
  };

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

  const handleExecutionBranchChange = (_, value) => {
    setExecutionBranch(value);
    setPage(0);
  };

  const handleLevelChange = (_, value) => {
    setLevel(value);
    setPage(0);
  };

  const handleDepartmentChange = (_, value) => {
    setDepartment(value);
    setPage(0);
  };

  const handleClearExecutionBranch = () => {
    setExecutionBranch(null);
    setPage(0);
  };

  const handleClearLevel = () => {
    setLevel(null);
    setPage(0);
  };

  const handleClearDepartment = () => {
    setDepartment(null);
    setPage(0);
  };

  const handleStatusFilterChange = (_, value) => {
    setStatusFilter(value);
    setPage(0);
  };

  const handleClearStatusFilter = () => {
    setStatusFilter(null);
    setPage(0);
  };

  const renderCell = (columnId, row, index) => {
    if (columnId === "slNumber") {
      return page * PAGE_SIZE + index + 1;
    }

    if (columnId === "rolesPermissions") {
      const role = row.rolesPermissions || "";
      const canEditRole = hasPermission("employee-edit");
      return (
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Typography variant="body2">{displayValue(role)}</Typography>
          <Tooltip title={!canEditRole ? "You do not have permission to edit roles" : ""}>
            <span>
              <IconButton
                size="small"
                disabled={!canEditRole}
                onClick={(e) => {
                  if (!canEditRole) return;
                  e.stopPropagation();
                  setRoleModalState({ open: true, employee: row });
                }}
                sx={{
                  color: canEditRole ? "#072e77" : "#B0B0B0",
                  p: 0.5,
                  "&:hover": { bgcolor: canEditRole ? "rgba(7, 46, 119, 0.04)" : "transparent" }
                }}
              >
                <EditIcon fontSize="small" sx={{ fontSize: 16 }} />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      );
    }

    if (columnId === "status") {
      const status = row.status || "";
      const isActive = status.toUpperCase() === "ACTIVE";
      const canDelete = hasPermission("employee-delete");

      if (isActive) {
        return (
          <Tooltip title={!canDelete ? "You do not have permission to change status" : ""}>
            <span>
              <Button
                variant="text"
                size="small"
                disabled={!canDelete}
                onClick={(e) => {
                  if (!canDelete) return;
                  e.stopPropagation();
                  setStatusModalState({ open: true, employee: row });
                }}
                sx={{
                  p: 0,
                  minWidth: 0,
                  textTransform: "none",
                  textDecoration: canDelete ? "underline" : "none",
                  color: canDelete ? "#2f80ed" : "text.secondary",
                  fontWeight: 400,
                }}
              >
                {status}
              </Button>
            </span>
          </Tooltip>
        );
      }

      return (
        <Stack direction="row" spacing={0.75} alignItems="center">
          <Tooltip title={!canDelete ? "You do not have permission to change status" : ""}>
            <span>
              <Button
                variant="text"
                size="small"
                disabled={!canDelete}
                onClick={(e) => {
                  if (!canDelete) return;
                  e.stopPropagation();
                  setStatusModalState({ open: true, employee: row });
                }}
                sx={{
                  p: 0,
                  minWidth: 0,
                  textTransform: "none",
                  textDecoration: canDelete ? "underline" : "none",
                  color: canDelete ? "#d95c5c" : "text.secondary",
                  fontWeight: 400,
                }}
              >
                {displayValue(status)}
              </Button>
            </span>
          </Tooltip>
          {status ? (
            <Tooltip title={status} slotProps={{ tooltip: { sx: { fontSize: "13px", p: 1 } } }}>
              <InfoOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
            </Tooltip>
          ) : null}
        </Stack>
      );
    }

    if (columnId === "passwordReset") {
      return (
        <Button
          variant="text"
          size="small"
          startIcon={<LockResetIcon sx={{ fontSize: 18 }} />}
          onClick={(e) => {
            e.stopPropagation();
            setResetPasswordModalState({ open: true, employee: row });
          }}
          sx={{
            p: 0,
            minWidth: 0,
            textTransform: "none",
            textDecoration: "underline",
            color: "#2f80ed",
            fontWeight: 400,
          }}
        >
          Reset
        </Button>
      );
    }

    return displayValue(row[columnId]);
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        position: "relative",
        bgcolor: "background.default",
      }}
    >
      <Stack direction="row" alignItems="stretch" spacing={0} sx={{ width: "100%" }}>
        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ px: { xs: 2, md: 3 }, pt: 2, pb: 3 }}>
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
              }}
            >
              <Stack spacing={2.5} sx={{ p: 2.5 }}>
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
                      Employee information
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: "nowrap" }}>
                      Total Employee count - {total}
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
                    <Autocomplete
                      options={[]}
                      value={searchValue}
                      onChange={(_, value) => setSearchValue(value)}
                      inputValue={searchInputValue}
                      onInputChange={(_, value) => setSearchInputValue(value)}
                      freeSolo
                      disableClearable
                      sx={{ width: 180, minWidth: 180, flexShrink: 0 }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder="Search"
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              handleSearchSubmit();
                            }
                          }}
                          sx={{
                            boxShadow: FILTER_CONTROL_SHADOW,
                            borderRadius: "4px",
                            "& .MuiInputBase-root": { height: FILTER_CONTROL_HEIGHT },
                            "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                            "& .MuiInputBase-input::placeholder": { color: "text.secondary", opacity: 1 },
                            ...FILTER_OUTLINE_SX,
                          }}
                          InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                              <>
                                {params.InputProps.endAdornment}
                                <InputAdornment position="end">
                                  <SearchIcon
                                    fontSize="small"
                                    sx={{ color: "text.secondary", cursor: "pointer" }}
                                    onClick={handleSearchSubmit}
                                  />
                                </InputAdornment>
                              </>
                            ),
                          }}
                        />
                      )}
                    />
                    <Autocomplete
                      disableClearable
                      noOptionsText="No options"
                      options={executionBranchOptions}
                      value={executionBranch}
                      onChange={handleExecutionBranchChange}
                      sx={{ width: 160, minWidth: 160, flexShrink: 0 }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          label="Execution Branch"
                          sx={{
                            boxShadow: FILTER_CONTROL_SHADOW,
                            borderRadius: "4px",
                            "& .MuiInputBase-root": { fontWeight: 600, height: FILTER_CONTROL_HEIGHT },
                            "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                            ...FILTER_LABEL_SX,
                            ...FILTER_OUTLINE_SX,
                          }}
                        />
                      )}
                    />
                    <Autocomplete
                      disableClearable
                      noOptionsText="No options"
                      options={levelOptions}
                      value={level}
                      onChange={handleLevelChange}
                      sx={{ width: 100, minWidth: 100, flexShrink: 0 }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          label="Level"
                          sx={{
                            boxShadow: FILTER_CONTROL_SHADOW,
                            borderRadius: "4px",
                            "& .MuiInputBase-root": { fontWeight: 600, height: FILTER_CONTROL_HEIGHT },
                            "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                            ...FILTER_LABEL_SX,
                            ...FILTER_OUTLINE_SX,
                          }}
                        />
                      )}
                    />
                    <Autocomplete
                      disableClearable
                      noOptionsText="No options"
                      options={departmentOptions}
                      value={department}
                      onChange={handleDepartmentChange}
                      sx={{ width: 130, minWidth: 130, flexShrink: 0 }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          label="Department"
                          sx={{
                            boxShadow: FILTER_CONTROL_SHADOW,
                            borderRadius: "4px",
                            "& .MuiInputBase-root": { fontWeight: 600, height: FILTER_CONTROL_HEIGHT },
                            "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                            ...FILTER_LABEL_SX,
                            ...FILTER_OUTLINE_SX,
                          }}
                        />
                      )}
                    />
                    <Autocomplete
                      disableClearable
                      options={["ACTIVE", "RESIGNED", "LOCKED", "DEACTIVATE"]}
                      value={statusFilter}
                      onChange={handleStatusFilterChange}
                      sx={{ width: 130, minWidth: 130, flexShrink: 0 }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          label="Status"
                          sx={{
                            boxShadow: FILTER_CONTROL_SHADOW,
                            borderRadius: "4px",
                            "& .MuiInputBase-root": { fontWeight: 600, height: FILTER_CONTROL_HEIGHT },
                            "& .MuiInputBase-input": { fontSize: FILTER_TEXT_SIZE },
                            ...FILTER_LABEL_SX,
                            ...FILTER_OUTLINE_SX,
                          }}
                        />
                      )}
                    />
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<CalendarTodayOutlinedIcon fontSize="small" sx={{ fontSize: 18 }} />}
                      onClick={(event) => setCalendarAnchor(event.currentTarget)}
                      sx={{
                        textTransform: "none",
                        color: displayDate ? "text.primary" : "text.secondary",
                        borderColor: "#d0d5dd",
                        minWidth: 120,
                        height: FILTER_CONTROL_HEIGHT,
                        boxShadow: FILTER_CONTROL_SHADOW,
                        fontSize: FILTER_TEXT_SIZE,
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        py: 0,
                        lineHeight: 1,
                      }}
                    >
                      {displayDate || "Select Date"}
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
                          key={calendarAnchor ? `employee-calendar-${startDate}-${endDate}` : "employee-calendar-closed"}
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
                    <Tooltip title={!canAddEmployee ? "You do not have permission to add employees" : ""}>
                      <span>
                        <Button
                          variant="outlined"
                          size="small"
                          disabled={!canAddEmployee}
                          endIcon={<AddIcon fontSize="small" />}
                          onClick={() => {
                            if (!canAddEmployee) return;
                            setIsAddEmployeeOpen(true);
                          }}
                          sx={{
                            textTransform: "none",
                            minWidth: 100,
                            height: FILTER_CONTROL_HEIGHT,
                            boxShadow: FILTER_CONTROL_SHADOW,
                            fontWeight: 600,
                            color: canAddEmployee ? "#072e77" : "text.disabled",
                            borderColor: canAddEmployee ? "#072e77" : "action.disabledBackground",
                            "&:hover": {
                              borderColor: canAddEmployee ? "#072e77" : "action.disabledBackground",
                              backgroundColor: canAddEmployee ? "rgba(7, 46, 119, 0.04)" : "transparent",
                            },
                            flexShrink: 0,
                            whiteSpace: "nowrap",
                          }}
                        >
                          Add
                        </Button>
                      </span>
                    </Tooltip>
                    <Tooltip title={!canDownload ? "You do not have permission to download employee data" : ""}>
                      <span>
                        <Button
                          variant="outlined"
                          size="small"
                          disabled={!canDownload}
                          sx={{
                            minWidth: 40,
                            width: 40,
                            height: FILTER_CONTROL_HEIGHT,
                            px: 0,
                            boxShadow: FILTER_CONTROL_SHADOW,
                            color: canDownload ? "#072e77" : "text.disabled",
                            borderColor: canDownload ? "#072e77" : "action.disabledBackground",
                            "&:hover": {
                              borderColor: canDownload ? "#072e77" : "action.disabledBackground",
                              backgroundColor: canDownload ? "rgba(7, 46, 119, 0.04)" : "transparent",
                            },
                            flexShrink: 0,
                          }}
                        >
                          <FileDownloadOutlinedIcon fontSize="small" />
                        </Button>
                      </span>
                    </Tooltip>
                    <Tooltip title={!canDownload ? "You do not have permission to download employee data" : ""}>
                      <span>
                        <Button
                          variant="outlined"
                          size="small"
                          disabled={!canDownload}
                          sx={{
                            textTransform: "none",
                            minWidth: 120,
                            height: FILTER_CONTROL_HEIGHT,
                            boxShadow: FILTER_CONTROL_SHADOW,
                            fontWeight: 600,
                            color: canDownload ? "#072e77" : "text.disabled",
                            borderColor: canDownload ? "#072e77" : "action.disabledBackground",
                            "&:hover": {
                              borderColor: canDownload ? "#072e77" : "action.disabledBackground",
                              backgroundColor: canDownload ? "rgba(7, 46, 119, 0.04)" : "transparent",
                            },
                            flexShrink: 0,
                            whiteSpace: "nowrap",
                          }}
                        >
                          Download All
                        </Button>
                      </span>
                    </Tooltip>
                  </Stack>
                </Stack>
                {appliedSearch || displayDate || executionBranch || level || department || statusFilter ? (
                  <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                    {appliedSearch ? (
                      <Chip
                        label={appliedSearch}
                        size="small"
                        variant="outlined"
                        onDelete={handleClearSearch}
                        sx={{ borderRadius: 1 }}
                      />
                    ) : null}
                    {executionBranch ? (
                      <Chip
                        label={`Execution Branch: ${executionBranch}`}
                        size="small"
                        variant="outlined"
                        onDelete={handleClearExecutionBranch}
                        sx={{ borderRadius: 1 }}
                      />
                    ) : null}
                    {level ? (
                      <Chip
                        label={`Level: ${level}`}
                        size="small"
                        variant="outlined"
                        onDelete={handleClearLevel}
                        sx={{ borderRadius: 1 }}
                      />
                    ) : null}
                    {department ? (
                      <Chip
                        label={`Department: ${department}`}
                        size="small"
                        variant="outlined"
                        onDelete={handleClearDepartment}
                        sx={{ borderRadius: 1 }}
                      />
                    ) : null}
                    {statusFilter ? (
                      <Chip
                        label={`Status: ${statusFilter}`}
                        size="small"
                        variant="outlined"
                        onDelete={handleClearStatusFilter}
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
                <Divider />
                <TableContainer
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
                      minWidth: 2432,
                      borderCollapse: "separate",
                      borderSpacing: 0,
                    }}
                  >
                    <TableHead>
                      <TableRow>
                        {tableColumns.map((column) => (
                          <HeaderCell
                            key={column.id}
                            label={column.label}
                            minWidth={column.minWidth}
                            menu={column.menu}
                          />
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {rows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={tableColumns.length} sx={{ px: 2, py: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                              No employees available
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        rows.map((row, index) => {
                          const isNotActive = (row.status || "").toUpperCase() !== "ACTIVE";
                          return (
                            <TableRow
                              key={row.id ?? `${row.employeeId}-${index}`}
                              hover
                              onClick={() => {
                                if (!row.id || !canViewProfile) {
                                  return;
                                }
                                navigate(getEmployeeViewPath(row.id), {
                                  state: {
                                    from: ROUTES.employeeList,
                                    employee: row,
                                  },
                                });
                              }}
                              sx={{ 
                                cursor: row.id && canViewProfile ? "pointer" : "default",
                                ...(isNotActive && {
                                  backgroundColor: "#f1f5f9",
                                  "&:hover": { backgroundColor: "#e2e8f0" },
                                }),
                              }}
                            >
                            {tableColumns.map((column) => (
                              <TableCell
                                key={column.id}
                                sx={{
                                  px: 2,
                                  py: 2,
                                  fontSize: "14px",
                                  borderRight: "1px solid #ffffff",
                                  "&:last-child": {
                                    borderRight: "none",
                                  },
                                }}
                              >
                                {renderCell(column.id, row, index)}
                              </TableCell>
                            ))}
                          </TableRow>
                        );
                      })
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Divider />
                <Stack direction="row" justifyContent="flex-end">
                  <CampaignListPaginationSection
                    totalItems={total}
                    itemsPerPage={PAGE_SIZE}
                    currentPage={page + 1}
                    onPageChange={(nextPage) => setPage(nextPage - 1)}
                  />
                </Stack>
              </Stack>
            </Paper>
          </Box>
        </Box>
      </Stack>
      <AddEmployeeModal
        open={isAddEmployeeOpen}
        employmentType="Full Time"
        onClose={() => setIsAddEmployeeOpen(false)}
      />
      <ChangeEmployeeStatusModal
        open={statusModalState.open}
        onClose={() => setStatusModalState({ open: false, employee: null })}
        employee={statusModalState.employee}
        onSuccess={() => {
          loadEmployees();
        }}
      />
      <ChangeEmployeeRoleModal
        open={roleModalState.open}
        onClose={() => setRoleModalState({ open: false, employee: null })}
        employee={roleModalState.employee}
        onSuccess={() => {
          loadEmployees();
        }}
      />
      <ResetPasswordModal
        open={resetPasswordModalState.open}
        onClose={() => setResetPasswordModalState({ open: false, employee: null })}
        employee={resetPasswordModalState.employee}
      />
    </Box>
  );
};

export default EmployeeInfoSection;
