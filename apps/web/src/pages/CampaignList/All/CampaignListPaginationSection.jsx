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
import React, { useMemo } from "react";

const iconButtonSx = {
  width: 32,
  height: 32,
  borderRadius: "8px",
  border: "1px solid #f1f1f1",
  bgcolor: "#ffffff",
  color: "#333333",
  p: 0,
  "&:hover": {
    bgcolor: "#f8f8f8",
    borderColor: "#e6e6e6",
  },
  "&.Mui-disabled": {
    opacity: 0.5,
  }
};

const pageButtonSx = {
  minWidth: 32,
  width: 32,
  height: 32,
  borderRadius: "8px",
  border: "1px solid #f1f1f1",
  bgcolor: "#ffffff",
  color: "#333333",
  p: 0,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1,
  "&:hover": {
    bgcolor: "#f8f8f8",
    borderColor: "#e6e6e6",
  },
};

export const CampaignListPaginationSection = ({ totalItems, itemsPerPage = 10, currentPage = 1, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const pageOptions = Array.from({ length: totalPages }, (_, i) => i + 1);

  const paginationItems = useMemo(() => {
    const items = [];
    items.push({ type: "first", ariaLabel: "First page", disabled: currentPage === 1 });
    items.push({ type: "prev", ariaLabel: "Previous page", disabled: currentPage === 1 });

    const maxVisiblePages = 6;
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (currentPage <= 4 && totalPages > 6) {
      startPage = 1;
      endPage = 6;
    }

    for (let i = startPage; i <= endPage; i++) {
      items.push({ type: "page", value: i, selected: i === currentPage });
    }

    if (endPage < totalPages - 1) {
      items.push({ type: "ellipsis", value: "..." });
    }
    
    if (endPage < totalPages) {
      items.push({ type: "page", value: totalPages, selected: totalPages === currentPage });
    }

    items.push({ type: "next", ariaLabel: "Next page", disabled: currentPage === totalPages });
    items.push({ type: "last", ariaLabel: "Last page", disabled: currentPage === totalPages });

    return items;
  }, [currentPage, totalPages]);

  const handleNavClick = (type, disabled) => {
    if (disabled || !onPageChange) return;
    if (type === "first") onPageChange(1);
    if (type === "prev") onPageChange(Math.max(1, currentPage - 1));
    if (type === "next") onPageChange(Math.min(totalPages, currentPage + 1));
    if (type === "last") onPageChange(totalPages);
  };

  const handlePageClick = (value) => {
    if (value !== currentPage && onPageChange) {
      onPageChange(value);
    }
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: { xs: 2, sm: 4, md: "50px" },
        flexWrap: "wrap",
        pt: 2
      }}
    >
      <Stack direction="row" spacing="5px" alignItems="center">
        {paginationItems.map((item, index) => {
          if (item.type === "first") {
            return (
              <IconButton
                key={`${item.type}-${index}`}
                aria-label={item.ariaLabel}
                sx={iconButtonSx}
                disabled={item.disabled}
                onClick={() => handleNavClick(item.type, item.disabled)}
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
                sx={iconButtonSx}
                disabled={item.disabled}
                onClick={() => handleNavClick(item.type, item.disabled)}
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
                sx={iconButtonSx}
                disabled={item.disabled}
                onClick={() => handleNavClick(item.type, item.disabled)}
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
                sx={iconButtonSx}
                disabled={item.disabled}
                onClick={() => handleNavClick(item.type, item.disabled)}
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
                    color: "#333333",
                    fontSize: 13,
                    fontWeight: 600,
                    lineHeight: 1,
                  }}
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
              onClick={() => handlePageClick(item.value)}
              sx={{
                ...pageButtonSx,
                ...(item.selected && {
                  bgcolor: "brand.main",
                  borderColor: "brand.main",
                  color: "#ffffff",
                  "&:hover": {
                    bgcolor: "brand.main",
                    borderColor: "brand.main",
                    opacity: 0.9,
                  },
                }),
              }}
            >
              {item.value}
            </IconButton>
          );
        })}
      </Stack>

    </Box>
  );
};

export default CampaignListPaginationSection;

