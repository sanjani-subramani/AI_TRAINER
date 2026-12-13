import AddIcon from "@mui/icons-material/Add";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import { Box, Button, Grid, Typography } from "@mui/material";

const EmploymentCompensationSection = ({
  onCancel,
  onSaveMember,
  onSave,
  saveDisabled = false,
  saving = false,
}) => {
  return (
    <Box component="section" sx={{ width: "100%", px: 1 }}>
      <Grid container alignItems="flex-end" justifyContent="space-between" spacing={3}>
        <Grid item>
          <Typography
            component="h6"
            variant="body1"
            sx={{ color: "#ff0000", mb: "15px", pl: 1 }}
          >
            All fields are mandatory
          </Typography>
        </Grid>
        <Grid item>
          <Button
            variant="outlined"
            endIcon={<CloseOutlined />}
            onClick={onCancel}
            sx={{
              m: 1,
              textTransform: "none",
              fontWeight: 600,
              color: "#072e77",
              borderColor: "#072e77",
              borderRadius: "4px",
              "&:hover": {
                borderColor: "#072e77",
                backgroundColor: "rgba(7, 46, 119, 0.04)",
              },
            }}
          >
            Cancel
          </Button>
          <Button
            variant="outlined"
            disabled={saveDisabled || saving}
            onClick={onSaveMember}
            sx={{
              m: 1,
              textTransform: "none",
              fontWeight: 600,
              color: "#072e77",
              borderColor: "#072e77",
              borderRadius: "4px",
              "&:hover": {
                borderColor: "#072e77",
                backgroundColor: "rgba(7, 46, 119, 0.04)",
              },
            }}
          >
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button
            color="secondary"
            variant="contained"
            disabled={saveDisabled || saving}
            onClick={onSave}
            endIcon={<AddIcon />}
            sx={{
              m: 1,
              textTransform: "none",
              fontWeight: 400,
              bgcolor: "brand.main",
              "&:hover": { bgcolor: "brand.main" },
            }}
          >
            {saving ? "Saving..." : "Save & Add Employee Details"}
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
};

export default EmploymentCompensationSection;
