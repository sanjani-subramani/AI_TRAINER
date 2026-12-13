import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import { Box, Button, Stack } from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { ActivityLogsSection } from "./sections/ActivityLogsSection";
import { MemberDetailsSection } from "./sections/MemberDetailsSection";

export const MemberView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const leadState = location.state?.lead;

  const handleBack = () => {
    navigate(-1);
  };

  const handleEditMember = () => {
    // Open edit drawer or modal
  };

  const handleAddLog = (logEntry) => {
    // Dispatch/handle add log
  };

  const memberData = leadState
    ? {
        contactNumber: leadState.contactNumber,
        customerName: leadState.customerName,
        address: leadState.address,
        emailId: leadState.emailId,
        product: leadState.product,
        initiator: leadState.initiator,
        wings: leadState.wings,
        branch: leadState.branch,
        group: leadState.group,
        secondaryAllocatedPerson: leadState.secondaryAllocatedPerson,
        primaryAllocatedPerson: leadState.primaryAllocatedPerson,
        assignedDate: leadState.assignedDate,
        status: leadState.status || leadState.campaignStatus,
        followUpDate: leadState.followUpDate,
        remarks: leadState.remarks,
        generatedDate: leadState.generatedDate,
      }
    : undefined;

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        minHeight: "100vh",
        bgcolor: "#F4F7FB",
        p: { xs: 2, md: 3 },
      }}
    >
      <Stack spacing={2.5}>
        {/* Back Link / Breadcrumb Action */}
        <Box>
          <Button
            startIcon={<ArrowBackIosNewIcon sx={{ fontSize: "14px !important" }} />}
            onClick={handleBack}
            sx={{
              color: "#111827",
              fontWeight: 700,
              fontSize: "15px",
              textTransform: "none",
              p: 0,
              "&:hover": { bgcolor: "transparent", textDecoration: "underline" },
            }}
          >
            Report
          </Button>
        </Box>

        {/* Section 1: Member Details */}
        <MemberDetailsSection member={memberData} onEdit={handleEditMember} />

        {/* Section 2: Activity Logs */}
        <ActivityLogsSection onAddLog={handleAddLog} />
      </Stack>
    </Box>
  );
};

export default MemberView;
