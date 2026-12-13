import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import GroupWorkOutlinedIcon from "@mui/icons-material/GroupWorkOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import PersonSearchOutlinedIcon from "@mui/icons-material/PersonSearchOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import WorkOutlineOutlinedIcon from "@mui/icons-material/WorkOutlineOutlined";
import {
  Box,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

const mainNavItems = [
  { label: "Home", icon: HomeOutlinedIcon },
  { label: "Leads", icon: PersonSearchOutlinedIcon },
  { label: "Workflow", icon: GroupWorkOutlinedIcon },
  { label: "Tasks", icon: WorkOutlineOutlinedIcon },
  { label: "Reports", icon: AssignmentOutlinedIcon },
  { label: "Billing", icon: ReceiptLongOutlinedIcon },
];

export const SidebarCloseHover2Subsection = () => {
  return (
    <Box
      component="aside"
      sx={{
        width: 92,
        minWidth: 92,
        bgcolor: "common.white",
        borderRight: 1,
        borderColor: "rgba(0,0,0,0.1)",
        py: 3,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: "space-between",
        minHeight: "100%",
      }}
    >
      <Stack spacing={3} alignItems="center">
        <Stack spacing={3} alignItems="center" width="100%">
          <Stack spacing={0.5} alignItems="center">
            <Box
              component="img"
              src="/img/1-06-2.png"
              alt="Operation"
              sx={{
                width: 44,
                height: "auto",
                objectFit: "contain",
              }}
            />
            <Typography
              variant="body2"
              sx={{
                color: "#F58220",
                fontSize: 14,
                lineHeight: "20px",
                letterSpacing: "-0.28px",
                textAlign: "center",
              }}
            >
              Operation
            </Typography>
          </Stack>
          <Divider sx={{ width: "100%", borderColor: "#f6f6f6" }} />
          <Typography
            variant="caption"
            sx={{
              color: "#757575",
              fontSize: 10,
              fontWeight: 500,
              lineHeight: "12px",
              letterSpacing: "0.4px",
            }}
          >
            MAIN
          </Typography>
        </Stack>
        <Stack spacing={0.5} alignItems="center">
          {mainNavItems.map(({ label, icon: Icon }) => (
            <Tooltip key={label} title={label} placement="right">
              <IconButton
                aria-label={label}
                size="small"
                sx={{
                  width: 44,
                  height: 40,
                  borderRadius: 2,
                  color: "#222222",
                }}
              >
                <Icon sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
          ))}
        </Stack>
      </Stack>
      <Stack spacing={3} alignItems="center">
        <Divider sx={{ width: "100%", borderColor: "#f6f6f6" }} />
      </Stack>
      <Stack alignItems="center">
        <Tooltip title="Favorites" placement="right">
          <IconButton
            aria-label="Favorites"
            size="small"
            sx={{
              width: 44,
              height: 40,
              borderRadius: 2,
              color: "#222222",
            }}
          >
            <StarBorderOutlinedIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      </Stack>
    </Box>
  );
};
