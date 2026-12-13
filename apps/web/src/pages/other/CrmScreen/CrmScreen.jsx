import { Box, Stack } from "@mui/material";
import { Frame2Subsection } from "../Active/sections/Frame2Subsection";
import { Frame3Subsection } from "../Active/sections/Frame3Subsection";
import { SidebarCloseHover1Subsection } from "../Active/sections/SidebarCloseHover1Subsection";
import { DivSubsection } from "../Crm/sections/DivSubsection";
import { DivWrapperSubsection } from "../Crm/sections/DivWrapperSubsection";
import { SidebarCloseHoverSubsection } from "../Crm/sections/SidebarCloseHoverSubsection";
import { Frame7Subsection } from "../CrmWrapper/sections/Frame7Subsection";
import { Frame8Subsection } from "../CrmWrapper/sections/Frame8Subsection";
import { FrameSubsection } from "../UnAllocated/sections/FrameSubsection";
import { FrameWrapperSubsection } from "../UnAllocated/sections/FrameWrapperSubsection";
import { Frame1Subsection } from "../Void/sections/Frame1Subsection";
import { SectionComponentNodeSubsection } from "../Void/sections/SectionComponentNodeSubsection";
import { SidebarCloseHoverWrapperSubsection } from "../Void/sections/SidebarCloseHoverWrapperSubsection";
import { Frame4Subsection } from "./sections/Frame4Subsection";
import { Frame5Subsection } from "./sections/Frame5Subsection";
import { Frame6Subsection } from "./sections/Frame6Subsection";
import { SidebarCloseHover2Subsection } from "./sections/SidebarCloseHover2Subsection";

export const CrmScreen = () => {
  const topSections = [
    { key: "frame4", component: <Frame4Subsection /> },
    { key: "frame1", component: <Frame1Subsection /> },
    { key: "frame2", component: <Frame2Subsection /> },
    { key: "frame3", component: <Frame3Subsection /> },
  ];

  const sidebarSections = [
    { key: "sidebar-close-hover", component: <SidebarCloseHoverSubsection /> },
    {
      key: "sidebar-close-hover-1",
      component: <SidebarCloseHover1Subsection />,
    },
    {
      key: "sidebar-close-hover-2",
      component: <SidebarCloseHover2Subsection />,
    },
    {
      key: "sidebar-close-hover-wrapper",
      component: <SidebarCloseHoverWrapperSubsection />,
    },
  ];

  const contentSections = [
    { key: "frame5", component: <Frame5Subsection /> },
    { key: "frame6", component: <Frame6Subsection /> },
    { key: "frame7", component: <Frame7Subsection /> },
    { key: "frame8", component: <Frame8Subsection /> },
    { key: "frame", component: <FrameSubsection /> },
    { key: "frame-wrapper", component: <FrameWrapperSubsection /> },
    {
      key: "section-component-node",
      component: <SectionComponentNodeSubsection />,
    },
    { key: "div", component: <DivSubsection /> },
    { key: "div-wrapper", component: <DivWrapperSubsection /> },
  ];

  return (
    <Box
      component="main"
      data-model-id="75025:98178"
      sx={{
        width: "100%",
        bgcolor: "#f3f3f3",
      }}
    >
      <Stack spacing={0} width="100%">
        {topSections.map((section) => (
          <Box key={section.key} width="100%">
            {section.component}
          </Box>
        ))}

        <Stack direction="row" alignItems="flex-start" spacing={0} width="100%">
          <Box
            component="aside"
            sx={{
              flexShrink: 0,
            }}
          >
            <Stack spacing={0}>
              {sidebarSections.map((section) => (
                <Box key={section.key} width="100%">
                  {section.component}
                </Box>
              ))}
            </Stack>
          </Box>
          <Box
            component="section"
            sx={{
              flex: 1,
              minWidth: 0,
            }}
          >
            <Stack spacing={0}>
              {contentSections.map((section) => (
                <Box key={section.key} width="100%">
                  {section.component}
                </Box>
              ))}
            </Stack>
          </Box>
        </Stack>
      </Stack>
    </Box>
  );
};
