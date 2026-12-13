import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import KeyboardDoubleArrowLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeft";
import KeyboardDoubleArrowRightIcon from "@mui/icons-material/KeyboardDoubleArrowRight";
import {
  Box,
  IconButton,
  MenuItem,
  Pagination,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import React from "react";

const pageItems = [1, 2, 3, 4, 5, 6, "...", 10];
const pageOptions = [1];

const PaginationControlsSection = () => {
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSelect, setPageSelect] = React.useState(1);

  const handlePageChange = (_, value) => {
    if (typeof value === "number") {
      setCurrentPage(value);
      setPageSelect(value);
    }
  };

  const handleSelectChange = (event) => {
    const value = Number(event.target.value);
    setPageSelect(value);
    setCurrentPage(value);
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <Stack
        direction="row"
        spacing={6.25}
        alignItems="center"
        justifyContent="flex-end"
        sx={{
          width: "100%",
          flexWrap: "wrap",
          rowGap: 2,
        }}
      >
        <Stack direction="row" spacing={0.625} alignItems="center">
          <IconButton
            size="small"
            aria-label="First page"
            sx={{
              width: 32,
              height: 32,
              border: "1px solid",
              borderColor: "#f1f1f1",
              borderRadius: 2,
              bgcolor: "#fff",
              color: "#333333",
            }}
          >
            <KeyboardDoubleArrowLeftIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton
            size="small"
            aria-label="Previous page"
            sx={{
              width: 32,
              height: 32,
              border: "1px solid",
              borderColor: "#f1f1f1",
              borderRadius: 2,
              bgcolor: "#fff",
              color: "#333333",
            }}
          >
            <KeyboardArrowLeftIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <Pagination
            count={10}
            page={currentPage}
            onChange={handlePageChange}
            hidePrevButton
            hideNextButton
            siblingCount={4}
            boundaryCount={1}
            renderItem={(item) => {
              if (
                item.type === "start-ellipsis" ||
                item.type === "end-ellipsis"
              ) {
                return (
                  <Box
                    component="button"
                    type="button"
                    aria-label="More pages"
                    disabled
                    sx={{
                      width: 32,
                      height: 32,
                      border: "none",
                      bgcolor: "#fff",
                      borderRadius: 2,
                      p: 0,
                      color: "#333333",
                      typography: "subtitle2",
                      fontWeight: 600,
                      cursor: "default",
                    }}
                  >
                    ...
                  </Box>
                );
              }

              const label = Number(item.page);
              const isSelected = item.selected;
              const isVisible = pageItems.includes(label);

              if (!isVisible) {
                return null;
              }

              return (
                <Box
                  component="button"
                  type="button"
                  onClick={(event) => item.onClick?.(event)}
                  aria-current={isSelected ? "page" : undefined}
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 2,
                    border: isSelected ? "none" : "1px solid #f1f1f1",
                    bgcolor: isSelected ? "brand.main" : "#fff",
                    color: isSelected ? "#fff" : "#333333",
                    p: 0,
                    typography: "subtitle2",
                    "&:hover": {
                      bgcolor: isSelected ? "brand.main" : "#f8f8f8",
                    },
                  }}
                >
                  {label}
                </Box>
              );
            }}
            sx={{
              "& .MuiPagination-ul": {
                flexWrap: "nowrap",
                gap: "5px",
              },
            }}
          />
          <IconButton
            size="small"
            aria-label="Next page"
            sx={{
              width: 32,
              height: 32,
              border: "1px solid",
              borderColor: "#f1f1f1",
              borderRadius: 2,
              bgcolor: "#fff",
              color: "#333333",
            }}
          >
            <KeyboardArrowRightIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton
            size="small"
            aria-label="Last page"
            sx={{
              width: 32,
              height: 32,
              border: "1px solid",
              borderColor: "#f1f1f1",
              borderRadius: 2,
              bgcolor: "#fff",
              color: "#333333",
            }}
          >
            <KeyboardDoubleArrowRightIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>

      </Stack>
    </Box>
  );
};

export default PaginationControlsSection;
