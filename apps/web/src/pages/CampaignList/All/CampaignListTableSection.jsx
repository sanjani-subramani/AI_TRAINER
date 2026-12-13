import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import { useState } from "react";
import {
  Box,
  Checkbox,
  IconButton,
  Paper,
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
    contactNumber: "9876500001",
    customerName: "Arjun M",
    showIndicator: false,
    campaignName: "Facebook",
    campaignStatus: "Active",
    product: "3x30",
    branch: "SMG",
    leadsGeneratedBy: "ANIL RAO-KCEM9101",
    assignedList: "Mohan",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "Facebook",
    campaignStatus: "Active",
    product: "4*40",
    branch: "SMG",
    leadsGeneratedBy: "VINOD S-KCEM9102",
    assignedList: "Mohan",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9876500001",
    customerName: "Meera T",
    showIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Active",
    product: "Paper",
    branch: "SMG",
    leadsGeneratedBy: "ANIL RAO-KCEM9101",
    assignedList: "Mohan",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Kiran D",
    showIndicator: false,
    campaignName: "Facebook",
    campaignStatus: "Active",
    product: "Pens & Pencils",
    branch: "YPR",
    leadsGeneratedBy: "VINOD S-KCEM9102",
    assignedList: "Prakash H",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Naveen S",
    showIndicator: false,
    campaignName: "Instagram",
    campaignStatus: "Active",
    product: "Notebooks",
    branch: "RMN",
    leadsGeneratedBy: "Shyam P-KCEM9103",
    assignedList: "Shyam",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Lakshmi V",
    showIndicator: false,
    campaignName: "Instagram",
    campaignStatus: "Un-allocated",
    product: "",
    branch: "",
    leadsGeneratedBy: "",
    assignedList: "",
    muted: true,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "Instagram",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "RMN",
    leadsGeneratedBy: "Ravi P-KCEM9104",
    assignedList: "Ravi P",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "Instagram",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "DSH",
    leadsGeneratedBy: "Ravi P-KCEM9104",
    assignedList: "Ravi P",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "DSR",
    campaignStatus: "Void",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ravi P-KCEM9104",
    assignedList: "Ravi P",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "DSR",
    campaignStatus: "Void",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ravi P-KCEM9104",
    assignedList: "Prakash H",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Meera T",
    showIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Void",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ravi P-KCEM9104",
    assignedList: "Prakash H",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Meera T",
    showIndicator: false,
    campaignName: "DSR",
    campaignStatus: "Void",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ravi P-KCEM9104",
    assignedList: "Prakash H",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Meera T",
    showIndicator: false,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "VINOD S-KCEM9102",
    assignedList: "VINOD",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Meera T",
    showIndicator: false,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "VINOD S-KCEM9102",
    assignedList: "VINOD",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "VINOD S-KCEM9102",
    assignedList: "VINOD",
    muted: false,
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Arjun M",
    showIndicator: true,
    campaignName: "Whats app",
    campaignStatus: "Inactive",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "VINOD S-KCEM9102",
    assignedList: "VINOD",
    muted: false,
  },
];

const columns = [
  { key: "select", label: "", minWidth: 40, width: 40, align: "center" },
  { key: "generatedDate", label: "Generated Date", minWidth: 160 },
  { key: "contactNumber", label: "Contact number", minWidth: 130 },
  { key: "customerName", label: "Customer Name", minWidth: 150 },
  { key: "campaignName", label: "Campaign name", minWidth: 140 },
  { key: "campaignStatus", label: "Campaign status", minWidth: 140 },
  { key: "product", label: "Product", minWidth: 130 },
  { key: "branch", label: "Branch", minWidth: 80 },
  { key: "leadsGeneratedBy", label: "Leads generated by", minWidth: 260 },
  { key: "assignedList", label: "Assigned list", minWidth: 160 },
  { key: "view", label: "View", minWidth: 90, width: 90, align: "center" },
];

const headerCellSx = {
  backgroundColor: "#F8FAFC",
  color: "#212B36",
  fontSize: 12,
  fontWeight: 400,
  lineHeight: "20px",
  borderColor: "#DDE2E4",
  px: 2,
  py: 1.75,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const bodyCellSx = {
  color: "#111111",
  fontSize: 12,
  fontWeight: 400,
  lineHeight: "20px",
  borderColor: "#DDE2E4",
  px: 2,
  py: 1.25,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  backgroundColor: "#FFFFFF",
};

export const CampaignListTableSection = () => {
  const [selectedRows, setSelectedRows] = useState({});

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      const allSelected = {};
      rows.forEach((_, index) => {
        allSelected[index] = true;
      });
      setSelectedRows(allSelected);
    } else {
      setSelectedRows({});
    }
  };

  const handleSelectRow = (index) => (event) => {
    setSelectedRows((prev) => {
      const newSelected = { ...prev };
      if (event.target.checked) {
        newSelected[index] = true;
      } else {
        delete newSelected[index];
      }
      return newSelected;
    });
  };

  const selectedCount = Object.keys(selectedRows).length;
  const isAllSelected = rows.length > 0 && selectedCount === rows.length;
  const isIndeterminate = selectedCount > 0 && selectedCount < rows.length;

  return (
    <Box component="section" sx={{ width: "100%", position: "relative" }}>
      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          width: "100%",
          overflow: "auto",
          border: "1px solid #DDE2E4",
          borderRadius: 0,
          backgroundColor: "#FFFFFF",
        }}
      >
        <Table
          stickyHeader
          size="small"
          aria-label="Campaign list table"
          sx={{
            minWidth: 1480,
            borderCollapse: "collapse",
            tableLayout: "auto",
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
                    width: column.width,
                  }}
                >
                  {column.key === "select" ? (
                    <Checkbox
                      size="small"
                      checked={isAllSelected}
                      indeterminate={isIndeterminate}
                      onChange={handleSelectAll}
                      inputProps={{ "aria-label": "Select all rows" }}
                      sx={{
                        p: 0,
                        color: "#5E6C84",
                        "&.Mui-checked, &.MuiCheckbox-indeterminate": { color: "#1976d2" },
                      }}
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
              <TableRow
                hover
                key={`${row.contactNumber}-${row.customerName}-${index}`}
                sx={{
                  "& td": {
                    backgroundColor: "#FFFFFF",
                  },
                }}
              >
                <TableCell align="center" sx={bodyCellSx}>
                  <Checkbox
                    size="small"
                    checked={Boolean(selectedRows[index])}
                    onChange={handleSelectRow(index)}
                    inputProps={{ "aria-label": `Select row ${index + 1}` }}
                    sx={{
                      p: 0,
                      color: "#5E6C84",
                      "&.Mui-checked": { color: "#1976d2" },
                    }}
                  />
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.generatedDate}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.contactNumber}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 12,
                        lineHeight: "20px",
                        color: "inherit",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.customerName}
                    </Typography>
                    {row.showIndicator && (
                      <ArrowDropUpIcon
                        sx={{ fontSize: 14, color: "#F97316" }}
                      />
                    )}
                  </Stack>
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.campaignName}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.campaignStatus}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.product}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.branch}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.leadsGeneratedBy}
                </TableCell>
                <TableCell
                  sx={{
                    ...bodyCellSx,
                    color: row.muted ? "#6B7280" : "#111111",
                  }}
                >
                  {row.assignedList}
                </TableCell>
                <TableCell align="center" sx={bodyCellSx}>
                  <IconButton
                    aria-label={`View row ${index + 1}`}
                    size="small"
                    sx={{
                      width: 30,
                      height: 30,
                      border: "1px solid #9CA3AF",
                      borderRadius: "999px",
                      color: row.muted ? "#9CA3AF" : "#374151",
                      backgroundColor: "#FFFFFF",
                    }}
                  >
                    <OpenInFullIcon sx={{ fontSize: 16 }} />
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

export default CampaignListTableSection;
