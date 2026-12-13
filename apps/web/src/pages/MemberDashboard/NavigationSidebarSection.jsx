import AppsOutlinedIcon from "@mui/icons-material/AppsOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import ChatBubbleOutlineOutlinedIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import {
  Box,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";

const NavigationSidebarSection = () => {
  const menuItems = useMemo(
    () => [
      {
        id: "apps",
        label: "Apps",
        icon: <AppsOutlinedIcon fontSize="small" />,
      },
      {
        id: "campaign",
        label: "Campaign",
        icon: <CampaignOutlinedIcon fontSize="small" />,
      },
      {
        id: "messages",
        label: "Messages",
        icon: <ChatBubbleOutlineOutlinedIcon fontSize="small" />,
      },
      {
        id: "support",
        label: "Support",
        icon: <SupportAgentOutlinedIcon fontSize="small" />,
      },
    ],
    [],
  );

  const [selectedItem, setSelectedItem] = useState(menuItems[0].id);

  return (
    <Box
      component="aside"
      sx={{
        width: 92,
        minHeight: "100%",
        bgcolor: "common.white",
        borderRight: 1,
        borderColor: "rgba(0,0,0,0.1)",
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        py: 3,
      }}
    >
      <Stack spacing={3} alignItems="center" sx={{ width: "100%" }}>
        <Stack spacing={1} alignItems="center" sx={{ width: "100%" }}>
          <Stack spacing={3} alignItems="center" sx={{ width: "100%" }}>
            <Stack
              component="button"
              type="button"
              spacing={0.5}
              alignItems="center"
              sx={{
                width: 68,
                px: 0,
                py: 1,
                border: 0,
                bgcolor: "transparent",
                borderRadius: 1,
                cursor: "pointer",
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 44,
                  borderRadius: 2,
                  bgcolor: "#FF5A00",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <SettingsOutlinedIcon sx={{ color: "#FFFFFF", fontSize: 24 }} />
              </Box>
              <Typography
                variant="body2"
                sx={{
                  color: "#FF5A00",
                  fontSize: 14,
                  lineHeight: "20px",
                  letterSpacing: "-0.28px",
                }}
              >
                Operation
              </Typography>
            </Stack>
            <Divider
              flexItem
              sx={{
                width: "100%",
                borderColor: "#F6F6F6",
              }}
            />
            <Typography
              sx={{
                color: "#757575",
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "12px",
                letterSpacing: "0.4px",
              }}
            >
              MENU
            </Typography>
          </Stack>
          <List disablePadding sx={{ width: "100%" }}>
            {menuItems.map((item) => (
              <Tooltip key={item.id} title={item.label} placement="right">
                <ListItemButton
                  onClick={() => setSelectedItem(item.id)}
                  selected={selectedItem === item.id}
                  sx={{
                    minHeight: 40,
                    px: 0,
                    py: 0.5,
                    justifyContent: "center",
                    "&.Mui-selected": {
                      bgcolor: "transparent",
                    },
                    "&.Mui-selected:hover": {
                      bgcolor: "transparent",
                    },
                    "&:hover": {
                      bgcolor: "transparent",
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 0,
                      color:
                        selectedItem === item.id ? "text.primary" : "#111111",
                      justifyContent: "center",
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                </ListItemButton>
              </Tooltip>
            ))}
          </List>
        </Stack>
        <Stack
          justifyContent="center"
          alignItems="center"
          sx={{ width: "100%" }}
        >
          <Divider
            flexItem
            sx={{
              width: "100%",
              borderColor: "#F6F6F6",
            }}
          />
        </Stack>
      </Stack>
      <Box sx={{ flexGrow: 1 }} />
      <Stack alignItems="center" sx={{ width: "100%", pt: 1 }}>
        <IconButton
          aria-label="Favorites"
          sx={{
            width: 44,
            height: 40,
            borderRadius: 2,
            color: "#111111",
          }}
        >
          <StarBorderOutlinedIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Box>
  );
};

export default NavigationSidebarSection;
