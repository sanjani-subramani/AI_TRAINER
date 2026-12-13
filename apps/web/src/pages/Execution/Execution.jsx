import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import {
  Alert,
  Box,
  Button,
  Card,
  Snackbar,
  Stack,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EMPLOYEE_VIEW_CARD_SHADOW } from "../Employee/View/EmployeeViewSectionCard";
import { ActivityLogsSection } from "../MemberView/sections/ActivityLogsSection";
import { MemberDetailsSection } from "../MemberView/sections/MemberDetailsSection";
import { CallAreaSection } from "./sections/CallAreaSection";
import { CampaignQueueSection } from "./sections/CampaignQueueSection";
import { executionService } from "../../services/execution/executionService";
import { toActivityGroups } from "../../services/execution/activityMapper";
import { PracticeCallPanel } from "../../trainer/PracticeCall";

// TRAINING CLONE: the real page runs on mockQueueData.js. Here the queue, calls (simulated), dispositions and the
// activity log come from the clone backend (/trainer/crm/*). See docs/REAL_CODE_CHANGES.md.
export const ExecutionView = () => {
  const navigate = useNavigate();
  const [selectedTab, setSelectedTab] = useState("execution");
  const [leads, setLeads] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [campaignId, setCampaignId] = useState("");
  const [agentName, setAgentName] = useState("");
  const [selectedLead, setSelectedLead] = useState(null);
  const [isCalling, setIsCalling] = useState(false);
  const [callRecord, setCallRecord] = useState(null);
  const [activityGroups, setActivityGroups] = useState([{ id: "today-empty", dateTitle: "Today", isEmpty: true }]);
  const [errorMessage, setErrorMessage] = useState("");
  // TRAINING CLONE: Compliance Guard warning on what the trainee wrote (saved anyway, never blocked).
  const [complianceWarning, setComplianceWarning] = useState("");
  const warnIfFlagged = (saved) => {
    const flags = saved?.compliance?.flags || [];
    if (flags.length) {
      setComplianceWarning(`Compliance Guard: ${flags.map((f) => `“${f.quote}” - ${f.why}`).join("; ")}`);
    }
  };

  const loadActivity = useCallback(async (lead) => {
    if (!lead) {
      setActivityGroups([{ id: "today-empty", dateTitle: "Today", isEmpty: true }]);
      return;
    }
    try {
      const activity = await executionService.getActivity(lead.campaignId, lead.leadId);
      setActivityGroups(toActivityGroups(activity));
    } catch (error) {
      setErrorMessage(error.message);
    }
  }, []);

  const loadQueue = useCallback(async (nextCampaignId, keepLeadId) => {
    try {
      const queue = await executionService.getQueue(nextCampaignId);
      setLeads(queue.leads);
      setCampaigns(queue.campaigns);
      setAgentName(queue.employeeName || "");
      const keep = queue.leads.find((l) => l.id === keepLeadId);
      return { leads: queue.leads, keep };
    } catch (error) {
      setErrorMessage(error.message);
      return { leads: [], keep: undefined };
    }
  }, []);

  useEffect(() => {
    loadQueue(campaignId).then(({ leads: loaded }) => {
      setSelectedLead((current) => loaded.find((l) => l.id === current?.id) || loaded[0] || null);
    });
  }, [campaignId, loadQueue]);

  useEffect(() => {
    loadActivity(selectedLead);
  }, [selectedLead?.id, loadActivity]);

  const finishCall = async () => {
    if (callRecord && !callRecord.endTime) {
      try {
        const ended = await executionService.endCall(callRecord.id);
        setCallRecord(ended);
        return ended;
      } catch (error) {
        setErrorMessage(error.message);
      }
    }
    return callRecord;
  };

  // Calls are SIMULATED: starting a call only creates a call record; nothing is dialled.
  const startCall = async (lead) => {
    if (!lead) return;
    try {
      const record = await executionService.startCall({ campaignId: lead.campaignId, leadId: lead.leadId });
      setCallRecord(record);
      setIsCalling(true);
      return record;
    } catch (error) {
      setErrorMessage(error.message);
      return null;
    }
  };

  // TRAINING CLONE: a practice call with the AI customer uses the same simulated call record.
  const startPracticeCall = async (lead) => {
    if (isCalling && callRecord && !callRecord.endTime && callRecord.leadId === lead.leadId) return callRecord;
    if (isCalling) await finishCall();
    return startCall(lead);
  };

  const handleSelectLead = async (lead) => {
    if (isCalling) {
      await finishCall();
    }
    setSelectedLead(lead);
    await startCall(lead);
  };

  const handleEndCall = async () => {
    setIsCalling(false);
    await finishCall();
    loadActivity(selectedLead);
  };

  const handleSubmitOutcome = async (outcomeData) => {
    if (!selectedLead) {
      setErrorMessage("Pick a lead from the queue first.");
      return false;
    }
    const ended = isCalling ? await finishCall() : callRecord;
    setIsCalling(false);
    try {
      const saved = await executionService.saveDisposition({
        campaignId: selectedLead.campaignId,
        leadId: selectedLead.leadId,
        outcome: outcomeData.outcome,
        interestLevel: outcomeData.interestLevel,
        followUpDate: outcomeData.followUpDate,
        productInterest: outcomeData.productInterest,
        notes: outcomeData.notes,
        duration: outcomeData.duration,
        callRecordId: ended && ended.leadId === selectedLead.leadId ? ended.id : undefined,
      });
      warnIfFlagged(saved);
    } catch (error) {
      setErrorMessage(error.message);
      return false;
    }
    const currentIndex = leads.findIndex((l) => l.id === selectedLead.id);
    const { leads: reloaded, keep } = await loadQueue(campaignId, selectedLead.id);
    if (outcomeData.proceedToNext && reloaded.length > 0) {
      // Switch to next queued lead
      const nextLead = reloaded[(Math.max(currentIndex, 0) + 1) % reloaded.length];
      setSelectedLead(nextLead);
      await startCall(nextLead);
    } else {
      setSelectedLead(keep || selectedLead);
      loadActivity(keep || selectedLead);
    }
    return true;
  };

  // Comments, attachments and simulated WhatsApp / SMS / Email go to the lead's activity log.
  const handleAddLog = async (entry) => {
    if (!selectedLead || !entry || entry.type === "disposition") return;
    const { campaignId: cid, leadId } = selectedLead;
    try {
      if (entry.type === "comment") {
        warnIfFlagged(await executionService.addMessage(cid, leadId, { type: "COMMENT", text: entry.text }));
      } else if (entry.type === "whatsapp" || entry.type === "sms") {
        warnIfFlagged(await executionService.addMessage(cid, leadId, { type: entry.type.toUpperCase(), text: entry.text }));
      } else if (entry.type === "email") {
        warnIfFlagged(await executionService.addMessage(cid, leadId, {
          type: "EMAIL", subject: entry.subject, text: entry.body,
        }));
      } else if (entry.type === "attachment") {
        const files = entry.files ? Array.from(entry.files) : entry.file ? [entry.file] : [];
        for (const file of files) {
          await executionService.addAttachment(cid, leadId, file);
        }
      }
      loadActivity(selectedLead);
    } catch (error) {
      setErrorMessage(error.message);
    }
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
            {/* Header: < Mohan */}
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
                {agentName || "Execution"}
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
              onAddLog={handleAddLog}
              agentName={agentName}
              callStartedAt={callRecord?.startTime}
            />
            {/* TRAINING CLONE: AI Trainer practice call (apps/web/src/trainer/PracticeCall). */}
            <PracticeCallPanel lead={selectedLead} onStartCall={startPracticeCall} onEndCall={handleEndCall} />
          </Stack>
        </Card>

        {/* Section 2: Campaign Queue Section (Ticket 9) */}
        <CampaignQueueSection
          leads={leads}
          selectedLeadId={selectedLead?.id}
          onSelectLead={handleSelectLead}
          ownerName={agentName || "My"}
          campaigns={campaigns}
          selectedCampaignId={campaignId}
          onCampaignChange={setCampaignId}
        />

        {/* Section 3: Member Details Section (Ticket 10) */}
        <MemberDetailsSection
          member={{
            contactNumber: selectedLead?.contactNumber,
            customerName: selectedLead?.customerName,
            address: selectedLead?.address,
            emailId: selectedLead?.emailId,
            product: selectedLead?.product,
            wings: selectedLead?.wings,
            branch: selectedLead?.branch,
            allocatedPerson: selectedLead?.allocatedPerson,
            // TRAINING CLONE: pass every field so the section's built-in sample values never show.
            initiator: selectedLead?.initiator ?? "",
            group: selectedLead?.route ?? "",
            primaryAllocatedPerson: selectedLead?.allocatedPerson ?? "",
            secondaryAllocatedPerson: "",
            assignedDate: selectedLead?.assignedDate,
            status: selectedLead?.status,
            followUpDate: selectedLead?.followUpDate,
            remarks: selectedLead?.remarks,
            generatedDate: selectedLead?.generatedDate,
          }}
        />

        {/* Section 4: Activity Logs Section (Ticket 11) */}
        <ActivityLogsSection activityGroups={activityGroups} onAddLog={handleAddLog} />
      </Stack>

      <Snackbar
        open={Boolean(errorMessage)}
        autoHideDuration={6000}
        onClose={() => setErrorMessage("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Alert severity="error" onClose={() => setErrorMessage("")} sx={{ width: "100%" }}>
          {errorMessage}
        </Alert>
      </Snackbar>
      <Snackbar
        open={Boolean(complianceWarning)}
        autoHideDuration={10000}
        onClose={() => setComplianceWarning("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="warning" onClose={() => setComplianceWarning("")} sx={{ width: "100%" }}
          data-testid="compliance-warning">
          {complianceWarning}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ExecutionView;
