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
  { type: "first", ariaLabel: "First page" },
  { type: "prev", ariaLabel: "Previous page" },
  { type: "page", value: 1, selected: true },
  { type: "page", value: 2 },
  { type: "page", value: 3 },
  { type: "page", value: 4 },
  { type: "page", value: 5 },
  { type: "page", value: 6 },
  { type: "ellipsis", value: "..." },
  { type: "page", value: 10 },
  { type: "next", ariaLabel: "Next page" },
  { type: "last", ariaLabel: "Last page" },
];

const pageOptions = [1];

const controlButtonSx = {
  width: 32,
  height: 32,
  borderRadius: "8px",
  border: "1px solid #f1f1f1",
  bgcolor: "#fff",
  color: "#333333",
  p: 0,
};

const pageButtonSx = {
  minWidth: 32,
  width: 32,
  height: 32,
  borderRadius: "8px",
  typography: "subtitle2",
  fontWeight: 600,
  p: 0,
};

const PaginationFooterSection = () => {
  const [page, setPage] = React.useState(1);

  return (
    <Box component="section" aria-label="Pagination footer" width="100%">
      <Stack
        direction="row"
        justifyContent="flex-end"
        alignItems="center"
        spacing={6.25}
        flexWrap="wrap"
        useFlexGap
      >
        <Stack direction="row" spacing={0.625} alignItems="center">
          {paginationItems.map((item, index) => {
            if (item.type === "first") {
              return (
                <IconButton
                  key={`${item.type}-${index}`}
                  aria-label={item.ariaLabel}
                  size="small"
                  sx={controlButtonSx}
                >
                  <FirstPageIcon sx={{ fontSize: 16 }} />
                </IconButton>
              );
            }

            if (item.type === "prev") {
              return (
                <IconButton
                  key={`${item.type}-${index}`}
                  aria-label={item.ariaLabel}
                  size="small"
                  sx={controlButtonSx}
                >
                  <KeyboardArrowLeftIcon sx={{ fontSize: 16 }} />
                </IconButton>
              );
            }

            if (item.type === "next") {
              return (
                <IconButton
                  key={`${item.type}-${index}`}
                  aria-label={item.ariaLabel}
                  size="small"
                  sx={controlButtonSx}
                >
                  <KeyboardArrowRightIcon sx={{ fontSize: 16 }} />
                </IconButton>
              );
            }

            if (item.type === "last") {
              return (
                <IconButton
                  key={`${item.type}-${index}`}
                  aria-label={item.ariaLabel}
                  size="small"
                  sx={controlButtonSx}
                >
                  <LastPageIcon sx={{ fontSize: 16 }} />
                </IconButton>
              );
            }

            if (item.type === "ellipsis") {
              return (
                <Box
                  key={`${item.type}-${index}`}
                  sx={{
                    ...pageButtonSx,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: "#fff",
                    color: "#333333",
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    fontWeight={600}
                    lineHeight={1}
                  >
                    {item.value}
                  </Typography>
                </Box>
              );
            }

            return (
              <IconButton
                key={`${item.type}-${item.value}`}
                aria-label={`Page ${item.value}`}
                aria-current={item.selected ? "page" : undefined}
                size="small"
                onClick={() => setPage(Number(item.value))}
                sx={{
                  ...pageButtonSx,
                  bgcolor: item.selected ? "brand.main" : "#fff",
                  color: item.selected ? "#fff" : "#333333",
                  border: item.selected ? "none" : "1px solid #f1f1f1",
                  "&:hover": {
                    bgcolor: item.selected ? "brand.main" : "#f8f8f8",
                  },
                }}
              >
                {item.value}
              </IconButton>
            );
          })}
        </Stack>

      </Stack>
    </Box>
  );
};

export default PaginationFooterSection;
