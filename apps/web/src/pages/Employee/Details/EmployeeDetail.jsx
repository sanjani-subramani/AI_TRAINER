import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  Box,
  Chip,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import  EmployeeInformationFieldsSection  from "./EmployeeInformationFieldsSection";
import  EmployeeInformationHeaderSection  from "./EmployeeInformationHeaderSection";
import  EmployeeInformationSection  from "./EmployeeInformationSection";
import  EmploymentTypeSection  from "./EmploymentTypeSection";
import  ExecutionSection  from "./ExecutionSection";
import  FirstExecutionSection  from "./FirstExecutionSection";
import  FirstSupervisorSection  from "./FirstSupervisorSection";
import  FormFooterSection  from "./FormFooterSection";
import  SecondExecutionSection  from "./SecondExecutionSection";
import  SecondSupervisorSection  from "./SecondSupervisorSection";
import  SubscriberPermissionTagListSection  from "./SubscriberPermissionTagListSection";
import  SubscriberViewsPermissionSection  from "./SubscriberViewsPermissionSection";
import  SupervisorSection  from "./SupervisorSection";
import  WorkingLocationSection  from "./WorkingLocationSection";

const _executionRows = [{ title: "1st Execution" }, { title: "2nd Execution" }];

const _supervisorRows = [
  { title: "1st Supervisor" },
  { title: "2nd Supervisor" },
];

const permissionTags = ["YPR", "SGR", "SMG"];

const LabeledValueField = ({ label, value, dataId }) => (
  <Box
    data-id={dataId}
    sx={{
      width: { xs: "100%", sm: 362 },
      maxWidth: "100%",
    }}
  >
    <Box
      component="fieldset"
      sx={{
        m: 0,
        p: 0,
        px: 2,
        py: 1.75,
        minHeight: 56,
        borderColor: "grey.400",
        borderWidth: 1,
        borderStyle: "solid",
        borderRadius: 1,
      }}
    >
      <Typography
        component="legend"
        sx={{
          px: 0.5,
          mx: 0.5,
          color: "text.secondary",
          fontSize: 12,
          lineHeight: 1,
        }}
      >
        {label}
      </Typography>
      <Typography variant="body2" color="text.primary">
        {value}
      </Typography>
    </Box>
  </Box>
);

const SectionRow = ({ title, dataId }) => (
  <Stack
    data-id={dataId}
    direction="row"
    alignItems="center"
    justifyContent="space-between"
    spacing={2}
    sx={{ width: "100%" }}
  >
    <Typography variant="body2" color="text.secondary">
      {title}
    </Typography>
    <IconButton size="small" aria-label={`delete ${title.toLowerCase()}`}>
      <DeleteOutlineIcon fontSize="small" />
    </IconButton>
  </Stack>
);

const EmployeeDetailView = () => {
  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        bgcolor: "background.paper",
        borderRadius: 3,
        px: { xs: 2, md: 2.5 },
        pt: 1.25,
        pb: 5,
      }}
    >
      <Stack spacing={2.75} sx={{ width: "100%" }}>
        <EmploymentTypeSection />
        <Divider />
        <EmployeeInformationSection />
        <EmployeeInformationHeaderSection />
        <EmployeeInformationFieldsSection />
        <WorkingLocationSection />
        <ExecutionSection />
        <LabeledValueField
          label="Working at branch"
          value="Corporate office"
          dataId="working-at-branch"
        />
        <FirstExecutionSection />
        <Divider />
        <SectionRow title="1st Execution" dataId="first-execution-row" />
        <SecondExecutionSection />
        <LabeledValueField
          label="Minimum target"
          value="50 lakhs"
          dataId="execution-minimum-target-1"
        />
        <SectionRow title="2nd Execution" dataId="second-execution-row" />
        <SupervisorSection />
        <LabeledValueField
          label="Minimum target"
          value="50 lakhs"
          dataId="execution-minimum-target-2"
        />
        <FirstSupervisorSection />
        <Divider />
        <SectionRow title="1st Supervisor" dataId="first-supervisor-row" />
        <SecondSupervisorSection />
        <LabeledValueField
          label="Minimum target"
          value="20 crore"
          dataId="supervisor-minimum-target-1"
        />
        <SectionRow title="2nd Supervisor" dataId="second-supervisor-row" />
        <SubscriberViewsPermissionSection />
        <LabeledValueField
          label="Minimum target"
          value="20 crore"
          dataId="supervisor-minimum-target-2"
        />
        <SubscriberPermissionTagListSection />
        <Divider />
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {permissionTags.map((tag) => (
            <Chip
              key={tag}
              label={tag}
              variant="outlined"
              deleteIcon={<CloseIcon />}
              onDelete={() => {}}
              sx={{
                borderRadius: 999,
              }}
            />
          ))}
        </Stack>
        <FormFooterSection />
      </Stack>
    </Box>
  );
};

export default EmployeeDetailView;
