import AddIcon from "@mui/icons-material/Add";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import SearchIcon from "@mui/icons-material/Search";
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useMemo, useState } from "react";
import { EMPLOYEE_VIEW_CARD_SHADOW } from "../../../Employee/View/EmployeeViewSectionCard";
import { MOCK_QUEUE_LEADS } from "./mockQueueData";

const FILTER_CONTROL_HEIGHT = 36;
const FILTER_CONTROL_SHADOW = "0px 2px 6px 0px rgba(0,0,0,0.2)";
const FILTER_TEXT_SIZE = "13px";
const FILTER_CONTROL_SX = {
  bgcolor: "#FFFFFF",
  boxShadow: FILTER_CONTROL_SHADOW,
  borderRadius: "4px",
  "& .MuiInputLabel-root": { fontSize: FILTER_TEXT_SIZE },
  "& .MuiOutlinedInput-root": { height: FILTER_CONTROL_HEIGHT, fontSize: FILTER_TEXT_SIZE },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "#d0d5dd" },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#98a2b3" },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#072e77" },
};

export const CampaignQueueSection = ({
  leads = MOCK_QUEUE_LEADS,
  selectedLeadId,
  onSelectLead,
  onAddLeads,
  ownerName = "Mohan",
  campaigns,
  selectedCampaignId = "",
  onCampaignChange,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedZone, setSelectedZone] = useState("All");
  const [selectedSubzone, setSelectedSubzone] = useState("All");
  const [selectedBranch, setSelectedBranch] = useState("All");
  const [selectedRoute, setSelectedRoute] = useState("All");
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchSearch =
        !searchTerm ||
        lead.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.contactNumber.includes(searchTerm) ||
        lead.campaignName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchZone = selectedZone === "All" || lead.zone === selectedZone;
      const matchSubzone = selectedSubzone === "All" || lead.subzone === selectedSubzone;
      const matchBranch = selectedBranch === "All" || lead.branch === selectedBranch;
      const matchRoute = selectedRoute === "All" || lead.route === selectedRoute;

      return matchSearch && matchZone && matchSubzone && matchBranch && matchRoute;
    });
  }, [leads, searchTerm, selectedZone, selectedSubzone, selectedBranch, selectedRoute]);

  // TRAINING CLONE: filter options come from the leads in the queue instead of fixed mock values.
  const optionsFor = (key) => [...new Set(leads.map((lead) => lead[key]).filter(Boolean))].sort();
  const selectedCampaign = campaigns?.find((c) => String(c.id) === String(selectedCampaignId));

  const paginatedLeads = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredLeads.slice(start, start + rowsPerPage);
  }, [filteredLeads, page, rowsPerPage]);

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      setSelectedLeadIds(paginatedLeads.map((l) => l.id));
    } else {
      setSelectedLeadIds([]);
    }
  };

  const handleToggleLead = (id) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "8px",
        boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
        bgcolor: "#FFFFFF",
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: { xs: 2, md: 2.5 } } }}>
        <Stack spacing={2}>
          {/* Header Row: Title + Search/Filters + Add leads */}
          <Stack
            direction={{ xs: "column", lg: "row" }}
            alignItems={{ xs: "flex-start", lg: "center" }}
            justifyContent="space-between"
            spacing={1.5}
          >
            <Box>
              <Typography variant="h6" sx={{ fontSize: "16px", fontWeight: 600, color: "#111827" }}>
                {ownerName}&apos;s {selectedCampaign ? selectedCampaign.name : "All campaign"} queue
              </Typography>
              <Typography variant="caption" sx={{ fontSize: "12px", color: "#6B7280" }}>
                {campaigns ? `${leads.length} active lead${leads.length === 1 ? "" : "s"} in your queue` : "00-00-0000, Campaign category"}
              </Typography>
            </Box>

            {/* Search and Filters Bar + Add leads, grouped together on the right */}
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", md: "center" }}
              flexWrap="wrap"
              useFlexGap
            >
              <TextField
              size="small"
              placeholder="Search by name, contact..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 18, color: "#9CA3AF" }} />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 200, ...FILTER_CONTROL_SX }}
            />

            {campaigns && (
              <FormControl size="small" sx={{ minWidth: 170, ...FILTER_CONTROL_SX }} data-tour="execution-campaign-select">
                <InputLabel id="campaign-filter-label" shrink>Campaign</InputLabel>
                <Select
                  labelId="campaign-filter-label"
                  value={selectedCampaignId}
                  label="Campaign"
                  displayEmpty
                  notched
                  onChange={(e) => onCampaignChange && onCampaignChange(e.target.value)}
                >
                  <MenuItem value="">All campaigns</MenuItem>
                  {campaigns.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name} ({c.activeLeads})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <FormControl size="small" sx={{ minWidth: 110, ...FILTER_CONTROL_SX }}>
              <InputLabel id="zone-filter-label">Zone</InputLabel>
              <Select
                labelId="zone-filter-label"
                value={selectedZone}
                label="Zone"
                onChange={(e) => setSelectedZone(e.target.value)}
              >
                <MenuItem value="All">All Zones</MenuItem>
                {optionsFor("zone").map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 120, ...FILTER_CONTROL_SX }}>
              <InputLabel id="subzone-filter-label">Subzone</InputLabel>
              <Select
                labelId="subzone-filter-label"
                value={selectedSubzone}
                label="Subzone"
                onChange={(e) => setSelectedSubzone(e.target.value)}
              >
                <MenuItem value="All">All Subzones</MenuItem>
                {optionsFor("subzone").map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 110, ...FILTER_CONTROL_SX }}>
              <InputLabel id="branch-filter-label">Branch</InputLabel>
              <Select
                labelId="branch-filter-label"
                value={selectedBranch}
                label="Branch"
                onChange={(e) => setSelectedBranch(e.target.value)}
              >
                <MenuItem value="All">All Branches</MenuItem>
                {optionsFor("branch").map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 110, ...FILTER_CONTROL_SX }}>
              <InputLabel id="route-filter-label">Route</InputLabel>
              <Select
                labelId="route-filter-label"
                value={selectedRoute}
                label="Route"
                onChange={(e) => setSelectedRoute(e.target.value)}
              >
                <MenuItem value="All">All Routes</MenuItem>
                {optionsFor("route").map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={onAddLeads}
                sx={{
                  bgcolor: "#FF4A00",
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 600,
                  textTransform: "none",
                  borderRadius: 1.5,
                  flexShrink: 0,
                  "&:hover": { bgcolor: "#E04200" },
                }}
              >
                Add leads
              </Button>
            </Stack>
          </Stack>

          {/* Table Container */}
          <TableContainer
            data-tour="execution-queue"
            component={Paper}
            elevation={0}
            sx={{
              borderRadius: 1.5,
              border: "1px solid #E5E7EB",
              overflowX: "auto",
            }}
          >
            <Table size="small" aria-label="Campaign Queue Table">
              <TableHead sx={{ bgcolor: "#F8FAFC" }}>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      indeterminate={
                        selectedLeadIds.length > 0 &&
                        selectedLeadIds.length < paginatedLeads.length
                      }
                      checked={
                        paginatedLeads.length > 0 &&
                        selectedLeadIds.length === paginatedLeads.length
                      }
                      onChange={handleSelectAll}
                    />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Generated Date
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Contact number
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Customer Name
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Campaign name
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Product
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Branch
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    Leads generated by
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600, fontSize: "12px", color: "#374151" }}>
                    View
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {paginatedLeads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">
                        No leads found in queue matching filters.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedLeads.map((lead) => {
                    const isRowSelected = selectedLeadId === lead.id;
                    const isChecked = selectedLeadIds.includes(lead.id);

                    return (
                      <TableRow
                        key={lead.id}
                        hover
                        selected={isRowSelected}
                        sx={{
                          cursor: "pointer",
                          bgcolor: isRowSelected ? "#FFF9F6" : "inherit",
                          "&.Mui-selected": { bgcolor: "#FFF4EE !important" },
                        }}
                        onClick={() => onSelectLead && onSelectLead(lead)}
                      >
                        <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={isChecked}
                            onChange={() => handleToggleLead(lead.id)}
                          />
                        </TableCell>
                        <TableCell sx={{ fontSize: "12px", color: "#4B5563" }}>
                          {lead.generatedDate}
                        </TableCell>
                        <TableCell sx={{ fontSize: "12px", fontWeight: 600, color: "#111827" }}>
                          {lead.contactNumber}
                        </TableCell>
                        <TableCell sx={{ fontSize: "12px", fontWeight: 600, color: "#111827" }}>
                          {lead.customerName}
                        </TableCell>
                        <TableCell sx={{ fontSize: "12px", color: "#4B5563" }}>
                          {lead.campaignName}
                        </TableCell>
                        <TableCell sx={{ fontSize: "12px", color: "#4B5563" }}>
                          {lead.product}
                        </TableCell>
                        <TableCell sx={{ fontSize: "12px", color: "#4B5563" }}>
                          <Chip label={lead.branch} size="small" sx={{ height: 20, fontSize: "11px" }} />
                        </TableCell>
                        <TableCell sx={{ fontSize: "11px", color: "#6B7280" }}>
                          {lead.leadsGeneratedBy}
                        </TableCell>
                        <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                          <IconButton
                            size="small"
                            onClick={() => onSelectLead && onSelectLead(lead)}
                            aria-label={`View details for ${lead.customerName}`}
                            sx={{
                              width: 28,
                              height: 28,
                              border: "1px solid #D1D5DB",
                              borderRadius: "999px",
                              color: "#374151",
                              backgroundColor: "#FFFFFF",
                              "&:hover": {
                                backgroundColor: "#F3F4F6",
                                color: "#111827",
                              },
                            }}
                          >
                            <OpenInFullIcon sx={{ fontSize: 13 }} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination Footer */}
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredLeads.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </Stack>
      </CardContent>
    </Card>
  );
};

CampaignQueueSection.propTypes = {
  leads: PropTypes.array,
  selectedLeadId: PropTypes.string,
  onSelectLead: PropTypes.func,
  ownerName: PropTypes.string,
  campaigns: PropTypes.array,
  selectedCampaignId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onCampaignChange: PropTypes.func,
  onAddLeads: PropTypes.func,
};

export default CampaignQueueSection;
