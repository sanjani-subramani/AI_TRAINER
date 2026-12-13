import { companyStore } from '../../../stores/companyStore';
import { useSyncExternalStore } from 'react';
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import {
  Avatar,
  Badge,
  Box,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";


const dateTime = "11.20.00, 20/11/2023";
const employeeName = "Visvesvaraya Madh...";

const EmployeeDetailPageSection = () => {
  const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
  return (
    <Box
      component="header"
      sx={{
        width: "100%",
        minHeight: 64,
        display: "flex",
        alignItems: "stretch",
        bgcolor: "#f56717",
        overflow: "hidden",
      }}
    >
      <Box
        component="section"
        sx={{
          width: { xs: "100%", sm: 360, md: 430 },
          maxWidth: { xs: "100%", md: 430 },
          bgcolor: "#e9ecef",
          clipPath: {
            xs: "none",
            md: "polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%)",
          },
          borderRight: { xs: "none", md: "1px solid rgba(0,0,0,0.08)" },
          display: "flex",
          alignItems: "center",
          px: 3,
          py: 1,
          flexShrink: 0,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            alt={companyName}
            src="https://via.placeholder.com/50"
            sx={{ width: 50, height: 50 }}
          />
          <Typography
            variant="body2"
            sx={{
              color: "#004c8f",
              fontWeight: 700,
              lineHeight: 1.2,
              textTransform: "none",
            }}
          >
            {companyName}
          </Typography>
        </Stack>
      </Box>
      <Box
        component="section"
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          px: { xs: 1.5, sm: 2, md: 3 },
          py: 1,
          minWidth: 0,
        }}
      >
        <Stack
          direction="row"
          spacing={{ xs: 0.5, sm: 1, md: 2 }}
          alignItems="center"
          sx={{ minWidth: 0 }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ display: { xs: "none", md: "flex" } }}
          >
            <AccessTimeOutlinedIcon sx={{ color: "#fff", fontSize: 20 }} />
            <Typography
              variant="body2"
              sx={{ color: "#fff", whiteSpace: "nowrap" }}
            >
              {dateTime}
            </Typography>
          </Stack>
          <IconButton
            size="small"
            aria-label="favorites"
            sx={{ color: "#fff" }}
          >
            <StarBorderOutlinedIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" aria-label="language" sx={{ color: "#fff" }}>
            <LanguageOutlinedIcon fontSize="small" />
          </IconButton>
          <Stack
            direction="row"
            spacing={1.25}
            alignItems="center"
            sx={{
              px: 1,
              py: 0.5,
              borderRadius: 1,
              minWidth: 0,
            }}
          >
            <Typography
              variant="body2"
              sx={{
                color: "#fff",
                fontWeight: 600,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: { xs: 100, sm: 160, md: 180 },
              }}
            >
              {employeeName}
            </Typography>
            <IconButton
              size="small"
              aria-label="open profile menu"
              sx={{ color: "#fff" }}
            >
              <KeyboardArrowDownRoundedIcon />
            </IconButton>
          </Stack>
          <IconButton
            size="small"
            aria-label="notifications"
            sx={{ color: "#fff" }}
          >
            <NotificationsNoneOutlinedIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>
    </Box>
  );
};

export default EmployeeDetailPageSection;
