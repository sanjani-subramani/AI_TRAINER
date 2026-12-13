import { useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";

const MEMBER_TYPE_OPTIONS = [
  { value: "individual", label: "Individual" },
  { value: "joint", label: "Joint" },
  { value: "company", label: "Company" },
];

const MemberTypeToggle = () => {
  const [alignment, setAlignment] = useState("individual");

  const handleChange = (event, newAlignment) => {
    if (newAlignment) {
      setAlignment(newAlignment);
    }
  };

  return (
    <ToggleButtonGroup
      color="primary"
      value={alignment}
      exclusive
      onChange={handleChange}
      aria-label="Member Type"
      size="small"
    >
      {MEMBER_TYPE_OPTIONS.map((option) => (
        <ToggleButton key={option.value} value={option.value}>
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
};

export default MemberTypeToggle;
