import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import {
  Box,
  Chip,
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
import { useLocation, useNavigate } from "react-router-dom";
import { CampaignListPaginationSection } from "../../CampaignList/All/CampaignListPaginationSection";
import { EmployeeViewSectionCard } from "./EmployeeViewSectionCard";
import { ROUTES } from "../../../utils/constants";

const LEAD_COLUMNS = [
  { key: "assignedDate", label: "Assigned date", minWidth: 140 },
  { key: "contactNumber", label: "Contact number", minWidth: 130 },
  { key: "customerName", label: "Customer name", minWidth: 140 },
  { key: "campaignName", label: "Campaign name", minWidth: 140 },
  { key: "campaignStatus", label: "Status", minWidth: 110 },
  { key: "subStatus", label: "Sub-status", minWidth: 110 },
  { key: "product", label: "Product", minWidth: 100 },
  { key: "branch", label: "Branch", minWidth: 90 },
  { key: "action", label: "View", minWidth: 70, align: "center" },
];

const headerCellSx = {
  backgroundColor: "#F8FAFC",
  color: "#212B36",
  fontSize: 12,
  fontWeight: 600,
  lineHeight: "20px",
  borderColor: "#DDE2E4",
  px: 2,
  py: 1.5,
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

const getStatusChipColor = (status) => {
  const s = String(status ?? "").toUpperCase();
  if (s.includes("HOT")) return { bg: "#FEE2E2", color: "#DC2626" };
  if (s.includes("WARM")) return { bg: "#FFEDD5", color: "#EA580C" };
  if (s.includes("COLD")) return { bg: "#E0F2FE", color: "#0284C7" };
  if (s.includes("ACTIVE") || s.includes("CONVERTED")) return { bg: "#DCFCE7", color: "#16A34A" };
  return { bg: "#F1F5F9", color: "#475569" };
};

const StatusChip = ({ label }) => {
  if (!label) return "-";
  const { bg, color } = getStatusChipColor(label);
  return (
    <Chip
      label={label}
      size="small"
      sx={{
        bgcolor: bg,
        color: color,
        fontWeight: 600,
        fontSize: 11,
        height: 24,
        borderRadius: "6px",
      }}
    />
  );
};

const displayValue = (value) => (value ? value : "-");

export const EmployeeViewLeadsSection = ({
  rows = [],
  total = 0,
  page = 0,
  pageSize = 10,
  isLoading = false,
  error = "",
  onPageChange,
}) => {
  const navigate = useNavigate();

  const location = useLocation();

  const handleViewLead = (row) => {
    navigate(ROUTES.memberDetailView, {
      state: {
        lead: {
          contactNumber: row.contactNumber,
          customerName: row.customerName,
          address: row.address,
          emailId: row.emailId,
          product: row.product,
          branch: row.branch,
          status: row.campaignStatus,
          assignedDate: row.assignedDate,
        },
        from: location.pathname,
      },
    });
  };

  return (
    <EmployeeViewSectionCard title="Leads">
      <Stack spacing={2}>
        {error ? (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        ) : null}

        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            width: "100%",
            overflow: "auto",
            border: "1px solid #DDE2E4",
            borderRadius: "8px",
            backgroundColor: "#FFFFFF",
          }}
        >
          <Table stickyHeader size="small" aria-label="Employee lead list table">
            <TableHead>
              <TableRow>
                {LEAD_COLUMNS.map((column) => (
                  <TableCell
                    key={column.key}
                    align={column.align || "left"}
                    sx={{
                      ...headerCellSx,
                      minWidth: column.minWidth,
                    }}
                  >
                    {column.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={LEAD_COLUMNS.length} align="center" sx={{ py: 3 }}>
                    <Typography variant="body2" color="text.secondary">
                      Loading leads...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={LEAD_COLUMNS.length} align="center" sx={{ py: 3 }}>
                    <Typography variant="body2" color="text.secondary">
                      No leads found for this employee.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, index) => (
                  <TableRow
                    key={row.id ?? `${row.contactNumber}-${row.campaignName}-${index}`}
                    hover
                    sx={{
                      "&:hover td": {
                        backgroundColor: "#F8FAFC",
                      },
                    }}
                  >
                    <TableCell sx={bodyCellSx}>{displayValue(row.assignedDate)}</TableCell>
                    <TableCell sx={bodyCellSx}>{displayValue(row.contactNumber)}</TableCell>
                    <TableCell sx={bodyCellSx}>{displayValue(row.customerName)}</TableCell>
                    <TableCell sx={bodyCellSx}>{displayValue(row.campaignName)}</TableCell>
                    <TableCell sx={bodyCellSx}>
                      <StatusChip label={row.campaignStatus} />
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <StatusChip label={row.subStatus} />
                    </TableCell>
                    <TableCell sx={bodyCellSx}>{displayValue(row.product)}</TableCell>
                    <TableCell sx={bodyCellSx}>{displayValue(row.branch)}</TableCell>
                    <TableCell align="center" sx={bodyCellSx}>
                      <IconButton
                        size="small"
                        onClick={() => handleViewLead(row)}
                        aria-label={`View lead details for ${row.customerName || index}`}
                        sx={{
                          width: 28,
                          height: 28,
                          border: "1px solid #D1D5DB",
                          borderRadius: "999px",
                          color: "#374151",
                          backgroundColor: "#FFFFFF",
                          "&:hover": {
                            backgroundColor: "#F3F4F6",
                            borderColor: "#9CA3AF",
                            color: "#111827",
                          },
                        }}
                      >
                        <OpenInFullIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{ pt: 1 }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>
            Total leads count: <Box component="span" sx={{ fontWeight: 600, color: "#111111" }}>{total}</Box>
          </Typography>
          {total > pageSize ? (
            <CampaignListPaginationSection
              totalItems={total}
              itemsPerPage={pageSize}
              currentPage={page + 1}
              onPageChange={(nextPage) => onPageChange?.(nextPage - 1)}
            />
          ) : null}
        </Stack>
      </Stack>
    </EmployeeViewSectionCard>
  );
};

export default EmployeeViewLeadsSection;
