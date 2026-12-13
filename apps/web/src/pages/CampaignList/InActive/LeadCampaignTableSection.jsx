import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import EditIcon from "@mui/icons-material/Edit";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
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
    customerIndicator: true,
    campaignName: "Facebook",
    campaignStatus: "Inactive",
    subStatus: "RNR",
    product: "3x30",
    branch: "SMG",
    leadsGeneratedBy: "KISHORE KUMAR D K-KCEM2452",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "Facebook",
    campaignStatus: "Inactive",
    subStatus: "RNR",
    product: "4*40",
    branch: "SMG",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "8618407477",
    customerName: "Radha K",
    customerIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Inactive",
    subStatus: "RNR",
    product: "Paper",
    branch: "SMG",
    leadsGeneratedBy: "KISHORE KUMAR D K-KCEM2452",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Sangam B",
    customerIndicator: false,
    campaignName: "Facebook",
    campaignStatus: "Inactive",
    subStatus: "RNR",
    product: "Pens & Pencils",
    branch: "YPR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Ramesh A R",
    customerIndicator: false,
    campaignName: "Instagram",
    campaignStatus: "Inactive",
    subStatus: "Not interested",
    product: "Notebooks",
    branch: "RMN",
    leadsGeneratedBy: "Shriram N-KCEM2565",
    assignedList: "Shriram",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Rama G",
    customerIndicator: false,
    campaignName: "Instagram",
    campaignStatus: "Inactive",
    subStatus: "Not interested",
    product: "Pens & Pencils",
    branch: "RMN",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "Instagram",
    campaignStatus: "Inactive",
    subStatus: "Not interested",
    product: "Paper",
    branch: "RMN",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "Instagram",
    campaignStatus: "Inactive",
    subStatus: "Not interested",
    product: "Paper",
    branch: "DSH",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "DSR",
    campaignStatus: "Inactive",
    subStatus: "Not interested",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "DSR",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerIndicator: false,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerIndicator: false,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerIndicator: true,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    subStatus: "Not now",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
];

const columns = [
  { key: "select", label: "", minWidth: 44, align: "center" },
  { key: "generatedDate", label: "Generated Date", minWidth: 150 },
  { key: "contactNumber", label: "Contact number", minWidth: 145 },
  { key: "customerName", label: "Customer Name", minWidth: 155 },
  { key: "campaignName", label: "Campaign name", minWidth: 130 },
  { key: "campaignStatus", label: "Campaign status", minWidth: 130 },
  { key: "subStatus", label: "Sub-Status", minWidth: 120 },
  { key: "product", label: "Product", minWidth: 110 },
  { key: "branch", label: "Branch", minWidth: 70 },
  { key: "leadsGeneratedBy", label: "Leads generated by", minWidth: 210 },
  { key: "assignedList", label: "Assigned list", minWidth: 130 },
  { key: "editAction", label: "Edit action", minWidth: 145, align: "center" },
  { key: "view", label: "View", minWidth: 90, align: "center" },
];

const headerCellSx = {
  bgcolor: "#f6f7f9",
  color: "#212b36",
  fontSize: 11,
  fontWeight: 400,
  lineHeight: "16px",
  whiteSpace: "nowrap",
  borderRight: "1px solid",
  borderColor: "divider",
  px: 1.5,
  py: 1,
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const bodyCellSx = {
  fontSize: 11,
  color: "#111111",
  lineHeight: "16px",
  whiteSpace: "nowrap",
  borderRight: "1px solid",
  borderColor: "divider",
  px: 1.5,
  py: 1,
  height: 36,
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const actionButtonSx = {
  borderRadius: 999,
  px: 1,
  py: 0.25,
  minHeight: 28,
  color: "#ef6c00",
  textTransform: "none",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: 0.2,
};

const LeadCampaignTableSection = () => {
  return (
    <Box component="section" sx={{ width: "100%", position: "relative" }}>
      <TableContainer
        sx={{
          width: "100%",
          overflowX: "auto",
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Table
          size="small"
          stickyHeader
          sx={{
            minWidth: 1640,
            borderCollapse: "separate",
            borderSpacing: 0,
            "& .MuiTableCell-root": {
              borderBottom: "1px solid",
              borderColor: "divider",
            },
          }}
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
                  }}
                >
                  {column.key === "select" ? (
                    <Checkbox
                      size="small"
                      inputProps={{ "aria-label": "Select all leads" }}
                      sx={{ p: 0 }}
                    />
                  ) : (
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 11,
                        fontWeight: 400,
                        color: "#212b36",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {column.label}
                    </Typography>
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
                  >
                    <Typography
                      component="span"
                      sx={{ fontSize: 11, lineHeight: "16px" }}
                    >
                      {row.customerName}
                    </Typography>
                    {row.customerIndicator ? (
                      <ArrowDropUpIcon
                        sx={{ fontSize: 12, color: "#ef6c00" }}
                      />
                    ) : (
                      <Box sx={{ width: 12, height: 12 }} />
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
                    spacing={0.5}
                  >
                    <Box
                      sx={{
                        width: 14,
                        height: 14,
                        borderRadius: "50%",
                        bgcolor: "#ef6c00",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <EditIcon sx={{ fontSize: 8, color: "#fff" }} />
                    </Box>
                    <Typography
                      component="button"
                      type="button"
                      sx={actionButtonSx}
                    >
                      Allocate
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell align="center" sx={bodyCellSx}>
                  <IconButton
                    size="small"
                    aria-label={`View row ${index + 1}`}
                    sx={{
                      width: 28,
                      height: 28,
                      border: "1px solid",
                      borderColor: "#666",
                      borderRadius: "999px",
                      color: "#222",
                    }}
                  >
                    <OpenInFullIcon sx={{ fontSize: 14 }} />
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

export default LeadCampaignTableSection;
