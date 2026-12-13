import { Box, MenuItem, TextField } from "@mui/material";
import { entryFieldSx, entrySelectMenuProps, fieldCellSx } from "../PersonalInfo/entryFieldStyles";
import { useMemo } from "react";

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const WorkingLocationSection = ({ branchOptions = [], value = {}, onFieldChange, errors = {} }) => {
  const isControlled = typeof onFieldChange === "function";

  const routeOptions = useMemo(() => {
    if (!value.branch) return [];
    return Array.from({ length: 6 }, (_, i) => `${value.branch}-R${i + 1}`);
  }, [value.branch]);

  const handleBranchChange = (event) => {
    onFieldChange("branch", event.target.value);
    onFieldChange("route", ""); // Auto-clear route when branch changes
  };

  const branchErr = normalizeError(errors.branch);
  const routeErr = normalizeError(errors.route);

  return (
    <>
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Working at branch"
          error={branchErr.isError}
          helperText={branchErr.message}
          SelectProps={{
            MenuProps: entrySelectMenuProps,
          }}
          {...(isControlled
            ? {
                value: value.branch ?? "",
                onChange: handleBranchChange,
              }
            : { value: "" })}
          sx={entryFieldSx}
        >
          {branchOptions.length > 0 ? (
            branchOptions.map((branch) => (
              <MenuItem key={branch.id} value={branch.name}>
                {branch.name}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled value="">
              No options
            </MenuItem>
          )}
        </TextField>
      </Box>
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Working At Route"
          error={routeErr.isError}
          helperText={routeErr.message}
          SelectProps={{
            MenuProps: entrySelectMenuProps,
          }}
          {...(isControlled
            ? {
                value: value.route ?? "",
                onChange: (event) => onFieldChange("route", event.target.value),
              }
            : { value: "" })}
          sx={entryFieldSx}
        >
          {routeOptions.length > 0 ? (
            routeOptions.map((routeOpt) => (
              <MenuItem key={routeOpt} value={routeOpt}>
                {routeOpt}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled value="">
              No options
            </MenuItem>
          )}
        </TextField>
      </Box>
    </>
  );
};

export default WorkingLocationSection;
