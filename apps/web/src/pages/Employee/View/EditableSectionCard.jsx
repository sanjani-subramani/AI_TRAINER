import { useState } from "react";
import { Box, Button, Grid, Stack, TextField, Typography, CircularProgress } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import { EmployeeViewSectionCard } from "./EmployeeViewSectionCard";

export const EditableSectionCard = ({ title, fields, initialData, onSave }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({});

  const handleEdit = () => {
    const data = {};
    fields.forEach(f => {
      data[f.key] = initialData[f.key] ?? "";
    });
    setFormData(data);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(formData);
      setIsEditing(false);
    } catch (error) {
      console.error("Save failed", error);
      alert("Failed to save: " + (error?.message || "Unknown error"));
    } finally {
      setIsSaving(false);
    }
  };

  const action = isEditing ? (
    <Stack direction="row" spacing={1}>
      <Button size="small" variant="outlined" color="inherit" onClick={handleCancel} disabled={isSaving}>
        Cancel
      </Button>
      <Button size="small" variant="contained" color="primary" onClick={handleSave} disabled={isSaving} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}>
        Save
      </Button>
    </Stack>
  ) : (
    <Button size="small" variant="contained" startIcon={<EditIcon />} onClick={handleEdit}>
      Edit
    </Button>
  );

  return (
    <EmployeeViewSectionCard title={title} action={action}>
      <Grid container rowSpacing={2} columnSpacing={2}>
        {fields.map((field) => (
          <Grid item xs={12} sm={field.sm || 6} md={field.md || 3} key={field.key}>
            {isEditing ? (
              <Stack spacing={0.5}>
                <Typography variant="body2" color="text.secondary">
                  {field.label}
                </Typography>
                <TextField
                  size="small"
                  fullWidth
                  value={formData[field.key] || ""}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  disabled={isSaving}
                />
              </Stack>
            ) : (
              <Stack spacing={0} minWidth={0}>
                <Typography variant="body2" color="text.secondary">
                  {field.label}
                </Typography>
                <Typography variant="subtitle1" sx={{ fontSize: 14, fontWeight: 600, color: "#222B45", lineHeight: "24px", wordBreak: "break-word" }}>
                  {initialData[field.key] || "-"}
                </Typography>
              </Stack>
            )}
          </Grid>
        ))}
      </Grid>
    </EmployeeViewSectionCard>
  );
};

export default EditableSectionCard;
