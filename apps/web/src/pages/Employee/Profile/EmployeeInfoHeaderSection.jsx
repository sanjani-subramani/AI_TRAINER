import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import { useState } from "react";

const tabs = [
  { label: "Personal Information" },
  { label: "Crm" },
  { label: "Employee Detail" },
];

export const EmployeeInfoHeaderSection = () => {
  const [activeTab, setActiveTab] = useState("Employee Detail");

  return (
    <>
      <Typography
        component="p"
        variant="body2"
        sx={{
          position: "absolute",
          width: 1,
          height: 1,
          p: 0,
          m: -1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          whiteSpace: "nowrap",
          border: 0,
        }}
      >
        Employee information section tabs with Personal Information, Crm, and
        Employee Detail. Employee Detail is selected.
      </Typography>
      <Box
        component="section"
        sx={{
          width: "100%",
          bgcolor: "common.white",
          borderTop: 1,
          borderColor: "rgba(0, 0, 0, 0.12)",
          borderRadius: "0 0 4px 4px",
          px: 2.5,
          py: 1,
        }}
      >
        <Stack
          component="nav"
          direction="row"
          spacing={0}
          aria-label="Employee information navigation"
          alignItems="center"
        >
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.label;

            return (
              <ButtonBase
                key={tab.label}
                onClick={() => setActiveTab(tab.label)}
                aria-current={isActive ? "page" : undefined}
                sx={{
                  height: 32,
                  px: 1.25,
                  borderRadius: isActive ? 1 : 0,
                  borderLeft: isActive || index === 0 ? "none" : "1px solid",
                  borderColor: "rgba(0, 0, 0, 0.12)",
                  bgcolor: isActive ? "#F97316" : "transparent",
                  color: isActive ? "common.white" : "text.primary",
                  alignItems: "center",
                  justifyContent: "center",
                  whiteSpace: "nowrap",
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: isActive ? 600 : 400,
                    lineHeight: 1.5,
                  }}
                >
                  {tab.label}
                </Typography>
              </ButtonBase>
            );
          })}
        </Stack>
      </Box>
    </>
  );
};

export default EmployeeInfoHeaderSection;
