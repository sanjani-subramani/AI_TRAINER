import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import KeyboardDoubleArrowLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeft";
import KeyboardDoubleArrowRightIcon from "@mui/icons-material/KeyboardDoubleArrowRight";
import {
  Box,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import React from "react";

const paginationItems = ["1", "2", "3", "4", "5", "6", "...", "10"];
const pageOptions = ["1"];

const CampaignPaginationSection = () => {
  const [selectedPage, setSelectedPage] = React.useState("1");

  return (
    <Box
      component="section"
      aria-label="Campaign pagination"
      sx={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: { xs: 2, sm: 4, md: "50px" },
        flexWrap: "wrap",
      }}
    >
      <Stack direction="row" spacing="5px" alignItems="center">
        <IconButton
          size="small"
          aria-label="First page"
          sx={{
            width: 32,
            height: 32,
            borderRadius: "8px",
            border: "1px solid",
            borderColor: "#f1f1f1",
            bgcolor: "common.white",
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
            borderRadius: "8px",
            border: "1px solid",
            borderColor: "#f1f1f1",
            bgcolor: "common.white",
            color: "#333333",
          }}
        >
          <KeyboardArrowLeftIcon sx={{ fontSize: 16 }} />
        </IconButton>
        {paginationItems.map((item, index) => {
          const isActive = item === "1";
          const isEllipsis = item === "...";

          return (
            <Box
              key={`${item}-${index}`}
              component={isEllipsis ? "span" : "button"}
              type={isEllipsis ? undefined : "button"}
              aria-current={isActive ? "page" : undefined}
              disabled={isEllipsis}
              sx={{
                width: 32,
                height: 32,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                p: "10px",
                borderRadius: "8px",
                border: isActive || isEllipsis ? "none" : "1px solid #f1f1f1",
                bgcolor: isActive ? "brand.main" : "common.white",
                color: isActive ? "common.white" : "#333333",
                fontSize: 13,
                fontWeight: 600,
                fontFamily: '"Open Sans", sans-serif',
                lineHeight: 1,
                cursor: isEllipsis ? "default" : "pointer",
                minWidth: 32,
              }}
            >
              {item}
            </Box>
          );
        })}

        <IconButton
          size="small"
          aria-label="Next page"
          sx={{
            width: 32,
            height: 32,
            borderRadius: "8px",
            border: "1px solid",
            borderColor: "#f1f1f1",
            bgcolor: "common.white",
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
            borderRadius: "8px",
            border: "1px solid",
            borderColor: "#f1f1f1",
            bgcolor: "common.white",
            color: "#333333",
          }}
        >
          <KeyboardDoubleArrowRightIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Stack>

    </Box>
  );
};

export default CampaignPaginationSection;
