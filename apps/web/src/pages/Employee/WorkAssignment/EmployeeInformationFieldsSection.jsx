import { useEffect, useMemo, useState } from "react";
import { Box, InputAdornment, MenuItem, TextField, Typography } from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import { entryFieldSx, entrySelectMenuProps, fieldCellSx } from "../PersonalInfo/entryFieldStyles";
import { departmentService } from "../../../services/department/departmentService";

const textFieldsConfig = [
  { key: "bankName", label: "Bank Name", required: true },
  { key: "bankAccNo", label: "Bank Account No", required: true },
  { key: "ifsc", label: "IFSC Code", required: true },
  { key: "providentFundNo", label: "Provident Fund No", required: true },
  { key: "grade", label: "Grade", required: true },
  { key: "esicIp", label: "ESIC IP", required: true },
];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const EmployeeInformationFieldsSection = ({ values = {}, onFieldChange, departmentsData = [], employeeCode = "", errors = {} }) => {
  const isControlled = typeof onFieldChange === "function";

  const mainDepartments = useMemo(() => {
    const list = departmentsData.map(d => d.department).filter(Boolean);
    return [...new Set(list)];
  }, [departmentsData]);

  const subDepartments = useMemo(() => {
    const list = departmentsData
      .filter(d => d.department === values.department)
      .map(d => d.subDepartment)
      .filter(Boolean);
    return [...new Set(list)];
  }, [departmentsData, values.department]);

  const designations = useMemo(() => {
    const list = departmentsData
      .filter(d => d.department === values.department && d.subDepartment === values.subDepartment)
      .map(d => d.designation)
      .filter(Boolean);
    return [...new Set(list)];
  }, [departmentsData, values.department, values.subDepartment]);

  const levels = useMemo(() => {
    const list = departmentsData
      .filter(d => 
        d.department === values.department && 
        d.subDepartment === values.subDepartment && 
        d.designation === values.designation
      )
      .map(d => d.designationLevel)
      .filter(Boolean);
    return [...new Set(list)];
  }, [departmentsData, values.department, values.subDepartment, values.designation]);

  const handleSelectChange = (key, value) => {
    if (!isControlled) return;
    onFieldChange(key, value);
    
    // Auto-clear downstream fields if upstream changes
    if (key === "department") {
      onFieldChange("subDepartment", "");
      onFieldChange("designation", "");
      onFieldChange("designationLevel", "");
    } else if (key === "subDepartment") {
      onFieldChange("designation", "");
      onFieldChange("designationLevel", "");
    } else if (key === "designation") {
      onFieldChange("designationLevel", "");
    }
  };

  const renderSelect = (key, label, options, required = false, disabled = false) => {
    const errorObj = normalizeError(errors[key]);
    const fullLabel = label;
    const selectedVal = values[key] ?? "";

    return (
      <Box key={key} sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          disabled={disabled}
          variant="outlined"
          label={fullLabel}
          value={selectedVal}
          onChange={(e) => handleSelectChange(key, e.target.value)}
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
    <>
      {/* 1. Employee ID */}
      <Box key="employeeId" sx={fieldCellSx}>
        <TextField
          fullWidth
          variant="outlined"
          label="Employee ID"
          error={normalizeError(errors.employeeId).isError}
          helperText={normalizeError(errors.employeeId).message}
          {...(isControlled
            ? {
                value: values.employeeId ?? employeeCode ?? "",
                onChange: (e) => onFieldChange("employeeId", e.target.value),
              }
            : { value: employeeCode || "" })}
          sx={entryFieldSx}
        />
      </Box>

      {/* 2. Email ID */}
      <Box key="emailId" sx={fieldCellSx}>
        <TextField
          fullWidth
          variant="outlined"
          label="Email ID"
          error={normalizeError(errors.emailId).isError}
          helperText={normalizeError(errors.emailId).message}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <Typography variant="body2" color="text.secondary">
                  @mykcpl.com
                </Typography>
              </InputAdornment>
            ),
          }}
          {...(isControlled ? {
            value: values.emailId ?? "",
            onChange: (e) => onFieldChange("emailId", e.target.value),
          } : {})}
          sx={entryFieldSx}
        />
      </Box>

      {/* 3. Department (Main) */}
      {renderSelect("department", "Department (Main)", mainDepartments, true)}

      {/* 4. Department (Sub) */}
      {renderSelect("subDepartment", "Department (Sub)", subDepartments, true)}

      {/* 5. Designation */}
      {renderSelect("designation", "Designation", designations, true)}

      {/* 6. Level */}
      {renderSelect("designationLevel", "Level", levels, true, levels.length === 0)}

      {/* 7. Joining Date */}
      <Box sx={fieldCellSx}>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DatePicker
            label="Joining Date"
            format="DD/MM/YYYY"
            value={values.joiningDate && dayjs(values.joiningDate).isValid() ? dayjs(values.joiningDate) : dayjs()}
            onChange={(newValue) => {
              if (isControlled) {
                const formatted = newValue && dayjs(newValue).isValid()
                  ? dayjs(newValue).format("YYYY-MM-DD")
                  : "";
                onFieldChange("joiningDate", formatted);
              }
            }}
            slotProps={{
              textField: {
                fullWidth: true,
                error: normalizeError(errors.joiningDate).isError,
                helperText: normalizeError(errors.joiningDate).message,
                sx: entryFieldSx,
              },
            }}
          />
        </LocalizationProvider>
      </Box>

      {/* 8-13. Bank and Statutory Details */}
      {textFieldsConfig.map((field) => {
        const errorObj = normalizeError(errors[field.key]);

        return (
          <Box key={field.key} sx={fieldCellSx}>
            <TextField
              fullWidth
              variant="outlined"
              label={field.label}
              error={errorObj.isError}
              helperText={errorObj.message}
              {...(isControlled ? {
                value: values[field.key] ?? "",
                onChange: (e) => onFieldChange(field.key, e.target.value),
              } : {})}
              sx={entryFieldSx}
            />
          </Box>
        );
      })}
    </>
  );
};

export default EmployeeInformationFieldsSection;
