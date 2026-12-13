import DeleteIcon from "@mui/icons-material/Delete";
import { Box, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useMemo } from "react";
import { entryFieldSx, entryGridSx, entrySelectMenuProps, fieldCellSx } from "../PersonalInfo/entryFieldStyles";

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const ExecutionForSection = ({ values = [], onFieldChange, onRemove, branchOptions = [], departmentsData = [], errors = [] }) => {
  const isControlled = typeof onFieldChange === "function";

  const mainDepartments = useMemo(() => {
    const list = departmentsData.map(d => d.department).filter(Boolean);
    return [...new Set(list)];
  }, [departmentsData]);

  const getSubDepartments = (mainDept) => {
    const list = departmentsData
      .filter(d => d.department === mainDept)
      .map(d => d.subDepartment)
      .filter(Boolean);
    return [...new Set(list)];
  };

  const handleSelectChange = (index, key, value) => {
    if (!isControlled) return;
    onFieldChange(index, key, value);
    if (key === "department") {
      onFieldChange(index, "subDepartment", "");
    }
    if (key === "branchName") {
      onFieldChange(index, "hierarchyRouteCode", ""); // Auto-clear route when branch changes
    }
  };

  const getRouteOptions = (branchName) => {
    if (!branchName) return [];
    return Array.from({ length: 6 }, (_, i) => `${branchName}-R${i + 1}`);
  };

  const renderSelect = (index, key, label, options, blockValue, required = false) => {
    const rowErrors = errors[index] || {};
    const errorObj = normalizeError(rowErrors[key]);
    const fullLabel = label;
    const selectedVal = blockValue ?? "";

    return (
      <Box key={key} sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          variant="outlined"
          label={fullLabel}
          value={selectedVal}
          onChange={(e) => handleSelectChange(index, key, e.target.value)}
          error={errorObj.isError}
          helperText={errorObj.message}
          sx={entryFieldSx}
          SelectProps={{
            MenuProps: entrySelectMenuProps,
          }}
        >
          {options.length > 0 ? (
            options.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled value="">
              No options
            </MenuItem>
          )}
        </TextField>
      </Box>
    );
  };

  return (
    <Stack spacing={3}>
      {values.map((block, index) => {
        const title = `${index + 1} Execution`;
        const rowErrors = errors[index] || {};

        return (
          <Stack spacing={1.5} key={index}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: "#222B45", fontSize: 14 }}>
                {title}
              </Typography>
              {typeof onRemove === "function" ? (
                <IconButton
                  size="small"
                  disabled={values.length <= 1}
                  onClick={() => onRemove(index)}
                  sx={{
                    color: values.length <= 1 ? "action.disabled" : "#d32f2f",
                    "&:hover": { bgcolor: "rgba(211, 47, 47, 0.08)" },
                  }}
                  aria-label={`Delete ${title}`}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              ) : null}
            </Stack>
            <Box sx={entryGridSx}>
              {renderSelect(index, "department", "Department (Main)", mainDepartments, block.department, true)}
              {renderSelect(index, "subDepartment", "Department (Sub)", getSubDepartments(block.department), block.subDepartment, true)}
              <Box sx={fieldCellSx}>
                <TextField
                  select
                  fullWidth
                  label="Execution at branch"
                  error={normalizeError(rowErrors.branchName).isError}
                  helperText={normalizeError(rowErrors.branchName).message}
                  SelectProps={{
                    MenuProps: entrySelectMenuProps,
                  }}
                  {...(isControlled
                    ? {
                        value: block.branchName ?? "",
                        onChange: (event) => handleSelectChange(index, "branchName", event.target.value),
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
                  label="Execution at Route"
                  error={normalizeError(rowErrors.hierarchyRouteCode).isError}
                  helperText={normalizeError(rowErrors.hierarchyRouteCode).message}
                  SelectProps={{
                    MenuProps: entrySelectMenuProps,
                  }}
                  {...(isControlled
                    ? {
                        value: block.hierarchyRouteCode ?? "",
                        onChange: (event) => onFieldChange(index, "hierarchyRouteCode", event.target.value),
                      }
                    : { value: "" })}
                  sx={entryFieldSx}
                >
                  {getRouteOptions(block.branchName).length > 0 ? (
                    getRouteOptions(block.branchName).map((routeOpt) => (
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
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
};

export default ExecutionForSection;
