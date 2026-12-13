import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import Close from "@mui/icons-material/Close";
import ExpandLess from "@mui/icons-material/ExpandLess";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import SaveOutlined from "@mui/icons-material/SaveOutlined";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  Typography,
} from "@mui/material";

const detailFields = [
  { label: "Customer Name", value: "Sachin" },
  { label: "Contact number", value: "8618407477" },
  { label: "Address", value: "BANGALURU RAJAJINAGAR...." },
  { label: "Email ID", value: "e@e.com", outlined: true },
  { label: "Product", value: "3x30", outlined: true },
  { label: "Initiator", value: "KISHORE KUMAR D K-KCEM2452" },
  { label: "Wings", value: "Document collection" },
  { label: "Branch", value: "SMG" },
  { label: "Group", value: "SMG-R1" },
  {
    label: "Primary allocated person",
    value: "KISHORE KUMAR D K-KCEM2452",
    outlined: true,
  },
  {
    label: "Secondary allocated person",
    value: "KISHORE KUMAR D K-KCEM2452",
    outlined: true,
  },
];

const statusOptions = ["HOT"];

const LabeledValue = ({
  label,
  value,
  outlined = false,
  calendar = false,
  select = false,
}) => {
  if (select) {
    return (
      <Box component="section" sx={{ width: "100%" }}>
        <InputLabel
          shrink
          sx={{
            position: "relative",
            transform: "none",
            mb: 0.5,
            fontSize: 12,
            color: "text.secondary",
          }}
        >
          {label}
        </InputLabel>
        <Select
          value={value}
          fullWidth
          displayEmpty
          size="small"
          IconComponent={KeyboardArrowDown}
          sx={{
            height: 32,
            borderRadius: 0.5,
            bgcolor: "common.white",
            "& .MuiSelect-select": {
              py: 0.75,
              fontSize: 13,
            },
          }}
        >
          {statusOptions.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
      </Box>
    );
  }

  if (outlined) {
    return (
      <Box component="section" sx={{ width: "100%" }}>
        <InputLabel
          shrink
          sx={{
            position: "relative",
            transform: "none",
            mb: 0.5,
            fontSize: 12,
            color: "text.secondary",
          }}
        >
          {label}
        </InputLabel>
        <OutlinedInput
          value={value}
          fullWidth
          size="small"
          readOnly
          endAdornment={
            calendar ? (
              <CalendarTodayOutlined
                sx={{ fontSize: 18, color: "text.secondary" }}
              />
            ) : null
          }
          sx={{
            height: 32,
            borderRadius: 0.5,
            fontSize: 13,
            "& input": {
              py: 0.75,
              px: 1.5,
            },
          }}
        />
      </Box>
    );
  }

  return (
    <Box component="section" sx={{ width: "100%" }}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", mb: 0.5 }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        color="text.primary"
        sx={{
          fontSize: 13,
          lineHeight: 1.4,
          wordBreak: "break-word",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
};

export const DivSubsection = () => {
  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        position: "relative",
        overflow: "hidden",
        px: 2,
        py: 1.5,
      }}
    >
      <Stack spacing={2} sx={{ width: "100%" }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ minHeight: 40 }}
        >
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <ChevronLeft sx={{ fontSize: 20, color: "text.secondary" }} />
            <Typography variant="body2" color="text.primary">
              Report
            </Typography>
          </Stack>
        </Stack>
        <Card
          elevation={0}
          sx={{
            borderRadius: 1,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: "0px 2px 4px rgba(34, 43, 69, 0.2)",
            bgcolor: "#fff",
          }}
        >
          <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
            <Stack spacing={2.5} sx={{ p: 2.5 }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={2}
              >
                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 600, color: "text.primary" }}
                >
                  Member details
                </Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.primary",
                      whiteSpace: "nowrap",
                      fontSize: 13,
                    }}
                  >
                    Generated Date 04 Dec 2021, 01:18 PM
                  </Typography>
                  <IconButton size="small" aria-label="collapse section">
                    <ExpandLess
                      sx={{ fontSize: 20, color: "text.secondary" }}
                    />
                  </IconButton>
                </Stack>
              </Stack>
              <Divider />
              <Grid container spacing={2}>
                {detailFields.slice(0, 4).map((field) => (
                  <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
                    <LabeledValue {...field} />
                  </Grid>
                ))}

                {detailFields.slice(4, 8).map((field) => (
                  <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
                    <LabeledValue {...field} />
                  </Grid>
                ))}

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue {...detailFields[8]} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue {...detailFields[9]} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue {...detailFields[10]} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue
                    label="Assigned date"
                    value="29-01-2025"
                    outlined
                    calendar
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue label="Status" value="HOT" select />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue
                    label="Remarks"
                    value="HE IS ELIGIBEL FOR 5*25 CHIT"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <LabeledValue label="Follow-up date" value="29-01-2025" />
                </Grid>
              </Grid>
              <Stack
                direction="row"
                justifyContent="flex-end"
                spacing={1.5}
                sx={{ pt: 1 }}
              >
                <Button
                  variant="outlined"
                  size="small"
                  endIcon={<Close sx={{ fontSize: 16 }} />}
                  sx={{
                    minWidth: 64,
                    textTransform: "none",
                    fontSize: 12,
                    borderColor: "#072e77",
                    color: "#072e77",
                    px: 1.5,
                    py: 0.75,
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  endIcon={<SaveOutlined sx={{ fontSize: 16 }} />}
                  sx={{
                    minWidth: 56,
                    textTransform: "none",
                    fontSize: 12,
                    borderColor: "#072e77",
                    color: "#072e77",
                    px: 1.5,
                    py: 0.75,
                  }}
                >
                  Save
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
};
