import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";
import OpenInFullOutlinedIcon from "@mui/icons-material/OpenInFullOutlined";
import {
  Box,
  Checkbox,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

const rows = [
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "8618407477",
    customerName: "Suresh",
    showIndicator: false,
    campaignName: "Facebook",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "3x30",
    branch: "SMG",
    leadsGeneratedBy: "KISHORE KUMAR D K-KCEM2452",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "Facebook",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "4*40",
    branch: "SMG",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "8618407477",
    customerName: "Radha K",
    showIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SMG",
    leadsGeneratedBy: "KISHORE KUMAR D K-KCEM2452",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Sangam B",
    showIndicator: false,
    campaignName: "Facebook",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Pens & Pencils",
    branch: "YPR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Ramesh A R",
    showIndicator: false,
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Notebooks",
    branch: "RMN",
    leadsGeneratedBy: "Shriram N-KCEM2565",
    assignedList: "Shriram",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Rama G",
    showIndicator: false,
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Pens & Pencils",
    branch: "RMN",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "RMN",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "Instagram",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "DSH",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    showIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    showIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    showIndicator: false,
    campaignName: "Whats app",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    showIndicator: false,
    campaignName: "Whats app",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "Whats app",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    showIndicator: true,
    campaignName: "Whats app",
    campaignStatus: "Active",
    subStatus: "Warm",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
];

const columns = [
  { key: "checkbox", label: "", minWidth: 44, align: "center" },
  { key: "generatedDate", label: "Generated Date", minWidth: 150 },
  { key: "contactNumber", label: "Contact number", minWidth: 110 },
  { key: "customerName", label: "Customer Name", minWidth: 120 },
  { key: "campaignName", label: "Campaign name", minWidth: 120 },
  { key: "campaignStatus", label: "Campaign status", minWidth: 110 },
  { key: "subStatus", label: "Sub-Status", minWidth: 90 },
  { key: "product", label: "Product", minWidth: 95 },
  { key: "branch", label: "Branch", minWidth: 60 },
  { key: "leadsGeneratedBy", label: "Leads generated by", minWidth: 210 },
  { key: "assignedList", label: "Assigned list", minWidth: 120 },
  { key: "editAction", label: "Edit action", minWidth: 110, align: "center" },
  { key: "view", label: "View", minWidth: 80, align: "center" },
];

const headerCellSx = {
  backgroundColor: "#f8f9fb",
  color: "#212b36",
  fontSize: 11,
  fontWeight: 400,
  borderBottom: "1px solid",
  borderColor: "divider",
  borderRight: "1px solid",
  borderRightColor: "divider",
  px: 1.25,
  py: 1,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const bodyCellSx = {
  fontSize: 10.5,
  color: "#111111",
  borderBottom: "1px solid",
  borderColor: "divider",
  borderRight: "1px solid",
  borderRightColor: "divider",
  px: 1.25,
  py: 0.75,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  height: 38,
};

const ActiveCampaignDataTableSection = () => {
  return (
    <Box component="section" sx={{ width: "100%", position: "relative" }}>
      <Typography
        component="p"
        sx={{ mb: 1.5, fontSize: 14, color: "text.primary" }}
      >
        The image shows a wide horizontally scrollable data table with a light
        gray header row, thin grid borders, 16 visible data rows, a leading
        checkbox column, text-heavy middle columns, an orange rounded “Move”
        action in the edit column, and a bordered rounded icon button in the
        final view column.
      </Typography>
      <TableContainer
        sx={{
          width: "100%",
          overflowX: "auto",
          overflowY: "auto",
          maxHeight: 889,
          border: "1px solid",
          borderColor: "divider",
          backgroundColor: "common.white",
        }}
      >
        <Table
          stickyHeader
          aria-label="Active campaign data table"
          sx={{ minWidth: 1700, tableLayout: "fixed" }}
        >
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  align={column.align || "left"}
                  sx={{
                    ...headerCellSx,
                    minWidth: column.minWidth,
                    "&:last-child": { borderRight: 0 },
                  }}
                >
                  {column.key === "checkbox" ? (
                    <Checkbox
                      size="small"
                      inputProps={{ "aria-label": "Select all rows" }}
                      sx={{ p: 0 }}
                    />
                  ) : (
                    column.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={`${row.contactNumber}-${index}`} hover>
                <TableCell align="center" sx={bodyCellSx}>
                  <Checkbox
                    size="small"
                    inputProps={{ "aria-label": `Select row ${index + 1}` }}
                    sx={{ p: 0 }}
                  />
                </TableCell>
                <TableCell sx={bodyCellSx}>{row.generatedDate}</TableCell>
                <TableCell sx={bodyCellSx}>{row.contactNumber}</TableCell>
                <TableCell sx={bodyCellSx}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                  >
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 10.5,
                        lineHeight: 1.2,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.customerName}
                    </Typography>
                    {row.showIndicator ? (
                      <KeyboardArrowUpRoundedIcon
                        sx={{ fontSize: 12, color: "#d97706", flexShrink: 0 }}
                      />
                    ) : (
                      <Box sx={{ width: 12, flexShrink: 0 }} />
                    )}
                  </Stack>
                </TableCell>
                <TableCell sx={bodyCellSx}>{row.campaignName}</TableCell>
                <TableCell sx={bodyCellSx}>{row.campaignStatus}</TableCell>
                <TableCell sx={bodyCellSx}>{row.subStatus}</TableCell>
                <TableCell sx={bodyCellSx}>{row.product}</TableCell>
                <TableCell sx={bodyCellSx}>{row.branch}</TableCell>
                <TableCell sx={bodyCellSx}>{row.leadsGeneratedBy}</TableCell>
                <TableCell sx={bodyCellSx}>{row.assignedList}</TableCell>
                <TableCell align="center" sx={bodyCellSx}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="center"
                    spacing={0.75}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        borderRadius: "50%",
                        backgroundColor: "#f97316",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <EditOutlinedIcon
                        sx={{ fontSize: 10, color: "common.white" }}
                      />
                    </Box>
                    <Typography
                      component="button"
                      type="button"
                      sx={{
                        p: 0,
                        m: 0,
                        border: 0,
                        background: "none",
                        cursor: "pointer",
                        color: "#f97316",
                        fontSize: 10.5,
                        fontWeight: 600,
                        lineHeight: 1,
                      }}
                    >
                      Move
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell
                  align="center"
                  sx={{ ...bodyCellSx, "&:last-child": { borderRight: 0 } }}
                >
                  <IconButton
                    size="small"
                    aria-label={`View row ${index + 1}`}
                    sx={{
                      width: 30,
                      height: 24,
                      border: "1px solid",
                      borderColor: "#6b7280",
                      borderRadius: 999,
                      color: "#111827",
                      p: 0,
                    }}
                  >
                    <OpenInFullOutlinedIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default ActiveCampaignDataTableSection;
