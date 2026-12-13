import { Box, Stack } from "@mui/material";
import  MainContentSection  from "./MainContentSection";


const Configuration = () => {
  return (
    <Box
      component="main"
      sx={{
        bgcolor: "grey.100",
        width: "100%",
      }}
    >
      <Stack spacing={0}>
        <ApplicationHeaderSection />
        <Stack
          direction="row"
          spacing={0}
          alignItems="stretch"
          sx={{
            width: "100%",
            p: 0,
          }}
        >
          <Box component="aside" sx={{ flexShrink: 0 }}>
            <SideNavigationSection />
          </Box>
          <Box component="section" sx={{ flex: 1, minWidth: 0 }}>
            <MainContentSection />
          </Box>
        </Stack>
      </Stack>
    </Box>
  );
};

export default Configuration;
