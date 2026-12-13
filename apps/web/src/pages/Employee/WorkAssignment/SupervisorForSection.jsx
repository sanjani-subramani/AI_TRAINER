import DeleteIcon from "@mui/icons-material/Delete";
import { Box, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useMemo, useEffect, useState } from "react";
import { entryFieldSx, entryGridSx, entrySelectMenuProps, fieldCellSx } from "../PersonalInfo/entryFieldStyles";
import { departmentService } from "../../../services/department/departmentService";

const HIERARCHY_OPTIONS = [
  "Nation",
  "Zone",
  "Region",
  "Subzone",
  "Branch",
  "Route"
];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const hasAnyFieldValue = (block) =>
  Boolean(block) && Object.values(block).some((val) => String(val ?? "").trim() !== "");

const SupervisorForSection = ({ values = [], onFieldChange, onRemove, departmentsData = [], errors = [] }) => {
  const isControlled = typeof onFieldChange === "function";

  const [hierarchyValuesCache, setHierarchyValuesCache] = useState({});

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

  const loadHierarchyValues = async (level) => {
    if (!level || hierarchyValuesCache[level]) return;
    try {
      const values = await departmentService.getOrgHierarchyLevelValues(level);
      setHierarchyValuesCache(prev => ({ ...prev, [level]: values }));
    } catch (error) {
      console.error("Failed to fetch hierarchy values", error);
    }
  };

  useEffect(() => {
    values.forEach(block => {
      if (block.hierarchyLevel && !hierarchyValuesCache[block.hierarchyLevel]) {
        loadHierarchyValues(block.hierarchyLevel);
      }
    });
  }, [values, hierarchyValuesCache]);

  const handleSelectChange = (index, key, value) => {
    if (!isControlled) return;
    onFieldChange(index, key, value);
    if (key === "department") {
      onFieldChange(index, "subDepartment", "");
    }
    if (key === "hierarchyLevel") {
      onFieldChange(index, "hierarchyValue", "");
      loadHierarchyValues(value);
    }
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
        const title = `${index + 1} Supervisor`;
        const valueOptions = block.hierarchyLevel ? (hierarchyValuesCache[block.hierarchyLevel] || []) : [];
        const rowErrors = errors[index] || {};
        const hierarchyValLabel = block.hierarchyLevel === "Subzone" ? "Cluster" : (block.hierarchyLevel ? block.hierarchyLevel : "Hierarchy value");
        const hasInput = hasAnyFieldValue(block);
        const isDeleteDisabled = values.length <= 1 && !hasInput;

        return (
          <Stack spacing={1.5} key={index}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: "#222B45", fontSize: 14 }}>
                {title}
              </Typography>
              {typeof onRemove === "function" ? (
                <IconButton
                  size="small"
                  disabled={isDeleteDisabled}
                  onClick={() => onRemove(index)}
                  sx={{
                    color: isDeleteDisabled ? "action.disabled" : "#d32f2f",
                    "&:hover": isDeleteDisabled ? undefined : { bgcolor: "rgba(211, 47, 47, 0.08)" },
                  }}
                  aria-label={`Delete ${title}`}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              ) : null}
            </Stack>
            <Box sx={entryGridSx}>
              {renderSelect(index, "department", "Department (Main)", mainDepartments, block.department, false)}
              {renderSelect(index, "subDepartment", "Department (Sub)", getSubDepartments(block.department), block.subDepartment, false)}
              <Box sx={fieldCellSx}>
                <TextField
                  select
                  fullWidth
                  label="Hierarchy level"
                  error={normalizeError(rowErrors.hierarchyLevel).isError}
                  helperText={normalizeError(rowErrors.hierarchyLevel).message}
                  SelectProps={{
                    MenuProps: entrySelectMenuProps,
                  }}
                  {...(isControlled
                    ? {
                        value: block.hierarchyLevel ?? "",
                        onChange: (event) => handleSelectChange(index, "hierarchyLevel", event.target.value),
                      }
                    : { value: "" })}
                  sx={entryFieldSx}
                >
                  {HIERARCHY_OPTIONS.length > 0 ? (
                    HIERARCHY_OPTIONS.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option === "Subzone" ? "Cluster" : option}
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
                  label={hierarchyValLabel}
                  error={normalizeError(rowErrors.hierarchyValue).isError}
                  helperText={normalizeError(rowErrors.hierarchyValue).message}
                  SelectProps={{
                    MenuProps: entrySelectMenuProps,
                  }}
                  {...(isControlled
                    ? {
                        value: block.hierarchyValue ?? "",
                        onChange: (event) => onFieldChange(index, "hierarchyValue", event.target.value),
                      }
                    : { value: "" })}
                  sx={entryFieldSx}
                >
                  {valueOptions.length > 0 ? (
                    valueOptions.map((opt) => (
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
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
};

export default SupervisorForSection;
