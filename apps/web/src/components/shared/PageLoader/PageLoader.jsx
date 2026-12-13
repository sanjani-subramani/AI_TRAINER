import { Box, LinearProgress } from "@mui/material";
import loadImage from "../../../assets/images/load.png";

export const PageLoader = () => {
  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: 100,
      }}
    >
      <Box
        component="img"
        src={loadImage}
        alt="loading..."
        data-testid="loder"
        loading="eager"
        decoding="sync"
        sx={{
          width: 100,
          height: 94,
          objectFit: "contain",
          display: "block",
        }}
      />
      <LinearProgress
        sx={{
          width: 100,
          borderRadius: "4px",
          mt: 1.5,
          bgcolor: "#e3e3e3",
          "& .MuiLinearProgress-bar": {
            bgcolor: "primary.main",
          },
        }}
      />
    </Box>
  );
};
