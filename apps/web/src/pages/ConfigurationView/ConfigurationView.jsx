import { Box, Stack } from "@mui/material";
import  ConfigurationSection  from "./ConfigurationSection";


const ConfigurationView = () => {
  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        bgcolor: "grey.100",
      }}
    >
      <Stack spacing={0}>
        
        <Stack
          direction="row"
          spacing={0}
          alignItems="stretch"
          sx={{
            width: "100%",
            px: 0,
          }}
        >
          
          <Box
            component="section"
            sx={{
              flex: 1,
              minWidth: 0,
            }}
          >
            <ConfigurationSection />
          </Box>
        </Stack>
      </Stack>
    </Box>
  );
};

export default ConfigurationView;
