import AddIcon from "@mui/icons-material/Add";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ClearIcon from "@mui/icons-material/Clear";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import {
  Autocomplete,
  Box,
  Button,
  Divider,
  Grid,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const topFields = [
  {
    label: "company name",
    placeholder: "Company name*",
    required: true,
    type: "text",
  },
  {
    label: "",
    placeholder: "Company type*",
    required: true,
    type: "autocomplete",
    icon: "select",
  },
  { label: "", placeholder: "City*", required: true, type: "text" },
  { label: "", placeholder: "Address*", required: true, type: "text" },
];

const documentRows = [
  [
    { label: "PAN with number", type: "text" },
    { label: "Upload", type: "upload" },
    { label: "GST with number", type: "text" },
    { label: "Upload", type: "upload" },
    { label: "TAN number", type: "text" },
    { label: "Upload", type: "upload" },
    { label: "S & E Expiry date", type: "date" },
    { label: "Upload", type: "upload" },
  ],
  [
    { label: "Labor Expiry date", type: "date" },
    { label: "Upload", type: "upload" },
    { label: "Rental Expiry date", type: "date" },
    { label: "Upload", type: "upload" },
  ],
];

const bottomFields = [
  { label: "", placeholder: "www.abcd.com", type: "text" },
  {
    label: "Logo",
    placeholder: "Logo",
    type: "upload",
    helperLeft: "No file uploaded",
    helperRight: "Less than 5 mb",
    width: "wide",
  },
  { label: "Add Other document", type: "addTile" },
];

const renderOutlinedField = ({
  label,
  placeholder,
  type,
  helperLeft,
  helperRight,
}) => {
  if (type === "autocomplete") {
    return (
      <Autocomplete
        options={[]}
        popupIcon={
          <ChevronRightIcon
            sx={{
              transform: "rotate(90deg)",
              fontSize: 20,
              color: "text.secondary",
            }}
          />
        }
        renderInput={(params) => (
          <TextField
            {...params}
            label={label || undefined}
            placeholder={placeholder}
            variant="outlined"
            fullWidth
            InputLabelProps={label ? { shrink: true } : undefined}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: 56,
                borderRadius: 1,
                bgcolor: "common.white",
              },
              "& .MuiInputBase-input": {
                fontSize: 14,
              },
            }}
          />
        )}
      />
    );
  }

  if (type === "date") {
    return (
      <TextField
        fullWidth
        variant="outlined"
        placeholder={placeholder || label}
        value=""
        InputProps={{
          endAdornment: (
            <CalendarTodayOutlinedIcon
              sx={{ fontSize: 18, color: "text.secondary" }}
            />
          ),
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            height: 56,
            borderRadius: 1,
            bgcolor: "common.white",
          },
          "& .MuiInputBase-input": {
            fontSize: 14,
          },
        }}
      />
    );
  }

  if (type === "upload") {
    return (
      <Stack spacing={0.5}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder={placeholder || label}
          value={placeholder || label}
          InputProps={{
            readOnly: true,
            endAdornment: (
              <AttachFileIcon sx={{ fontSize: 18, color: "text.secondary" }} />
            ),
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              height: 56,
              borderRadius: 1,
              bgcolor: "common.white",
            },
            "& .MuiInputBase-input": {
              fontSize: 14,
            },
          }}
        />
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="caption" color="text.secondary">
            {helperLeft || "No file uploaded"}
          </Typography>
          {helperRight ? (
            <Typography
              variant="caption"
              color="text.secondary"
              textAlign="right"
            >
              {helperRight}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    );
  }

  return (
    <TextField
      fullWidth
      variant="outlined"
      label={label || undefined}
      placeholder={placeholder}
      InputLabelProps={label ? { shrink: true } : undefined}
      sx={{
        "& .MuiOutlinedInput-root": {
          height: 56,
          borderRadius: 1,
          bgcolor: "common.white",
        },
        "& .MuiInputBase-input": {
          fontSize: 14,
        },
      }}
    />
  );
};

export default function MainContentSection() {
  return (
    <Box component="section" width="100%">
      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="center" spacing={1} minHeight={46}>
          <ChevronRightIcon sx={{ fontSize: 22, color: "text.primary" }} />
          <Typography variant="body2" color="text.primary">
            Configuration
          </Typography>
        </Stack>
        <Box
          sx={{
            bgcolor: "common.white",
            borderRadius: 3,
            px: 2.5,
            pt: 2,
            pb: 3,
            width: "100%",
          }}
        >
          <Stack spacing={2.75}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="space-between"
              spacing={1.5}
            >
              <Stack direction="row" alignItems="center" spacing={2.75}>
                <Typography variant="body2" color="text.primary">
                  Company information
                </Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="body2" color="text.primary">
                    License Upto (Date) -{" "}
                    <Box component="span" sx={{ fontWeight: 600 }}>
                      20/01/2022
                    </Box>
                  </Typography>
                  <IconButton size="small" aria-label="edit license date">
                    <EditOutlinedIcon
                      sx={{ fontSize: 14, color: "text.secondary" }}
                    />
                  </IconButton>
                </Stack>
              </Stack>
            </Stack>
            <Divider />
            <Grid container spacing={2.5}>
              {topFields.map((field) => (
                <Grid key={field.placeholder} size={{ xs: 12, sm: 6, lg: 3 }}>
                  {renderOutlinedField(field)}
                </Grid>
              ))}
            </Grid>
            <Stack spacing={2}>
              {documentRows.map((row, rowIndex) => (
                <Grid container spacing={1.25} key={`row-${rowIndex}`}>
                  {row.map((item, itemIndex) => (
                    <Grid
                      key={`${item.label}-${itemIndex}`}
                      size={{
                        xs: 12,
                        sm: item.type === "upload" ? 6 : 6,
                        md: item.type === "upload" ? 3 : 3,
                        lg: item.type === "upload" ? 1.5 : 1.5,
                      }}
                    >
                      {renderOutlinedField({
                        label: "",
                        placeholder: item.label,
                        type: item.type,
                      })}
                    </Grid>
                  ))}
                </Grid>
              ))}
            </Stack>
            <Grid container spacing={2.75} alignItems="start">
              <Grid size={{ xs: 12, md: 4 }}>
                {renderOutlinedField(bottomFields[0])}
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                {renderOutlinedField(bottomFields[1])}
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Button
                  fullWidth
                  variant="text"
                  color="inherit"
                  sx={{
                    height: 56,
                    justifyContent: "space-between",
                    px: 2,
                    borderRadius: 1,
                    bgcolor: "#f7f8ff",
                    color: "text.primary",
                    textTransform: "none",
                    border: "1px solid transparent",
                    "&:hover": {
                      bgcolor: "#eef1ff",
                      borderColor: "divider",
                    },
                  }}
                  aria-label="add other document"
                >
                  <Typography variant="body2">Add Other document</Typography>
                  <AddIcon sx={{ fontSize: 20, color: "text.secondary" }} />
                </Button>
              </Grid>
            </Grid>
            <Stack spacing={1}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", md: "center" }}
                spacing={2}
                minHeight={70}
              >
                <Typography variant="body2" color="text.primary">
                  Add Authorized person*
                </Typography>
                <Button
                  variant="outlined"
                  endIcon={<AddIcon sx={{ fontSize: 18 }} />}
                  sx={{
                    textTransform: "none",
                    borderColor: "#072e77",
                    color: "#072e77",
                    borderRadius: 1,
                    px: 2.5,
                    py: 1.25,
                    alignSelf: { xs: "flex-start", md: "auto" },
                  }}
                >
                  Add Authorized Person
                </Button>
              </Stack>
              <Divider />
            </Stack>
            <Box>
              <Button
                variant="text"
                sx={{
                  p: 0,
                  minWidth: 0,
                  textTransform: "none",
                  color: "#4aa3df",
                  textDecoration: "underline",
                  "&:hover": {
                    backgroundColor: "transparent",
                    textDecoration: "underline",
                  },
                }}
              >
                Add Authorized person
              </Button>
            </Box>
            <Stack spacing={1}>
              <Stack minHeight={70} justifyContent="center">
                <Typography variant="body2" color="text.primary">
                  Default branch name (main branch)*
                </Typography>
              </Stack>
              <Divider />
            </Stack>
            <Box maxWidth={362}>
              <TextField
                fullWidth
                variant="outlined"
                label="Operational name(code) *"
                defaultValue="Corporate office"
                InputLabelProps={{ shrink: true }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    height: 56,
                    borderRadius: 1,
                    bgcolor: "common.white",
                  },
                  "& .MuiInputBase-input": {
                    fontSize: 14,
                  },
                }}
              />
            </Box>
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "center" }}
              spacing={2}
              minHeight={70}
            >
              <Typography variant="body2" sx={{ color: "#d14343" }}>
                All fields are mandatory
              </Typography>
              <Stack direction="row" spacing={1.75}>
                <Button
                  variant="outlined"
                  endIcon={<ClearIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    textTransform: "none",
                    borderColor: "#072e77",
                    color: "#072e77",
                    borderRadius: 1,
                    px: 2.5,
                    py: 1.25,
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="outlined"
                  endIcon={<SaveOutlinedIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    textTransform: "none",
                    borderColor: "#072e77",
                    color: "#072e77",
                    borderRadius: 1,
                    px: 2.5,
                    py: 1.25,
                  }}
                >
                  Save &amp; Continue
                </Button>
              </Stack>
            </Stack>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
