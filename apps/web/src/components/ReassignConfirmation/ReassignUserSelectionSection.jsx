import RemoveIcon from "@mui/icons-material/Remove";
import { Box, Radio, Stack, Typography, useTheme } from "@mui/material";

const treeRows = [
  {
    type: "group",
    label: "All Department (Default)",
    level: 0,
    expanded: false,
    highlighted: false,
  },
  { type: "label", label: "Nation", level: 0, highlighted: false },
  {
    type: "group",
    label: "India",
    level: 0,
    expanded: true,
    highlighted: false,
  },
  { type: "label", label: "State", level: 1, highlighted: false },
  {
    type: "group",
    label: "Karnataka",
    level: 1,
    expanded: true,
    highlighted: false,
  },
  { type: "label", label: "Zone", level: 2, highlighted: false },
  {
    type: "group",
    label: "KA-Zone 1",
    level: 2,
    expanded: true,
    highlighted: false,
  },
  { type: "label", label: "Subzone", level: 3, highlighted: false },
  { type: "group", label: "A1", level: 3, expanded: true, highlighted: false },
  { type: "label", label: "Branch", level: 4, highlighted: false },
  { type: "group", label: "YPR", level: 4, expanded: true, highlighted: false },
  { type: "label", label: "Route", level: 5, highlighted: false },
  {
    type: "group",
    label: "YPR-R1",
    level: 5,
    expanded: true,
    highlighted: true,
  },
  { type: "label", label: "Employee", level: 6, highlighted: false },
  { type: "employee", label: "Ragavendra", level: 6 },
  { type: "employee", label: "Sumedha", level: 6 },
  { type: "employee", label: "Amaranath reddy", level: 6 },
  {
    type: "group",
    label: "YPR-R2",
    level: 5,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "YPR-R2",
    level: 5,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "YPR-R3",
    level: 5,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "YPR-R4",
    level: 5,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "YPR-R5",
    level: 5,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "SGB",
    level: 4,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "PTR",
    level: 4,
    expanded: false,
    highlighted: false,
  },
  { type: "group", label: "B1", level: 3, expanded: false, highlighted: false },
  { type: "group", label: "B1", level: 3, expanded: false, highlighted: false },
  { type: "group", label: "C1", level: 3, expanded: false, highlighted: false },
  { type: "group", label: "D1", level: 3, expanded: false, highlighted: false },
  { type: "group", label: "E1", level: 3, expanded: false, highlighted: false },
  { type: "group", label: "F1", level: 3, expanded: false, highlighted: false },
  {
    type: "group",
    label: "KA-Zone 2",
    level: 2,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "KA-Zone 3",
    level: 2,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "KA-Zone 4",
    level: 2,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "KA-Zone 5",
    level: 2,
    expanded: false,
    highlighted: false,
  },
  {
    type: "group",
    label: "KA-Zone 6",
    level: 2,
    expanded: false,
    highlighted: false,
  },
];

const INDENT_STEP = 33;

const ExpandIndicator = ({ expanded }) => (
  <Box
    aria-hidden="true"
    sx={{
      width: 24,
      height: 24,
      border: "1px solid",
      borderColor: "divider",
      bgcolor: "common.white",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    {expanded ? (
      <RemoveIcon sx={{ fontSize: 14, color: "text.secondary" }} />
    ) : (
      <Box
        component="span"
        sx={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          border: "1.5px solid",
          borderColor: "text.secondary",
          display: "inline-block",
          boxSizing: "border-box",
        }}
      />
    )}
  </Box>
);

const TreeRow = ({ row }) => {
  const theme = useTheme();
  const indent = row.level * INDENT_STEP;

  if (row.type === "label") {
    return (
      <Box
        component="li"
        sx={{
          listStyle: "none",
          pl: `${indent}px`,
          pr: 2,
          py: 0.25,
        }}
      >
        <Typography
          variant="body2"
          sx={{
            fontSize: 12,
            lineHeight: "22px",
            color: theme.palette.primary.main,
          }}
        >
          {row.label}
        </Typography>
      </Box>
    );
  }

  if (row.type === "employee") {
    return (
      <Box
        component="li"
        sx={{
          listStyle: "none",
          pl: `${indent}px`,
          pr: 2,
          py: 0.25,
        }}
      >
        <Stack direction="row" spacing={0.75} alignItems="center">
          <Radio
            checked={false}
            value={row.label}
            size="small"
            disableRipple
            sx={{
              p: 0,
              color: theme.palette.primary.main,
              "& .MuiSvgIcon-root": {
                fontSize: 24,
              },
            }}
          />
          <Typography
            variant="body1"
            sx={{
              fontSize: 14,
              lineHeight: "22px",
              fontWeight: 600,
              color: "text.primary",
            }}
          >
            {row.label}
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      component="li"
      sx={{
        listStyle: "none",
        bgcolor: row.highlighted ? "grey.100" : "transparent",
        px: row.highlighted ? 0 : undefined,
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{
          pl: `${indent}px`,
          pr: 2,
          py: 0.25,
          minHeight: 28,
        }}
      >
        <ExpandIndicator expanded={row.expanded} />
        <Typography
          variant="body1"
          sx={{
            fontSize: 14,
            lineHeight: "22px",
            fontWeight: 600,
            color: row.level === 0 ? "primary.main" : "text.primary",
          }}
        >
          {row.label}
        </Typography>
      </Stack>
    </Box>
  );
};

const ReassignUserSelectionSection = () => {
  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        height: 472,
        overflowY: "auto",
        overflowX: "hidden",
        bgcolor: "common.white",
      }}
    >
      <Box component="nav" aria-label="Reassign user hierarchy">
        <Box
          component="ul"
          sx={{
            m: 0,
            px: 2.25,
            py: 0,
          }}
        >
          {treeRows.map((row, index) => (
            <TreeRow key={`${row.type}-${row.label}-${index}`} row={row} />
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default ReassignUserSelectionSection;
