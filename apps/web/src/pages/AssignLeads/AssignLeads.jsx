import { Box } from "@mui/material";
import { EmployeeInformation } from "./EmployeeInformation";
import { useEffect, useState } from "react";

export const AssignLeadsView = () => {  
  
  return (
    <Box
      component="main"
      data-model-id="74963:289639"
      sx={{
        display: "flex",
        alignItems: "stretch",
        width: "100%",
        overflow: "hidden",
        bgcolor: "#f5f6fa",
      }}
    >
      
      <Box
        component="section"
        sx={{
          display: "flex",
          flex: 1,
          minWidth: 0,
          width: "100%",
          p: 3,
        }}
      >
        <EmployeeInformation />
      </Box>
      
    </Box>
  );
};
