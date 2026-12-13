import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Box,
  Chip,
  Divider,
  Grid,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import  EmployeeDetailPageSection  from "./EmployeeDetailPageSection";
import  EmployeeInfoHeaderSection  from "./EmployeeInfoHeaderSection";
import  EmployeeProfileDetailSection  from "./EmployeeProfileDetailSection";
import  EmployeeWorkAssignmentSection  from "./EmployeeWorkAssignmentSection";
import  ProfileHeaderSection  from "./ProfileHeaderSection";
import  ProfileSummarySection  from "./ProfileSummarySection";
import  ProfileTabsSection  from "./ProfileTabsSection";
import  SubscriberViewsPermissionSection  from "./SubscriberViewsPermissionSection";

const topStats = [
  { label: "Number of chits", value: "03" },
  { label: "Total due amount", value: "50000", valueColor: "warning.main" },
  { label: "Wallet balance", value: "5000", action: "Add more" },
];

const employeeInfo = [
  { label: "Employee ID", value: "123456" },
  { label: "Email ID", value: "name@mykcpl.com" },
  { label: "Department (Main)", value: "Sales" },
  { label: "Department (Sub)", value: "Direct sales" },
];

const bankDetailsRowOne = [
  { label: "Bank Name", value: "UNION BANK" },
  { label: "Bank Account No", value: "520101224911674" },
  { label: "Ifsc", value: "911674" },
  { label: "Provident Fund No", value: "PYPNY15801910000010038" },
];

const bankDetailsRowTwo = [
  { label: "Grade", value: "UAN 101066352070" },
  { label: "ESIC IP", value: "4939334013" },
];

const workingLocation = [
  { label: "Working at branch", value: "Corporate office" },
];

const executionSections = [
  {
    title: "1st Execution",
    fields: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department", value: "Direct sales" },
      { label: "Execution  at branch", value: "Corporate office" },
      { label: "Execution at Route", value: "Corporate office- R1" },
    ],
    target: { label: "Minimum target", value: "50 lakhs" },
  },
  {
    title: "2nd Execution",
    fields: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department", value: "Direct sales" },
      { label: "Execution  at branch", value: "Corporate office" },
      { label: "Execution at Route", value: "Corporate office- R1" },
    ],
    target: { label: "Minimum target", value: "50 lakhs" },
  },
];

const supervisorSections = [
  {
    title: "1st Supervisor",
    fields: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department (Sub)", value: "Direct sales" },
      { label: "Hierarchy level", value: "Subzone" },
      { label: "Subzone", value: "A1" },
    ],
    target: { label: "Minimum target", value: "20 crore" },
  },
  {
    title: "2nd Supervisor",
    fields: [
      { label: "Department (Main)", value: "Sales" },
      { label: "Department (Sub)", value: "-" },
      { label: "Hierarchy level", value: "Zone" },
      { label: "Zone", value: "Ka-Zone 1" },
    ],
    target: { label: "Minimum target", value: "20 crore" },
  },
];

const permissionChips = ["YPR", "SGR", "SMG"];

const DataField = ({ label, value, valueColor = "text.primary", action }) => (
  <Stack spacing={0.5} minWidth={0}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
      <Typography variant="body1" color={valueColor}>
        {value}
      </Typography>
      {action ? (
        <Link
          component="button"
          type="button"
          underline="always"
          color="warning.main"
          sx={{ typography: "body1" }}
        >
          {action}
        </Link>
      ) : null}
    </Stack>
  </Stack>
);

export default function EmployeeProfile() {
  return (
    <Box component="main" sx={{ width: "100%", bgcolor: "grey.100" }}>
      
      <Box sx={{ px: { xs: 2, md: 4 }, py: 3 }}>
        <Stack spacing={3}>
          <EmployeeWorkAssignmentSection />
          <Stack direction="row" spacing={1} alignItems="center">
            <ExpandMoreIcon fontSize="small" />
            <Typography variant="body1" color="text.primary">
              New member entry
            </Typography>
          </Stack>
          <Paper elevation={1} sx={{ borderRadius: 2, overflow: "hidden" }}>
            <Box sx={{ p: 2.5 }}>
              <Stack spacing={3}>
                <Grid container spacing={3} alignItems="flex-start">
                  <Grid item xs={12} lg>
                    <Stack spacing={3}>
                      <ProfileHeaderSection />
                      <ProfileSummarySection />
                      <ProfileTabsSection />
                      <Grid container spacing={2.5}>
                        {topStats.map((item) => (
                          <Grid item xs={12} sm={6} md={4} key={item.label}>
                            <DataField
                              label={item.label}
                              value={item.value}
                              valueColor={item.valueColor}
                              action={item.action}
                            />
                          </Grid>
                        ))}
                      </Grid>
                    </Stack>
                  </Grid>
                </Grid>
              </Stack>
            </Box>
            <EmployeeInfoHeaderSection />
          </Paper>
          <Paper
            elevation={0}
            sx={{ borderRadius: 3, bgcolor: "common.white", p: 2.5 }}
          >
            <Stack spacing={3}>
              <EmployeeProfileDetailSection />
              <Divider />
              <Grid container spacing={2.5}>
                {employeeInfo.map((item) => (
                  <Grid item xs={12} sm={6} lg={3} key={item.label}>
                    <DataField label={item.label} value={item.value} />
                  </Grid>
                ))}
              </Grid>
              <SubscriberViewsPermissionSection />
              <Grid container spacing={2.5}>
                {bankDetailsRowOne.map((item) => (
                  <Grid item xs={12} sm={6} lg={3} key={item.label}>
                    <DataField label={item.label} value={item.value} />
                  </Grid>
                ))}
              </Grid>
              <Grid container spacing={2.5}>
                {bankDetailsRowTwo.map((item) => (
                  <Grid item xs={12} sm={6} lg={3} key={item.label}>
                    <DataField label={item.label} value={item.value} />
                  </Grid>
                ))}
              </Grid>
              <Typography variant="subtitle1" color="text.primary">
                Working Location*
              </Typography>
              <Divider />
              <Grid container spacing={2.5}>
                {workingLocation.map((item) => (
                  <Grid item xs={12} sm={6} lg={3} key={item.label}>
                    <DataField label={item.label} value={item.value} />
                  </Grid>
                ))}
              </Grid>
              <Typography variant="subtitle1" color="text.primary">
                Execution for
              </Typography>
              <Divider />
              <Stack spacing={3}>
                {executionSections.map((section) => (
                  <Stack spacing={2} key={section.title}>
                    <Typography variant="body2" color="text.secondary">
                      {section.title}
                    </Typography>
                    <Grid container spacing={2.5}>
                      {section.fields.map((field) => (
                        <Grid
                          item
                          xs={12}
                          sm={6}
                          lg={3}
                          key={`${section.title}-${field.label}`}
                        >
                          <DataField label={field.label} value={field.value} />
                        </Grid>
                      ))}
                    </Grid>
                    <Grid container spacing={2.5}>
                      <Grid item xs={12} sm={6} lg={3}>
                        <DataField
                          label={section.target.label}
                          value={section.target.value}
                        />
                      </Grid>
                    </Grid>
                  </Stack>
                ))}
              </Stack>
              <Typography variant="subtitle1" color="text.primary">
                Supervisor for
              </Typography>
              <Divider />
              <Stack spacing={3}>
                {supervisorSections.map((section) => (
                  <Stack spacing={2} key={section.title}>
                    <Typography variant="body2" color="text.secondary">
                      {section.title}
                    </Typography>
                    <Grid container spacing={2.5}>
                      {section.fields.map((field) => (
                        <Grid
                          item
                          xs={12}
                          sm={6}
                          lg={3}
                          key={`${section.title}-${field.label}`}
                        >
                          <DataField label={field.label} value={field.value} />
                        </Grid>
                      ))}
                    </Grid>
                    <Grid container spacing={2.5}>
                      <Grid item xs={12} sm={6} lg={3}>
                        <DataField
                          label={section.target.label}
                          value={section.target.value}
                        />
                      </Grid>
                    </Grid>
                  </Stack>
                ))}
              </Stack>
              <Typography variant="subtitle1" color="text.primary">
                Subscriber views permission
              </Typography>
              <Divider />
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                {permissionChips.map((item) => (
                  <Chip key={item} label={item} variant="outlined" />
                ))}
              </Stack>
            </Stack>
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
