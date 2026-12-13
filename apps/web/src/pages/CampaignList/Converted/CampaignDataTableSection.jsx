import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import OpenInFullOutlinedIcon from "@mui/icons-material/OpenInFullOutlined";
import {
  Box,
  Button,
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
import React from "react";

const rows = [
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "8618407477",
    customerName: "Suresh",
    customerFlag: false,
    campaignName: "Facebook",
    campaignStatus: "Converted",
    product: "3x30",
    branch: "SMG",
    leadsGeneratedBy: "KISHORE KUMAR D K-KCEM2452",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "Facebook",
    campaignStatus: "Converted",
    product: "4*40",
    branch: "SMG",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "8618407477",
    customerName: "Radha K",
    customerFlag: false,
    campaignName: "DSR",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SMG",
    leadsGeneratedBy: "KISHORE KUMAR D K-KCEM2452",
    assignedList: "Karthik",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Sangam B",
    customerFlag: false,
    campaignName: "Facebook",
    campaignStatus: "Converted",
    product: "Pens & Pencils",
    branch: "YPR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Ramesh A R",
    customerFlag: false,
    campaignName: "Instagram",
    campaignStatus: "Converted",
    product: "Notebooks",
    branch: "RMN",
    leadsGeneratedBy: "Shriram N-KCEM2565",
    assignedList: "Shriram",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Rama G",
    customerFlag: false,
    campaignName: "Instagram",
    campaignStatus: "Converted",
    product: "Pens & Pencils",
    branch: "RMN",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "Instagram",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "RMN",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "Instagram",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "DSH",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "DSR",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Ram N",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "DSR",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerFlag: false,
    campaignName: "DSR",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerFlag: false,
    campaignName: "DSR",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "Ram N-KCEM2565",
    assignedList: "Sandesh H.P",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerFlag: false,
    campaignName: "Whats app",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Radha K",
    customerFlag: false,
    campaignName: "Whats app",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "Whats app",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
  {
    generatedDate: "31-01-2025 13:03:09",
    contactNumber: "9000000000",
    customerName: "Suresh",
    customerFlag: true,
    campaignName: "Whats app",
    campaignStatus: "Converted",
    product: "Paper",
    branch: "SGR",
    leadsGeneratedBy: "JAGADEESH N-KCEM2565",
    assignedList: "JAGADEESH",
  },
];

const columns = [
  { key: "generatedDate", label: "Generated Date", minWidth: 150 },
  { key: "contactNumber", label: "Contact number", minWidth: 120 },
  { key: "customerName", label: "Customer Name", minWidth: 140 },
  { key: "campaignName", label: "Campaign name", minWidth: 120 },
  { key: "campaignStatus", label: "Campaign status", minWidth: 130 },
  { key: "product", label: "Product", minWidth: 100 },
  { key: "branch", label: "Branch", minWidth: 70 },
  { key: "leadsGeneratedBy", label: "Leads generated by", minWidth: 190 },
  { key: "assignedList", label: "Assigned list", minWidth: 120 },
];

const headerCellSx = {
  backgroundColor: "#f5f5f5",
  color: "#212b36",
  fontSize: 12,
  fontWeight: 400,
  lineHeight: "20px",
  borderColor: "#d9d9d9",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  px: 1.5,
  py: 1.25,
};

const bodyCellSx = {
  fontSize: 11,
  color: "#111111",
  lineHeight: "20px",
  borderColor: "#d9d9d9",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  px: 1.5,
  py: 1,
};

const rowHeight = 39;

const CampaignDataTableSection = () => {
  const [selectedRows, setSelectedRows] = React.useState([]);

  const allSelected = selectedRows.length === rows.length;
  const someSelected = selectedRows.length > 0 && !allSelected;

  const handleSelectAll = (event) => {
    setSelectedRows(event.target.checked ? rows.map((_, index) => index) : []);
  };

  const handleSelectRow = (index) => {
    setSelectedRows((prev) =>
      prev.includes(index)
        ? prev.filter((item) => item !== index)
        : [...prev, index],
    );
  };

  return (
    <Box component="section" sx={{ width: "100%", position: "relative" }}>
      <Typography
        component="p"
        sx={{
          mb: 1.5,
          fontSize: 13,
          color: "text.secondary",
          visibility: "hidden",
          height: 0,
          overflow: "hidden",
        }}
      >
        Campaign leads data table with selection, allocation, and view actions
      </Typography>
      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          width: "100%",
          overflowX: "auto",
          border: "1px solid #d9d9d9",
          borderRadius: 0,
          backgroundColor: "#fff",
        }}
      >
        <Table
          stickyHeader
          aria-label="Campaign data table"
          sx={{
            minWidth: 1660,
            tableLayout: "auto",
            "& .MuiTableRow-root": { height: rowHeight },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell
                padding="checkbox"
                sx={{ ...headerCellSx, minWidth: 48, width: 48 }}
              >
                <Checkbox
                  indeterminate={someSelected}
                  checked={allSelected}
                  onChange={handleSelectAll}
                  size="small"
                  inputProps={{ "aria-label": "Select all rows" }}
                  sx={{ p: 0.5 }}
                />
              </TableCell>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  sx={{ ...headerCellSx, minWidth: column.minWidth }}
                >
                  {column.label}
                </TableCell>
              ))}

              <TableCell sx={{ ...headerCellSx, minWidth: 130 }}>
                Edit action
              </TableCell>
              <TableCell sx={{ ...headerCellSx, minWidth: 90 }}>View</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, index) => {
              const isSelected = selectedRows.includes(index);

              return (
                <TableRow
                  hover
                  key={`${row.contactNumber}-${index}`}
                  selected={isSelected}
                >
                  <TableCell
                    padding="checkbox"
                    sx={{ ...bodyCellSx, width: 48 }}
                  >
                    <Checkbox
                      checked={isSelected}
                      onChange={() => handleSelectRow(index)}
                      size="small"
                      inputProps={{ "aria-label": `Select row ${index + 1}` }}
                      sx={{ p: 0.5 }}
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
                          fontSize: 11,
                          color: "#111111",
                          lineHeight: "20px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.customerName}
                      </Typography>
                      {row.customerFlag && (
                        <ArrowDropUpIcon
                          sx={{ fontSize: 14, color: "#f97316", flexShrink: 0 }}
                        />
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell sx={bodyCellSx}>{row.campaignName}</TableCell>
                  <TableCell sx={bodyCellSx}>{row.campaignStatus}</TableCell>
                  <TableCell sx={bodyCellSx}>{row.product}</TableCell>
                  <TableCell sx={bodyCellSx}>{row.branch}</TableCell>
                  <TableCell sx={bodyCellSx}>{row.leadsGeneratedBy}</TableCell>
                  <TableCell sx={bodyCellSx}>{row.assignedList}</TableCell>
                  <TableCell sx={bodyCellSx}>
                    <Button
                      variant="text"
                      size="small"
                      startIcon={
                        <Box
                          sx={{
                            width: 16,
                            height: 16,
                            borderRadius: "50%",
                            backgroundColor: "#f97316",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <EditOutlinedIcon
                            sx={{ fontSize: 10, color: "#fff" }}
                          />
                        </Box>
                      }
                      onClick={() => {}}
                      sx={{
                        minWidth: 0,
                        p: 0,
                        color: "#f97316",
                        fontSize: 12,
                        fontWeight: 600,
                        letterSpacing: "0.5px",
                        textTransform: "none",
                        justifyContent: "flex-start",
                        "& .MuiButton-startIcon": {
                          mr: 0.75,
                          ml: 0,
                        },
                      }}
                    >
                      Allocate
                    </Button>
                  </TableCell>
                  <TableCell sx={bodyCellSx}>
                    <IconButton
                      aria-label={`View details for row ${index + 1}`}
                      onClick={() => {}}
                      size="small"
                      sx={{
                        width: 32,
                        height: 32,
                        border: "1px solid #8b8b8b",
                        borderRadius: "16px",
                        color: "#222",
                        backgroundColor: "#fff",
                      }}
                    >
                      <OpenInFullOutlinedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default CampaignDataTableSection;
