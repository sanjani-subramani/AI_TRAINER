import FirstPageIcon from "@mui/icons-material/FirstPage";
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import LastPageIcon from "@mui/icons-material/LastPage";
import {
  Box,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import React from "react";

const paginationItems = [
  { type: "icon", key: "first", icon: <FirstPageIcon fontSize="inherit" /> },
  {
    type: "icon",
    key: "prev",
    icon: <KeyboardArrowLeftIcon fontSize="inherit" />,
  },
  { type: "page", key: "1", label: "1", selected: true },
  { type: "page", key: "2", label: "2" },
  { type: "page", key: "3", label: "3" },
  { type: "page", key: "4", label: "4" },
  { type: "page", key: "5", label: "5" },
  { type: "page", key: "6", label: "6" },
  { type: "ellipsis", key: "ellipsis", label: "..." },
  { type: "page", key: "10", label: "10" },
  {
    type: "icon",
    key: "next",
    icon: <KeyboardArrowRightIcon fontSize="inherit" />,
  },
  { type: "icon", key: "last", icon: <LastPageIcon fontSize="inherit" /> },
];

const pageOptions = ["1"];

const buttonSx = {
  width: 32,
  height: 32,
  borderRadius: "8px",
  border: "1px solid",
  borderColor: "#f1f1f1",
  bgcolor: "#ffffff",
  color: "#333333",
  fontSize: 16,
  p: 0,
};

const pageButtonSx = {
  minWidth: 32,
  width: 32,
  height: 32,
  borderRadius: "8px",
  p: 0,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1,
  color: "#333333",
  border: "1px solid #f1f1f1",
  bgcolor: "#ffffff",
  "&:hover": {
    bgcolor: "#f8f8f8",
    borderColor: "#e8e8e8",
  },
};

export const CampaignPaginationSection = () => {
  const [page, setPage] = React.useState("1");

  return (
    <Box component="section" width="100%">
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="flex-end"
        spacing={6.25}
        flexWrap="wrap"
        useFlexGap
      >
        <Stack direction="row" spacing={0.625} alignItems="center">
          {paginationItems.map((item) => {
            if (item.type === "icon") {
              return (
                <IconButton
                  key={item.key}
                  aria-label={item.key}
                  size="small"
                  sx={buttonSx}
                >
                  {item.icon}
                </IconButton>
              );
            }

            if (item.type === "ellipsis") {
              return (
                <Box
                  key={item.key}
                  sx={{
                    width: 32,
                    height: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "8px",
                    bgcolor: "#ffffff",
                  }}
                >
                  <Typography
                    component="span"
                    sx={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#333333",
                      lineHeight: 1,
                    }}
                  >
                    {item.label}
                  </Typography>
                </Box>
              );
            }

            return (
              <Box
                key={item.key}
                component="button"
                type="button"
                aria-current={item.selected ? "page" : undefined}
                sx={{
                  ...pageButtonSx,
                  border: item.selected ? "none" : pageButtonSx.border,
                  bgcolor: item.selected ? "brand.main" : pageButtonSx.bgcolor,
                  color: item.selected ? "#ffffff" : pageButtonSx.color,
                  cursor: "pointer",
                }}
              >
                {item.label}
              </Box>
            );
          })}
        </Stack>

      </Stack>
    </Box>
  );
};

export default CampaignPaginationSection;
