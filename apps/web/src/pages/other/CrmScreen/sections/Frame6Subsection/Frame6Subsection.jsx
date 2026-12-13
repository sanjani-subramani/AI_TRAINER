import AppsIcon from "@mui/icons-material/Apps";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import PhoneIcon from "@mui/icons-material/Phone";
import {
  Avatar,
  Box,
  Button,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

const topActionDots = Array.from({ length: 6 });
const menuDots = Array.from({ length: 3 });

export const Frame6Subsection = () => {
  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
        px: 2,
      }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{
          bgcolor: "#fff",
          borderRadius: 1.5,
          px: 1.5,
          py: 0.75,
          boxShadow: "0px 10px 10px rgba(0,0,0,0.25)",
          border: "1px solid transparent",
          backgroundImage:
            "linear-gradient(#ffffff, #ffffff), linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
          backgroundOrigin: "border-box",
          backgroundClip: "padding-box, border-box",
          minHeight: 66,
          maxWidth: "100%",
          overflowX: "auto",
        }}
      >
        <Box
          aria-label="Applications"
          role="button"
          tabIndex={0}
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 6px)",
            gridTemplateRows: "repeat(3, 6px)",
            gap: "3px",
            p: 0.5,
            cursor: "pointer",
          }}
        >
          {topActionDots.map((_, index) => (
            <Box
              key={index}
              sx={{
                width: 6,
                height: 6,
                bgcolor: "#d9d9d9",
                borderRadius: "3px",
              }}
            />
          ))}
        </Box>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Button
            variant="outlined"
            startIcon={<PauseCircleOutlineIcon sx={{ fontSize: 18 }} />}
            sx={{
              minWidth: "auto",
              height: 36,
              px: 1.25,
              borderRadius: 5,
              textTransform: "none",
              fontSize: 12,
              color: "#F59E0B",
              borderColor: "#F59E0B",
              lineHeight: 2,
              whiteSpace: "nowrap",
            }}
          >
            Break
          </Button>
          <IconButton
            aria-label="Apps"
            sx={{
              width: 52,
              height: 36,
              borderRadius: 5,
              border: "1px solid",
              borderColor: "#8E98A8",
              bgcolor: "#fff",
            }}
          >
            <AppsIcon sx={{ fontSize: 20, color: "#4B5563" }} />
          </IconButton>
          <Button
            variant="outlined"
            sx={{
              minWidth: "auto",
              height: 36,
              px: 1.5,
              borderRadius: "999px",
              textTransform: "none",
              fontSize: 12,
              color: "#4B5563",
              borderColor: "rgba(0,0,0,0.2)",
              lineHeight: 2,
              whiteSpace: "nowrap",
            }}
          >
            01.05.01
          </Button>
        </Stack>
        <Stack spacing={0.5} alignItems="center" justifyContent="center">
          {menuDots.map((_, index) => (
            <Box
              key={index}
              sx={{
                width: 4,
                height: 4,
                bgcolor: "#2563EB",
                borderRadius: "2px",
              }}
            />
          ))}
        </Stack>
        <Button
          variant="outlined"
          sx={{
            minWidth: "auto",
            height: 32,
            px: 1.75,
            borderRadius: "999px",
            textTransform: "none",
            fontSize: 12,
            color: "#4B5563",
            borderColor: "rgba(0,0,0,0.2)",
            lineHeight: 2,
            whiteSpace: "nowrap",
          }}
        >
          Dispose lead
        </Button>
        <Box
          sx={{
            bgcolor: "#f0f2f3",
            borderRadius: 2,
            px: 1.25,
            py: 1,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <IconButton
              aria-label="Previous"
              size="small"
              sx={{
                width: 18,
                height: 18,
                border: "1px solid",
                borderColor: "rgba(0,0,0,0.25)",
                bgcolor: "#fff",
              }}
            >
              <KeyboardArrowLeftIcon sx={{ fontSize: 14, color: "#4B5563" }} />
            </IconButton>
            <Stack direction="row" spacing={0.75} alignItems="flex-end">
              <Typography
                variant="body2"
                sx={{
                  fontSize: 12,
                  color: "#4B5563",
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                }}
              >
                Action on number
                <br />
                <Box component="span" sx={{ color: "#ff4a00" }}>
                  9900000619
                </Box>
              </Typography>
              <EditOutlinedIcon
                sx={{ fontSize: 12, color: "#6B7280", mb: 0.5 }}
              />
            </Stack>
            <IconButton
              aria-label="Next"
              size="small"
              sx={{
                width: 18,
                height: 18,
                border: "1px solid",
                borderColor: "rgba(0,0,0,0.25)",
                bgcolor: "#fff",
              }}
            >
              <KeyboardArrowRightIcon sx={{ fontSize: 14, color: "#4B5563" }} />
            </IconButton>
            <Button
              startIcon={
                <Avatar
                  sx={{
                    width: 20,
                    height: 20,
                    bgcolor: "transparent",
                  }}
                >
                  <PhoneIcon sx={{ fontSize: 14, color: "#fff" }} />
                </Avatar>
              }
              sx={{
                minWidth: "auto",
                height: 31,
                px: 1.25,
                borderRadius: 1,
                textTransform: "none",
                color: "#fff",
                fontSize: 12,
                lineHeight: 2,
                whiteSpace: "nowrap",
                background:
                  "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                "&:hover": {
                  background:
                    "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                },
              }}
            >
              00.05.01
            </Button>
          </Stack>
        </Box>
        <IconButton aria-label="More actions" size="small">
          <MoreVertIcon sx={{ fontSize: 18, color: "#4B5563" }} />
        </IconButton>
      </Stack>
    </Box>
  );
};
