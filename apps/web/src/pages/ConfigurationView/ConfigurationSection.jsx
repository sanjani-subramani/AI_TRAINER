import AddIcon from "@mui/icons-material/Add";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import {
  Box,
  Button,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";

const companyInfoFields = [
  { label: "Company name", value: "Company name" },
  { label: "Company type", value: "Company type" },
  { label: "City", value: "Bangalore" },
  {
    label: "Address",
    value:
      "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
  },
];

const documentFields = [
  { label: "PAN with number" },
  { label: "GST with number" },
  { label: "TAN certificate" },
  { label: "Other certificates" },
];

const webAndLogoFields = [
  { label: "web address", value: "www.abcd.com", type: "text" },
  { label: "Logo", type: "document" },
];

const authorizedPersonFields = [
  { label: "Mobile number", value: "+91 9000000000" },
  { label: "Name", value: "Ram" },
  { label: "Din number", value: "1234567890" },
];

const defaultBranchFields = [
  { label: "Operational name(code) *", value: "Corporate office" },
];

function ReadOnlyField({ label, value, multiline = false }) {
  return (
    <Stack spacing={0.75} minWidth={0}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body2"
        color="text.primary"
        sx={{
          lineHeight: 1.4,
          wordBreak: multiline ? "break-word" : "normal",
        }}
      >
        {value}
      </Typography>
    </Stack>
  );
}

function DocumentField({ label }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="flex-start">
      <Box
        sx={{
          width: 26,
          height: 26,
          borderRadius: 0.5,
          bgcolor: "action.disabledBackground",
          color: "action.active",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mt: 0.5,
          flexShrink: 0,
        }}
      >
        <ImageOutlinedIcon sx={{ fontSize: 18 }} />
      </Box>
      <Stack spacing={0.25}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Link
          component="button"
          type="button"
          underline="always"
          color="#4f79b7"
          sx={{
            alignSelf: "flex-start",
            fontSize: 14,
            lineHeight: 1.4,
            textAlign: "left",
            background: "none",
            border: 0,
            p: 0,
            cursor: "pointer",
          }}
        >
          View
        </Link>
      </Stack>
    </Stack>
  );
}

export default function ConfigurationSection() {
  const [expanded, setExpanded] = useState({
    configuration: true,
    department: true,
    hierarchy: true,
  });

  return (
    <Box component="section" width="100">
      <Typography variant="body2" sx={{ mb: 1.5 }}>
        I see an expanded Configuration section inside a larger page, with a
        light gray page background and white cards. The main card shows Company
        information, document links, Authorized person, and Default branch name
        details, followed by a warning message and four action buttons aligned
        to the right. Beneath it are two additional white accordion-style rows
        for Department and Organization hierarchy, each with action buttons on
        the right and an expand/collapse chevron.
      </Typography>
      <Stack spacing={1.5}>
        <Box component="header">
          <Button
            onClick={() =>
              setExpanded((prev) => ({
                ...prev,
                configuration: !prev.configuration,
              }))
            }
            startIcon={
              <KeyboardArrowDownIcon
                sx={{
                  transform: expanded.configuration
                    ? "rotate(0deg)"
                    : "rotate(-90deg)",
                  transition: "transform 0.2s ease",
                }}
              />
            }
            sx={{
              p: 0,
              minWidth: 0,
              color: "text.primary",
              textTransform: "none",
              justifyContent: "flex-start",
              fontSize: 14,
              fontWeight: 400,
            }}
          >
            Configuration
          </Button>
        </Box>
        {expanded.configuration && (
          <>
            <Paper
              elevation={0}
              sx={{
                borderRadius: 2,
                bgcolor: "#fff",
                px: 2.5,
                pt: 1.5,
                pb: 4,
              }}
            >
              <Stack spacing={3}>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  alignItems={{ xs: "flex-start", md: "center" }}
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Typography
                    variant="subtitle2"
                    color="text.primary"
                    fontWeight={600}
                  >
                    Company information
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Typography variant="body2" color="text.primary">
                      License Upto (date) -{" "}
                      <Box component="span" sx={{ fontWeight: 600 }}>
                        20/01/2022
                      </Box>
                    </Typography>
                    <EditOutlinedIcon
                      sx={{ fontSize: 16, color: "action.disabled" }}
                    />
                  </Stack>
                </Stack>
                <Divider />
                <Grid container spacing={3}>
                  {companyInfoFields.map((field) => (
                    <Grid item xs={12} sm={6} md={3} key={field.label}>
                      <ReadOnlyField
                        label={field.label}
                        value={field.value}
                        multiline={field.label === "Address"}
                      />
                    </Grid>
                  ))}
                </Grid>
                <Grid container spacing={3}>
                  {documentFields.map((field) => (
                    <Grid item xs={12} sm={6} md={3} key={field.label}>
                      <DocumentField label={field.label} />
                    </Grid>
                  ))}
                </Grid>
                <Grid container spacing={3}>
                  {webAndLogoFields.map((field) => (
                    <Grid item xs={12} sm={6} md={3} key={field.label}>
                      {field.type === "document" ? (
                        <DocumentField label={field.label} />
                      ) : (
                        <ReadOnlyField
                          label={field.label}
                          value={field.value}
                        />
                      )}
                    </Grid>
                  ))}
                </Grid>
                <Box>
                  <Box sx={{ py: 1.5 }}>
                    <Typography
                      variant="subtitle2"
                      color="text.primary"
                      fontWeight={600}
                    >
                      Authorized person
                    </Typography>
                  </Box>
                  <Divider />
                </Box>
                <Grid container spacing={3}>
                  {authorizedPersonFields.map((field) => (
                    <Grid item xs={12} sm={6} md={3} key={field.label}>
                      <ReadOnlyField label={field.label} value={field.value} />
                    </Grid>
                  ))}
                </Grid>
                <Box>
                  <Box sx={{ py: 1.5 }}>
                    <Typography
                      variant="subtitle2"
                      color="text.primary"
                      fontWeight={600}
                    >
                      Default branch name (main branch)*
                    </Typography>
                  </Box>
                  <Divider />
                </Box>
                <Grid container spacing={3}>
                  {defaultBranchFields.map((field) => (
                    <Grid item xs={12} sm={6} md={3} key={field.label}>
                      <ReadOnlyField label={field.label} value={field.value} />
                    </Grid>
                  ))}
                </Grid>
                <Stack
                  direction={{ xs: "column", lg: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", lg: "center" }}
                  spacing={2}
                  sx={{ pt: 1 }}
                >
                  <Typography variant="body2" sx={{ color: "#d35b5b" }}>
                    All fields are mandatory
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <Button
                      variant="outlined"
                      startIcon={<CloseIcon />}
                      sx={{
                        textTransform: "none",
                        color: "text.disabled",
                        borderColor: "divider",
                        bgcolor: "#f5f5f5",
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<EditOutlinedIcon />}
                      sx={{
                        textTransform: "none",
                        color: "#072E77",
                        borderColor: "#072E77",
                        bgcolor: "#fff",
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<SaveOutlinedIcon />}
                      sx={{
                        textTransform: "none",
                        color: "text.disabled",
                        borderColor: "divider",
                        bgcolor: "#f5f5f5",
                      }}
                    >
                      Save
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<AddIcon />}
                      sx={{
                        textTransform: "none",
                        color: "text.disabled",
                        borderColor: "divider",
                        bgcolor: "#f5f5f5",
                      }}
                    >
                      Save &amp; Continue
                    </Button>
                  </Stack>
                </Stack>
              </Stack>
            </Paper>
            <Paper
              elevation={0}
              sx={{
                borderRadius: 2,
                bgcolor: "#fff",
                px: 2.5,
                py: 1.75,
              }}
            >
              <Stack
                direction={{ xs: "column", md: "row" }}
                alignItems={{ xs: "flex-start", md: "center" }}
                justifyContent="space-between"
                spacing={2}
              >
                <Typography
                  variant="subtitle2"
                  color="text.primary"
                  fontWeight={600}
                >
                  Department
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Button
                    variant="outlined"
                    endIcon={<AddIcon />}
                    sx={{
                      textTransform: "none",
                      color: "text.disabled",
                      borderColor: "divider",
                      bgcolor: "#f5f5f5",
                    }}
                  >
                    Add Department
                  </Button>
                  <IconButton
                    onClick={() =>
                      setExpanded((prev) => ({
                        ...prev,
                        department: !prev.department,
                      }))
                    }
                    size="small"
                  >
                    <ChevronRightIcon
                      sx={{
                        transform: expanded.department
                          ? "rotate(-90deg)"
                          : "rotate(90deg)",
                        transition: "transform 0.2s ease",
                        color: "text.secondary",
                      }}
                    />
                  </IconButton>
                </Stack>
              </Stack>
            </Paper>
            <Paper
              elevation={0}
              sx={{
                borderRadius: 2,
                bgcolor: "#fff",
                px: 2.5,
                py: 1.75,
              }}
            >
              <Stack
                direction={{ xs: "column", md: "row" }}
                alignItems={{ xs: "flex-start", md: "center" }}
                justifyContent="space-between"
                spacing={2}
              >
                <Typography
                  variant="subtitle2"
                  color="text.primary"
                  fontWeight={600}
                >
                  Organization hierarchy
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                >
                  <Button
                    variant="outlined"
                    endIcon={<AddIcon />}
                    sx={{
                      textTransform: "none",
                      color: "text.disabled",
                      borderColor: "divider",
                      bgcolor: "#f5f5f5",
                    }}
                  >
                    Add Hierarchy
                  </Button>
                  <Button
                    variant="outlined"
                    endIcon={<EditOutlinedIcon />}
                    sx={{
                      textTransform: "none",
                      color: "text.disabled",
                      borderColor: "divider",
                      bgcolor: "#f5f5f5",
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outlined"
                    endIcon={<DeleteOutlineIcon />}
                    sx={{
                      textTransform: "none",
                      color: "text.disabled",
                      borderColor: "divider",
                      bgcolor: "#f5f5f5",
                    }}
                  >
                    Delete
                  </Button>
                  <IconButton
                    onClick={() =>
                      setExpanded((prev) => ({
                        ...prev,
                        hierarchy: !prev.hierarchy,
                      }))
                    }
                    size="small"
                  >
                    <ChevronRightIcon
                      sx={{
                        transform: expanded.hierarchy
                          ? "rotate(-90deg)"
                          : "rotate(90deg)",
                        transition: "transform 0.2s ease",
                        color: "text.secondary",
                      }}
                    />
                  </IconButton>
                </Stack>
              </Stack>
            </Paper>
          </>
        )}
      </Stack>
    </Box>
  );
}
