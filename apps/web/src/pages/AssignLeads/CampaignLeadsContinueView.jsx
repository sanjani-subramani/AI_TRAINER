import { Box, Button, Stack, Typography } from "@mui/material";

export const CampaignLeadsContinueView = ({
  onClose,
  onProceed,
  selectedLeadCount = 0,
  selectedEmployeeCount = 0,
}) => {
  const generateConfirmationText = (leads, employees) => {
    if (leads === 0 || employees === 0) {
      const lText = leads === 1 ? "1 lead" : `${leads} leads`;
      const eText = employees === 1 ? "1 employee" : `${employees} employees`;
      return `You have selected ${lText} and ${eText}.`;
    }

    const leadText = leads === 1 ? "1 lead" : `${leads} leads`;
    const employeeText = employees === 1 ? "1 employee" : `${employees} employees`;
    
    let assignmentText = "";
    
    if (leads === 1 && employees === 1) {
      assignmentText = "The selected lead will be assigned to the selected employee.";
    } else if (leads > 1 && employees === 1) {
      assignmentText = `All ${leads} leads will be assigned to the selected employee.`;
    } else if (leads === 1 && employees > 1) {
      const remaining = employees - 1;
      const remainingText = remaining === 1 ? "remaining employee" : `remaining ${remaining} employees`;
      assignmentText = `The lead will be assigned to the first selected employee. The ${remainingText} will not receive any lead.`;
    } else if (leads > 1 && employees > 1) {
      if (leads < employees) {
        const remaining = employees - leads;
        const remainingText = remaining === 1 ? "remaining employee" : `remaining ${remaining} employees`;
        assignmentText = `The leads will be assigned to the first ${leads} selected employees. The ${remainingText} will not receive any lead.`;
      } else {
        assignmentText = `All ${leads} leads will be distributed among the selected employees.`;
      }
    }
    
    return `You have selected ${leadText} and ${employeeText}. ${assignmentText}`;
  };

  const confirmationText = generateConfirmationText(selectedLeadCount, selectedEmployeeCount);

  return (
    <Box
      component="section"
      sx={{
        bgcolor: "#FFFFFF",
        borderRadius: 3,
        boxShadow: "0px 2px 8px rgba(16, 24, 40, 0.18)",
        px: { xs: 3, sm: 4.5 },
        py: { xs: 3, sm: 4.5 },
        width: "100%",
      }}
    >
      <Stack spacing={4}>
        <Stack spacing={2}>
          <Typography
            component="h1"
            sx={{
              color: "#111827",
              fontSize: { xs: 24, sm: 28 },
              lineHeight: 1.2,
              fontWeight: 600,
              letterSpacing: "-0.01em",
            }}
          >
            Are you sure you want to continue?
          </Typography>
          <Typography
            component="p"
            sx={{
              color: "#475467",
              fontSize: 16,
              lineHeight: 1.5,
            }}
          >
            {confirmationText}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          spacing={2}
          justifyContent="flex-end"
          alignItems="center"
        >
          <Button
            type="button"
            variant="outlined"
            sx={{
              minWidth: 108,
              px: 2.5,
              py: 1.25,
              borderRadius: 1.5,
              borderColor: "#D0D5DD",
              color: "#344054",
              bgcolor: "#FFFFFF",
              fontSize: 16,
              fontWeight: 600,
              textTransform: "none",
              "&:hover": {
                borderColor: "#C6CBD3",
                bgcolor: "#F9FAFB",
              },
            }}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="contained"
            disabled={selectedLeadCount === 0}
            sx={{
              minWidth: 120,
              px: 2.75,
              py: 1.25,
              borderRadius: 1.5,
              background: selectedLeadCount === 0 ? "#E0E0E0" : "linear-gradient(180deg, #FF5B14 0%, #F6B556 100%)",
              color: selectedLeadCount === 0 ? "#9E9E9E" : "#FFFFFF",
              fontSize: 16,
              fontWeight: 600,
              textTransform: "none",
              "&:hover": {
                background: selectedLeadCount === 0 ? "#E0E0E0" : "linear-gradient(180deg, #F25410 0%, #E9AB4E 100%)",
              },
              "&.Mui-disabled": {
                background: "#E0E0E0",
                color: "#9E9E9E",
              },
            }}
            onClick={onProceed}
          >
            Proceed
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};


// npm test -- src/pages/AssignLeads/CampaignLeadsContinueView.test.jsx
