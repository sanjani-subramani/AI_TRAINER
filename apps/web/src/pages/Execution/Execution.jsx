import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import {
  Box,
  Button,
  Card,
  Stack,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { EMPLOYEE_VIEW_CARD_SHADOW } from "../Employee/View/EmployeeViewSectionCard";
import { ActivityLogsSection } from "../MemberView/sections/ActivityLogsSection";
import { MemberDetailsSection } from "../MemberView/sections/MemberDetailsSection";
import { CallAreaSection } from "./sections/CallAreaSection";
import { CampaignQueueSection } from "./sections/CampaignQueueSection";
import { MOCK_QUEUE_LEADS } from "./sections/CampaignQueueSection/mockQueueData";

export const ExecutionView = () => {
  const navigate = useNavigate();
  const [selectedTab, setSelectedTab] = useState("execution");
  const [leads, setLeads] = useState(MOCK_QUEUE_LEADS);
  const [selectedLead, setSelectedLead] = useState(MOCK_QUEUE_LEADS[0]);
  const [isCalling, setIsCalling] = useState(true);

  const handleSelectLead = (lead) => {
    setSelectedLead(lead);
    setIsCalling(true);
  };

  const handleEndCall = () => {
    setIsCalling(false);
  };

  const handleSubmitOutcome = (outcomeData) => {
    // Switch to next queued lead
    const currentIndex = leads.findIndex((l) => l.id === selectedLead?.id);
    const nextIndex = (currentIndex + 1) % leads.length;
    setSelectedLead(leads[nextIndex]);
    setIsCalling(true);
  };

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
        {/* Top Container Card (Matches Figma Node 75302:142187) */}
        <Card
          elevation={0}
          sx={{
            width: "100%",
            borderRadius: "8px",
            boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
            bgcolor: "#FFFFFF",
            p: { xs: 2, md: 2.5 },
          }}
        >
          <Stack spacing={2}>
            {/* Header: < Karthik */}
            <Stack direction="row" spacing={3} alignItems="center">
              <Button
                startIcon={<ArrowBackIosNewIcon sx={{ fontSize: "14px !important" }} />}
                onClick={() => navigate(-1)}
                sx={{
                  color: "#111827",
                  fontWeight: 600,
                  fontSize: "16px",
                  textTransform: "none",
                  p: 0,
                  minWidth: "auto",
                  "&:hover": { bgcolor: "transparent" },
                }}
              >
                Karthik
              </Button>
            </Stack>

            {/* Navigation Tabs: All, Execution (Active Orange Pill), Supervision */}
            <Stack direction="row" spacing={1} alignItems="center">
              <Button
                size="small"
                onClick={() => setSelectedTab("all")}
                sx={{
                  color: selectedTab === "all" ? "#FFFFFF" : "#4B5563",
                  bgcolor: selectedTab === "all" ? "#FF4A00" : "transparent",
                  borderRadius: "20px",
                  px: 2.5,
                  py: 0.4,
                  fontSize: "13px",
                  fontWeight: 600,
                  textTransform: "none",
                  "&:hover": {
                    bgcolor: selectedTab === "all" ? "#E04200" : "#F3F4F6",
                  },
                }}
              >
                All
              </Button>
              <Button
                size="small"
                onClick={() => setSelectedTab("execution")}
                sx={{
                  color: selectedTab === "execution" ? "#FFFFFF" : "#4B5563",
                  bgcolor: selectedTab === "execution" ? "#FF4A00" : "transparent",
                  borderRadius: "20px",
                  px: 2.5,
                  py: 0.4,
                  fontSize: "13px",
                  fontWeight: 600,
                  textTransform: "none",
                  "&:hover": {
                    bgcolor: selectedTab === "execution" ? "#E04200" : "#F3F4F6",
                  },
                }}
              >
                Execution
              </Button>
              <Button
                size="small"
                onClick={() => setSelectedTab("supervision")}
                sx={{
                  color: selectedTab === "supervision" ? "#FFFFFF" : "#4B5563",
                  bgcolor: selectedTab === "supervision" ? "#FF4A00" : "transparent",
                  borderRadius: "20px",
                  px: 2.5,
                  py: 0.4,
                  fontSize: "13px",
                  fontWeight: 600,
                  textTransform: "none",
                  "&:hover": {
                    bgcolor: selectedTab === "supervision" ? "#E04200" : "#F3F4F6",
                  },
                }}
              >
                Supervision
              </Button>
            </Stack>

            {/* Section 1: Call Area Section with Orange Border */}
            <CallAreaSection
              activeLead={selectedLead}
              isCalling={isCalling}
              onEndCall={handleEndCall}
              onSubmitOutcome={handleSubmitOutcome}
            />
          </Stack>
        </Card>

        {/* Section 2: Campaign Queue Section (Ticket 9) */}
        <CampaignQueueSection
          leads={leads}
          selectedLeadId={selectedLead?.id}
          onSelectLead={handleSelectLead}
        />

        {/* Section 3: Member Details Section (Ticket 10) */}
        <MemberDetailsSection
          member={{
            contactNumber: selectedLead?.contactNumber,
            customerName: selectedLead?.customerName,
            address: selectedLead?.address,
            emailId: selectedLead?.emailId,
            product: selectedLead?.product,
            initiator: selectedLead?.initiator,
            wings: selectedLead?.wings,
            branch: selectedLead?.branch,
            allocatedPerson: selectedLead?.allocatedPerson,
            assignedDate: selectedLead?.assignedDate,
            status: selectedLead?.status,
            followUpDate: selectedLead?.followUpDate,
            remarks: selectedLead?.remarks,
            generatedDate: selectedLead?.generatedDate,
          }}
        />

        {/* Section 4: Activity Logs Section (Ticket 11) */}
        <ActivityLogsSection />
      </Stack>
    </Box>
  );
};

export default ExecutionView;
