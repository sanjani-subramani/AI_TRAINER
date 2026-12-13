import { ButtonBase, Paper, Stack, Typography } from "@mui/material";
import { employeeViewTabBarSx } from "./EmployeeViewSectionCard";

export const EMPLOYEE_VIEW_TABS = [
  { id: "personal-information", label: "Personal Information" },
  { id: "employee-details", label: "Employee Details" },
  { id: "lead-list", label: "Lead Information" },
];

export const DEFAULT_EMPLOYEE_VIEW_TAB = "personal-information";

export const EmployeeViewTabsSection = ({
  activeTab = DEFAULT_EMPLOYEE_VIEW_TAB,
  onTabChange,
}) => {
  return (
    <Paper elevation={0} sx={employeeViewTabBarSx}>
      <Stack
        component="nav"
        direction="row"
        spacing={1}
        aria-label="Employee details tabs"
        alignItems="center"
      >
        {EMPLOYEE_VIEW_TABS.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <ButtonBase
              key={tab.id}
              onClick={() => onTabChange?.(tab.id)}
              aria-current={isActive ? "page" : undefined}
              sx={{
                height: 36,
                px: 1.75,
                py: 0.5,
                borderRadius: 1,
                bgcolor: isActive ? "brand.main" : "transparent",
                color: isActive ? "common.white" : "text.primary",
                alignItems: "center",
                justifyContent: "center",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease-in-out",
                "&:hover": {
                  bgcolor: isActive ? "brand.main" : "action.hover",
                },
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: isActive ? 600 : 500,
                  fontSize: 14,
                  lineHeight: 1.5,
                }}
              >
                {tab.label}
              </Typography>
            </ButtonBase>
          );
        })}
      </Stack>
    </Paper>
  );
};

export default EmployeeViewTabsSection;
