import { Box, Stack } from "@mui/material";
import { Frame2Subsection } from "../Active/sections/Frame2Subsection";
import { Frame3Subsection } from "../Active/sections/Frame3Subsection";
import { SidebarCloseHover1Subsection } from "../Active/sections/SidebarCloseHover1Subsection";
import { Frame4Subsection } from "../CrmScreen/sections/Frame4Subsection";
import { Frame5Subsection } from "../CrmScreen/sections/Frame5Subsection";
import { Frame6Subsection } from "../CrmScreen/sections/Frame6Subsection";
import { SidebarCloseHover2Subsection } from "../CrmScreen/sections/SidebarCloseHover2Subsection";
import { Frame7Subsection } from "../CrmWrapper/sections/Frame7Subsection";
import { Frame8Subsection } from "../CrmWrapper/sections/Frame8Subsection";
import { FrameSubsection } from "../UnAllocated/sections/FrameSubsection";
import { FrameWrapperSubsection } from "../UnAllocated/sections/FrameWrapperSubsection";
import { Frame1Subsection } from "../Void/sections/Frame1Subsection";
import { SectionComponentNodeSubsection } from "../Void/sections/SectionComponentNodeSubsection";
import { SidebarCloseHoverWrapperSubsection } from "../Void/sections/SidebarCloseHoverWrapperSubsection";
import { DivSubsection } from "./sections/DivSubsection";
import { DivWrapperSubsection } from "./sections/DivWrapperSubsection";
import { SidebarCloseHoverSubsection } from "./sections/SidebarCloseHoverSubsection";

export const Crm = () => {
  const sectionComponents = [
    { key: "frame-subsection", component: <FrameSubsection /> },
    { key: "frame1-subsection", component: <Frame1Subsection /> },
    { key: "frame2-subsection", component: <Frame2Subsection /> },
    { key: "frame3-subsection", component: <Frame3Subsection /> },
    { key: "frame4-subsection", component: <Frame4Subsection /> },
    { key: "frame5-subsection", component: <Frame5Subsection /> },
    { key: "frame6-subsection", component: <Frame6Subsection /> },
    { key: "frame7-subsection", component: <Frame7Subsection /> },
    { key: "frame8-subsection", component: <Frame8Subsection /> },
    {
      key: "section-component-node-subsection",
      component: <SectionComponentNodeSubsection />,
    },
    { key: "frame-wrapper-subsection", component: <FrameWrapperSubsection /> },
    {
      key: "sidebar-close-hover-wrapper-subsection",
      component: <SidebarCloseHoverWrapperSubsection />,
    },
    {
      key: "sidebar-close-hover1-subsection",
      component: <SidebarCloseHover1Subsection />,
    },
    {
      key: "sidebar-close-hover2-subsection",
      component: <SidebarCloseHover2Subsection />,
    },
  ];

  return (
    <Box
      component="main"
      data-model-id="73110:153666"
      sx={{
        minHeight: "100vh",
        bgcolor: "#f3f3f3",
        width: "100%",
      }}
    >
      <Stack spacing={0} width="100%">
        <Box component="header" width="100%">
          <DivWrapperSubsection />
        </Box>
        <Stack direction="row" alignItems="stretch" spacing={0} width="100%">
          <Box component="aside" sx={{ flexShrink: 0 }}>
            <SidebarCloseHoverSubsection />
          </Box>
          <Stack
            component="section"
            spacing={0}
            sx={{
              flex: 1,
              minWidth: 0,
              width: "100%",
            }}
          >
            <DivSubsection />
            {sectionComponents.map(({ key, component }) => (
              <Box key={key} width="100%">
                {component}
              </Box>
            ))}
          </Stack>
        </Stack>
      </Stack>
    </Box>
  );
};
