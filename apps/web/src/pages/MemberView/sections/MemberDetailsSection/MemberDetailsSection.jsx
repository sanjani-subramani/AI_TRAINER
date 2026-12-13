import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Collapse,
  Grid,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";
import { EMPLOYEE_VIEW_CARD_SHADOW } from "../../../Employee/View/EmployeeViewSectionCard";

const DEFAULT_MEMBER_DETAILS = {
  contactNumber: "9876500001",
  customerName: "Deepak R",
  address: "BANGALURU RAJAJINAGAR....",
  emailId: "e@e.com",
  product: "3x30",
  initiator: "ANIL RAO-KCEM9101",
  wings: "Document collection",
  branch: "SMG",
  group: "SMG-R1",
  secondaryAllocatedPerson: "ANIL RAO-KCEM9101",
  primaryAllocatedPerson: "ANIL RAO-KCEM9101",
  assignedDate: "29-01-2025",
  status: "HOT",
  followUpDate: "29-01-2025",
  remarks: "HE IS ELIGIBEL FOR 5*25 CHIT",
  generatedDate: "04 Dec 2021, 01:18 PM",
};

export const MemberDetailsSection = ({
  member = DEFAULT_MEMBER_DETAILS,
  onEdit,
  initialExpanded = true,
}) => {
  const [expanded, setExpanded] = useState(initialExpanded);

  const displayData = { ...DEFAULT_MEMBER_DETAILS, ...member };

  const columns = [
    [
      { label: "Contact number", value: displayData.contactNumber },
      { label: "Customer Name", value: displayData.customerName },
      { label: "Address", value: displayData.address },
      { label: "Email ID", value: displayData.emailId },
    ],
    [
      { label: "Product", value: displayData.product },
      { label: "Initiator", value: displayData.initiator },
      { label: "Wings", value: displayData.wings },
      { label: "Branch", value: displayData.branch },
    ],
    [
      { label: "Group", value: displayData.group },
      { label: "Secondary allocated person", value: displayData.secondaryAllocatedPerson },
      { label: "Primary allocated person", value: displayData.primaryAllocatedPerson },
      { label: "Assigned date", value: displayData.assignedDate },
    ],
    [
      {
        label: "Status",
        value: displayData.status,
        isChip: true,
      },
      { label: "Follow-up date", value: displayData.followUpDate },
      { label: "Remarks", value: displayData.remarks },
    ],
  ];

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: "8px",
        boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
        bgcolor: "#FFFFFF",
        mb: 2.5,
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: 2.5 } }}>
        {/* Header */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: expanded ? 2 : 0 }}
        >
          <Typography
            variant="h6"
            sx={{
              fontSize: "16px",
              fontWeight: 600,
              color: "#111827",
            }}
            data-tour="member-details"
          >
            Member details
          </Typography>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {displayData.generatedDate && (
              <Typography
                variant="body2"
                sx={{
                  fontSize: "13px",
                  color: "#6B7280",
                  fontWeight: 500,
                }}
              >
                Generated Date{" "}
                <Box component="span" sx={{ color: "#111827", fontWeight: 600 }}>
                  {displayData.generatedDate}
                </Box>
              </Typography>
            )}

            {onEdit && (
              <IconButton
                size="small"
                onClick={onEdit}
                aria-label="edit member details"
                sx={{
                  border: "1px solid #E5E7EB",
                  borderRadius: 1.5,
                  p: 0.75,
                  color: "#374151",
                  "&:hover": { bgcolor: "#F9FAFB" },
                }}
              >
                <EditOutlinedIcon sx={{ fontSize: 18 }} />
              </IconButton>
            )}

            <IconButton
              size="small"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={expanded ? "collapse member details" : "expand member details"}
              sx={{
                border: "1px solid #E5E7EB",
                borderRadius: 1.5,
                p: 0.75,
                color: "#374151",
                "&:hover": { bgcolor: "#F9FAFB" },
              }}
            >
              {expanded ? (
                <KeyboardArrowUpIcon sx={{ fontSize: 18 }} />
              ) : (
                <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />
              )}
            </IconButton>
          </Stack>
        </Stack>

        {/* Collapsible Content Grid */}
        <Collapse in={expanded}>
          <Grid container spacing={2.5}>
            {columns.map((columnFields, colIndex) => (
              <Grid item xs={12} sm={6} md={3} key={`col-${colIndex}`}>
                <Stack spacing={2}>
                  {columnFields.map((field) => (
                    <Box key={field.label}>
                      <Typography
                        variant="caption"
                        sx={{
                          fontSize: "12px",
                          color: "#6B7280",
                          display: "block",
                          mb: 0.5,
                          fontWeight: 500,
                        }}
                      >
                        {field.label}
                      </Typography>

                      {field.isChip ? (
                        <Chip
                          label={field.value || "—"}
                          size="small"
                          sx={{
                            bgcolor:
                              field.value === "HOT"
                                ? "#FFECE5"
                                : field.value === "WARM"
                                ? "#FEF3C7"
                                : "#F3F4F6",
                            color:
                              field.value === "HOT"
                                ? "#D9381E"
                                : field.value === "WARM"
                                ? "#D97706"
                                : "#4B5563",
                            fontWeight: 700,
                            fontSize: "12px",
                            height: 24,
                            borderRadius: 1,
                          }}
                        />
                      ) : (
                        <Typography
                          variant="body2"
                          sx={{
                            fontSize: "14px",
                            fontWeight: 600,
                            color: "#111827",
                            wordBreak: "break-word",
                          }}
                        >
                          {field.value || "—"}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Collapse>
      </CardContent>
    </Card>
  );
};

MemberDetailsSection.propTypes = {
  member: PropTypes.shape({
    contactNumber: PropTypes.string,
    customerName: PropTypes.string,
    address: PropTypes.string,
    emailId: PropTypes.string,
    product: PropTypes.string,
    initiator: PropTypes.string,
    wings: PropTypes.string,
    branch: PropTypes.string,
    group: PropTypes.string,
    secondaryAllocatedPerson: PropTypes.string,
    primaryAllocatedPerson: PropTypes.string,
    assignedDate: PropTypes.string,
    status: PropTypes.string,
    followUpDate: PropTypes.string,
    remarks: PropTypes.string,
    generatedDate: PropTypes.string,
  }),
  onEdit: PropTypes.func,
  initialExpanded: PropTypes.bool,
};

export default MemberDetailsSection;
