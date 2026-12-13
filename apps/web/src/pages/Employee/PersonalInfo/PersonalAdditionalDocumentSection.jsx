import { FormControl, MenuItem, Select } from "@mui/material";

export const ADDRESS_OPTIONS = [
  { value: "Temporary", label: "Temporary" },
  { value: "Office", label: "Office" },
  { value: "Communication", label: "Communication" }
];

const PersonalAdditionalDocumentSection = ({ selectedTypes = [], onSelectType }) => {
  const isControlled = typeof onSelectType === "function";

  return (
    <FormControl sx={{ minWidth: 150 }}>
      <Select
        displayEmpty
        value=""
        onChange={(event) => {
          const value = event.target.value;
          if (value && isControlled) {
            onSelectType(value);
          }
        }}
        renderValue={() => "Add Address"}
        inputProps={{ "aria-label": "Add Address" }}
        sx={{
          boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
          borderRadius: "4px",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(0, 0, 0, 0.23)",
          },
        }}
      >
        {ADDRESS_OPTIONS.map((option) => (
          <MenuItem key={option.value} value={option.value} disabled={selectedTypes.includes(option.value)}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default PersonalAdditionalDocumentSection;
