import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { Box, Stack, Typography } from "@mui/material";
export const ToastMessage = ({ messageTitle='', messageBody ='' , messageType = 'success'}) => {
    return (<Box sx={{
            width: 280,
            maxWidth: "calc(100% - 32px)",
        }}>
      <Box component="section" aria-label="Success notification" sx={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            px: 1.5,
            py: 1.25,
            minHeight: 64,
            bgcolor: "#242b31",
            borderRadius: 1.5,
            overflow: "hidden",
            boxShadow: "0px 6px 18px rgba(0, 0, 0, 0.2)",
        }}>
        <CheckCircleRoundedIcon sx={{
            color: "#01e17b",
            fontSize: 22,
            position: "relative",
            zIndex: 1,
            flexShrink: 0,
        }}/>
        <Stack spacing={0.125} sx={{ flex: 1, minWidth: 0, position: "relative", zIndex: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{
            color: "#ffffff",
            fontWeight: 700,
            fontSize: 15,
            lineHeight: "20px",
            letterSpacing: "-0.3px",
        }}>
            {messageTitle}
          </Typography>
          <Typography variant="body2" component="p" sx={{
            color: "#c7c5c5",
            fontSize: 12,
            lineHeight: "16px",
            letterSpacing: "-0.06px",
        }}>
            {messageBody}
          </Typography>
        </Stack>
        <Box aria-hidden="true" sx={{
            position: "absolute",
            top: -50,
            left: -58,
            width: 168,
            height: 168,
            borderRadius: "50%",
            background: "radial-gradient(50% 50% at 50% 50%, rgba(0,237,81,0.12) 0%, rgba(0,237,123,0) 100%)",
        }}/>
        <Box aria-hidden="true" sx={{
            position: "absolute",
            left: -16,
            right: -10,
            bottom: -1,
            height: 4,
            bgcolor: "#01e17b",
            borderRadius: "4px",
            filter: "blur(1px)",
        }}/>
      </Box>
    </Box>);
};
