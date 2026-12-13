import AddIcon from "@mui/icons-material/Add";
import AppsIcon from "@mui/icons-material/Apps";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ChevronRightOutlinedIcon from "@mui/icons-material/ChevronRightOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LockResetIcon from "@mui/icons-material/LockReset";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import SearchIcon from "@mui/icons-material/Search";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import StarIcon from "@mui/icons-material/Star";
import SyncLockOutlinedIcon from "@mui/icons-material/SyncLockOutlined";
import {
  Autocomplete,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";

const rows = [
  {
    slNumber: "1",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Manager",
    rolesPermissions: "Manager",
    level: "Level 1",
    personalMinTarget: "1 crore",
    department: "Collection",
    supervisionMinTarget: "100 crore",
    executionAtBranch: "SMG",
    executionAtRoute: "SMG-R1",
    subzone: "A1",
    zone: "KA-Zone 1",
    state: "Karnataka",
    status: "Active",
    passwordReset: "Reset",
  },
  {
    slNumber: "2",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Manager",
    rolesPermissions: "2 Manager",
    level: "Level 2",
    personalMinTarget: "2.2 crore",
    department: "Direct sales",
    supervisionMinTarget: "50 crore",
    executionAtBranch: "YPR",
    executionAtRoute: "YPR-R2",
    subzone: "A1",
    zone: "KA-Zone 1",
    state: "Karnataka",
    status: "Active",
    passwordReset: "Reset",
  },
  {
    slNumber: "3",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Manager",
    rolesPermissions: "6 Manager",
    level: "Level 3",
    personalMinTarget: "3 crore",
    department: "Direct sales",
    supervisionMinTarget: "60 crore",
    executionAtBranch: "RMN",
    executionAtRoute: "RMN-R1",
    subzone: "B2",
    zone: "KA-Zone 2",
    state: "Karnataka",
    status: "Active",
    passwordReset: "Reset",
  },
  {
    slNumber: "4",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Executive",
    level: "Level 3",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "90 lakhs",
    executionAtBranch: "DSH",
    executionAtRoute: "DSH-R5",
    subzone: "E3",
    zone: "KA-Zone 3",
    state: "Karnataka",
    status: "Active",
    passwordReset: "Reset",
  },
  {
    slNumber: "5",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Executive",
    level: "Level 4",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "50 lakhs",
    executionAtBranch: "SGR",
    executionAtRoute: "SGR-R1",
    subzone: "A5",
    zone: "KA-Zone 5",
    state: "Karnataka",
    status: "Active",
    passwordReset: "Reset",
  },
  {
    slNumber: "6",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Executive",
    level: "Level 4",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "50 lakhs",
    executionAtBranch: "SGR",
    executionAtRoute: "SGR-R2",
    subzone: "A5",
    zone: "KA-Zone 5",
    state: "Karnataka",
    status: "Active",
    passwordReset: "Reset",
  },
  {
    slNumber: "7",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Executive",
    level: "Level 4",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "50 lakhs",
    executionAtBranch: "SGR",
    executionAtRoute: "SGR-R2",
    subzone: "A5",
    zone: "KA-Zone 5",
    state: "Karnataka",
    status: "Deactivate",
    passwordReset: "Reset",
  },
  {
    slNumber: "8",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Executive",
    level: "Level 4",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "50 lakhs",
    executionAtBranch: "SGR",
    executionAtRoute: "SGR-R2",
    subzone: "A5",
    zone: "KA-Zone 5",
    state: "Karnataka",
    status: "Deactivate",
    passwordReset: "Reset",
  },
  {
    slNumber: "9",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Executive",
    level: "Level 4",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "50 lakhs",
    executionAtBranch: "SGR",
    executionAtRoute: "SGR-R3",
    subzone: "A5",
    zone: "KA-Zone q5",
    state: "Karnataka",
    status: "Locked",
    passwordReset: "Reset",
  },
  {
    slNumber: "10",
    employeeName: "Employee name",
    employeeId: "12345",
    joiningDate: "00/00/0000",
    designation: "Executive",
    rolesPermissions: "Default Roles",
    level: "Level 4",
    personalMinTarget: "10 lakhs",
    department: "HR",
    supervisionMinTarget: "50 lakhs",
    executionAtBranch: "SGR",
    executionAtRoute: "SGR-R4",
    subzone: "A5",
    zone: "KA-Zone 5",
    state: "Karnataka",
    status: "Locked",
    passwordReset: "Reset",
  },
];

const tableColumns = [
  { id: "slNumber", label: "SL number", minWidth: 78, align: "left" },
  { id: "employeeName", label: "Employee name", minWidth: 140, align: "left" },
  { id: "employeeId", label: "Employee ID", minWidth: 96, align: "left" },
  { id: "joiningDate", label: "Joining date", minWidth: 110, align: "left" },
  {
    id: "designation",
    label: "Designation",
    minWidth: 110,
    align: "left",
    menu: true,
  },
  {
    id: "rolesPermissions",
    label: "Roles & permissions",
    minWidth: 146,
    align: "left",
  },
  { id: "level", label: "Level", minWidth: 92, align: "left", menu: true },
  {
    id: "personalMinTarget",
    label: "Personal min. target",
    minWidth: 150,
    align: "left",
  },
  {
    id: "department",
    label: "Department",
    minWidth: 120,
    align: "left",
    menu: true,
  },
  {
    id: "supervisionMinTarget",
    label: "Supervision min. target",
    minWidth: 170,
    align: "left",
  },
  {
    id: "executionAtBranch",
    label: "Execution at branch",
    minWidth: 132,
    align: "left",
  },
  {
    id: "executionAtRoute",
    label: "Execution at Route",
    minWidth: 132,
    align: "left",
  },
  { id: "subzone", label: "Subzone", minWidth: 90, align: "left", menu: true },
  { id: "zone", label: "Zone", minWidth: 120, align: "left", menu: true },
  { id: "state", label: "State", minWidth: 110, align: "left", menu: true },
  { id: "status", label: "Status", minWidth: 112, align: "left", menu: true },
  {
    id: "passwordReset",
    label: "Password reset",
    minWidth: 120,
    align: "left",
  },
];

const menuIcons = [
  <AppsIcon key="apps" fontSize="small" sx={{ color: "text.secondary" }} />,
  <ShieldOutlinedIcon
    key="shield"
    fontSize="small"
    sx={{ color: "text.secondary" }}
  />,
  <NotificationsNoneOutlinedIcon
    key="notif"
    fontSize="small"
    sx={{ color: "text.secondary" }}
  />,
  <SyncLockOutlinedIcon
    key="sync"
    fontSize="small"
    sx={{ color: "text.secondary" }}
  />,
];

function HeaderCell({ label, menu = false, minWidth = 100, align = "left" }) {
  return (
    <TableCell
      align={align}
      sx={{
        minWidth,
        bgcolor: "#f8f9fb",
        borderColor: "divider",
        px: 2,
        py: 1.75,
        whiteSpace: "nowrap",
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography
          variant="body2"
          color="text.primary"
          sx={{ fontWeight: 400 }}
        >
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
  const [employmentType, setEmploymentType] = useState("Full Time");
  const [page, setPage] = useState(0);
  const [searchValue, setSearchValue] = useState(null);
  const [searchInputValue, setSearchInputValue] = useState("");

  const searchOptions = useMemo(
    () => Array.from(new Set(rows.map((row) => row.employeeName))),
    [],
  );

  const filteredRows = useMemo(() => {
    if (!searchInputValue.trim()) return rows;
    const query = searchInputValue.toLowerCase();
    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(query),
      ),
    );
  }, [searchInputValue]);

  const displayedRows = filteredRows.slice(page * 10, page * 10 + 10);

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        position: "relative",
        bgcolor: "background.default",
      }}
    >
      <Stack
        direction="row"
        alignItems="stretch"
        spacing={0}
        sx={{ width: "100%" }}
      >
        
        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ px: { xs: 2, md: 3 }, py: 2 }}>
            <Stack
              direction={{ xs: "column", lg: "row" }}
              alignItems={{ xs: "flex-start", lg: "center" }}
              justifyContent="space-between"
              spacing={2}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <ChevronRightOutlinedIcon
                  sx={{ color: "text.secondary", fontSize: 22 }}
                />
                <Typography
                  variant="body1"
                  color="text.primary"
                  sx={{ fontWeight: 500 }}
                >
                  Employee information
                </Typography>
              </Stack>
              <ToggleButtonGroup
                exclusive
                value={employmentType}
                onChange={(_, value) => {
                  if (value) {
                    setEmploymentType(value);
                    setPage(0);
                  }
                }}
                size="small"
                sx={{
                  bgcolor: "#f4f4f4",
                  borderRadius: 2,
                  "& .MuiToggleButton-root": {
                    border: 0,
                    px: 2,
                    py: 0.75,
                    textTransform: "none",
                    color: "text.primary",
                    fontSize: 14,
                  },
                  "& .Mui-selected": {
                    bgcolor: "#f58220 !important",
                    color: "#fff !important",
                    borderRadius: 1.5,
                  },
                }}
              >
                <ToggleButton value="Full Time">Full Time</ToggleButton>
                <ToggleButton value="Part Time">Part Time</ToggleButton>
                <ToggleButton
                  value="Agent"
                  sx={{
                    borderLeft: "1px solid",
                    borderColor: "divider",
                    borderRadius: 0,
                  }}
                >
                  Agent
                </ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Box>
          <Box sx={{ px: { xs: 2, md: 3 }, pb: 3 }}>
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
                  direction={{ xs: "column", xl: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", xl: "center" }}
                  spacing={2}
                >
                  <Box>
                    <Typography
                      variant="body1"
                      color="text.primary"
                      sx={{ fontWeight: 500 }}
                    >
                      Employee information
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.5 }}
                    >
                      Total Employee count - 50
                    </Typography>
                  </Box>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    alignItems={{ xs: "stretch", sm: "center" }}
                    sx={{ width: { xs: "100%", xl: "auto" } }}
                  >
                    <Autocomplete
                      options={searchOptions}
                      value={searchValue}
                      onChange={(_, value) => setSearchValue(value)}
                      inputValue={searchInputValue}
                      onInputChange={(_, value) => {
                        setSearchInputValue(value);
                        setPage(0);
                      }}
                      freeSolo
                      sx={{ minWidth: { xs: "100%", sm: 230 } }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder="Search"
                          InputProps={{
                            ...params.InputProps,
                            startAdornment: (
                              <>
                                <InputAdornment position="start">
                                  <SearchIcon
                                    fontSize="small"
                                    sx={{ color: "text.secondary" }}
                                  />
                                </InputAdornment>
                                {params.InputProps.startAdornment}
                              </>
                            ),
                          }}
                        />
                      )}
                    />
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<CalendarTodayOutlinedIcon fontSize="small" />}
                      sx={{
                        textTransform: "none",
                        color: "text.primary",
                        borderColor: "divider",
                        minWidth: 120,
                      }}
                    >
                      Date Range
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<DownloadOutlinedIcon fontSize="small" />}
                      sx={{ textTransform: "none", minWidth: 106 }}
                    >
                      Download
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      endIcon={<AddIcon fontSize="small" />}
                      sx={{ textTransform: "none", minWidth: 126 }}
                    >
                      Add Employee
                    </Button>
                  </Stack>
                </Stack>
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
                    size="small"
                    stickyHeader
                    sx={{
                      minWidth: 2200,
                      borderCollapse: "separate",
                      borderSpacing: 0,
                      "& .MuiTableCell-root": {
                        borderRight: "1px solid",
                        borderColor: "divider",
                      },
                      "& .MuiTableRow-root .MuiTableCell-root:first-of-type": {
                        borderLeft: "1px solid",
                        borderColor: "divider",
                      },
                    }}
                  >
                    <TableHead>
                      <TableRow>
                        {tableColumns.map((column) => (
                          <HeaderCell
                            key={column.id}
                            label={column.label}
                            minWidth={column.minWidth}
                            align={column.align}
                            menu={column.menu}
                          />
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {displayedRows.map((row) => (
                        <TableRow key={row.slNumber} hover>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.slNumber}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.employeeName}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.employeeId}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.joiningDate}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.designation}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                            >
                              <Typography variant="body2">
                                {row.rolesPermissions}
                              </Typography>
                              <EditOutlinedIcon
                                sx={{ fontSize: 16, color: "text.secondary" }}
                              />
                            </Stack>
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.level}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.personalMinTarget}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.department}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.supervisionMinTarget}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.executionAtBranch}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.executionAtRoute}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.subzone}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.zone}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.state}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            {row.status === "Active" ? (
                              <Button
                                variant="text"
                                size="small"
                                sx={{
                                  p: 0,
                                  minWidth: 0,
                                  textTransform: "none",
                                  textDecoration: "underline",
                                  color: "#2f80ed",
                                  fontWeight: 400,
                                }}
                              >
                                {row.status}
                              </Button>
                            ) : (
                              <Stack
                                direction="row"
                                spacing={0.75}
                                alignItems="center"
                              >
                                <Button
                                  variant="text"
                                  size="small"
                                  sx={{
                                    p: 0,
                                    minWidth: 0,
                                    textTransform: "none",
                                    textDecoration: "underline",
                                    color: "#d95c5c",
                                    fontWeight: 400,
                                  }}
                                >
                                  {row.status}
                                </Button>
                                <Tooltip title={row.status} slotProps={{ tooltip: { sx: { fontSize: "13px", p: 1 } } }}>
                                  <InfoOutlinedIcon
                                    sx={{
                                      fontSize: 16,
                                      color: "text.secondary",
                                    }}
                                  />
                                </Tooltip>
                              </Stack>
                            )}
                          </TableCell>
                          <TableCell sx={{ px: 2, py: 1.75 }}>
                            <Button
                              variant="text"
                              size="small"
                              startIcon={
                                <LockResetIcon sx={{ fontSize: 18 }} />
                              }
                              sx={{
                                p: 0,
                                minWidth: 0,
                                textTransform: "none",
                                textDecoration: "underline",
                                color: "#2f80ed",
                                fontWeight: 400,
                              }}
                            >
                              {row.passwordReset}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Divider />
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="center"
                  spacing={1}
                  sx={{ pt: 0.5 }}
                >
                  <IconButton size="small" aria-label="previous page">
                    <ChevronLeftIcon fontSize="small" />
                  </IconButton>
                  <TablePagination
                    component="div"
                    count={rows.length * 10}
                    page={page}
                    onPageChange={(_, newPage) => setPage(newPage)}
                    rowsPerPage={10}
                    onRowsPerPageChange={() => {}}
                    rowsPerPageOptions={[]}
                    labelDisplayedRows={() => ""}
                    ActionsComponent={() => null}
                    sx={{
                      overflow: "hidden",
                      "& .MuiTablePagination-toolbar": {
                        minHeight: "auto",
                        p: 0,
                        justifyContent: "center",
                      },
                      "& .MuiTablePagination-spacer": { display: "none" },
                      "& .MuiTablePagination-selectLabel": { display: "none" },
                      "& .MuiTablePagination-input": { display: "none" },
                      "& .MuiTablePagination-displayedRows": {
                        display: "none",
                      },
                    }}
                  />
                  {[1, 2, 3, 4, 5].map((item) => (
                    <Button
                      key={item}
                      variant={item === 1 ? "contained" : "text"}
                      size="small"
                      onClick={() => setPage(item - 1)}
                      sx={{
                        minWidth: 32,
                        width: 32,
                        height: 32,
                        p: 0,
                        borderRadius: 2,
                        textTransform: "none",
                        bgcolor: item === 1 ? "#efefef" : "transparent",
                        color: "text.primary",
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: item === 1 ? "#efefef" : "action.hover",
                          boxShadow: "none",
                        },
                      }}
                    >
                      {item}
                    </Button>
                  ))}

                  <Typography variant="body2" color="text.secondary">
                    ...
                  </Typography>
                  <Button
                    variant="text"
                    size="small"
                    sx={{
                      minWidth: 32,
                      width: 32,
                      height: 32,
                      p: 0,
                      borderRadius: 2,
                      textTransform: "none",
                      color: "text.primary",
                    }}
                  >
                    10
                  </Button>
                  <IconButton size="small" aria-label="next page">
                    <ChevronRightIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
            </Paper>
          </Box>
        </Box>
      </Stack>
    </Box>
  );
};

export default EmployeeInfoSection;
