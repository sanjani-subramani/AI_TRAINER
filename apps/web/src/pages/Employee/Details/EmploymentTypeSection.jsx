import {
  Box,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useState } from "react";

const employmentTypes = ["Full Time", "Part Time", "Agent"];

const EmploymentTypeSection = () => {
  const [selectedType, setSelectedType] = useState("Full Time");

  const handleChange = (_, value) => {
    if (value !== null) {
      setSelectedType(value);
    }
  };

  return (
    <Box component="section" width="100%">
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2.75}
        width="100%"
      >
        <Typography
          component="h2"
          variant="body1"
          color="text.primary"
          sx={{
            fontWeight: 400,
            lineHeight: 1.5,
            whiteSpace: "nowrap",
          }}
        >
          Employee information
        </Typography>
        <ToggleButtonGroup
          exclusive
          value={selectedType}
          onChange={handleChange}
          aria-label="employment type"
          sx={{
            bgcolor: "grey.100",
            borderRadius: 1,
            p: 0.5,
            "& .MuiToggleButtonGroup-grouped": {
              minHeight: 32,
              px: 1.25,
              py: 0.5,
              border: 0,
              borderRadius: 1,
              textTransform: "none",
              color: "text.primary",
              fontSize: 16,
              lineHeight: "24px",
              fontWeight: 400,
              whiteSpace: "nowrap",
            },
            "& .MuiToggleButtonGroup-grouped:not(:first-of-type)": {
              marginLeft: 0,
              borderLeft: "1px solid",
              borderLeftColor: "grey.300",
              borderTopLeftRadius: 0,
              borderBottomLeftRadius: 0,
            },
            "& .MuiToggleButtonGroup-grouped:first-of-type": {
              borderTopRightRadius: 0,
              borderBottomRightRadius: 0,
            },
            "& .MuiToggleButtonGroup-grouped.Mui-selected": {
              bgcolor: "#F47C20",
              color: "common.white",
              fontWeight: 600,
            },
            "& .MuiToggleButtonGroup-grouped.Mui-selected:hover": {
              bgcolor: "#F47C20",
            },
          }}
        >
          {employmentTypes.map((type) => (
            <ToggleButton key={type} value={type} aria-label={type}>
              {type}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
    </Box>
  );
};

export default EmploymentTypeSection;
