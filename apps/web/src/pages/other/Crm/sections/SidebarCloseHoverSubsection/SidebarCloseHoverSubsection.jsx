import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import HandshakeOutlinedIcon from "@mui/icons-material/HandshakeOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import PersonSearchOutlinedIcon from "@mui/icons-material/PersonSearchOutlined";
import StarOutlineIcon from "@mui/icons-material/StarOutline";
import {
  Avatar,
  Box,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import React from "react";

const mainItems = [
  { id: "home", label: "Home", icon: HomeOutlinedIcon },
  { id: "customer", label: "Customer", icon: PersonSearchOutlinedIcon },
  { id: "deal", label: "Deal", icon: HandshakeOutlinedIcon },
  { id: "report", label: "Report", icon: DescriptionOutlinedIcon },
  { id: "wallet", label: "Wallet", icon: AccountBalanceWalletOutlinedIcon },
  { id: "tasks", label: "Tasks", icon: AssignmentTurnedInOutlinedIcon },
];

export const SidebarCloseHoverSubsection = () => {
  const [selectedItem, setSelectedItem] = React.useState("report");

  return (
    <Box
      component="aside"
      sx={{
        width: 92,
        minWidth: 92,
        alignSelf: "stretch",
        bgcolor: "common.white",
        borderRight: 1,
        borderColor: "rgba(0,0,0,0.1)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        py: 3,
      }}
    >
      <Stack alignItems="center" spacing={3}>
        <Stack alignItems="center" spacing={3} width="100%">
          <Stack alignItems="center" spacing={0.5}>
            <Avatar
              variant="rounded"
              src="/img/1-06-2.png"
              alt="Operation"
              sx={{ width: 44, height: 44, bgcolor: "transparent" }}
              imgProps={{ style: { objectFit: "cover" } }}
            />
            <Typography
              variant="body2"
              sx={{
                color: "#F97316",
                fontSize: 14,
                lineHeight: "20px",
                letterSpacing: "-0.28px",
                whiteSpace: "nowrap",
              }}
            >
              Operation
            </Typography>
          </Stack>
          <Divider flexItem sx={{ borderColor: "#f6f6f6" }} />
          <Typography
            component="p"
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
        <Stack alignItems="center" spacing={1} width="100%">
          {mainItems.map((item) => {
            const Icon = item.icon;
            const isSelected = selectedItem === item.id;

            return (
              <IconButton
                key={item.id}
                aria-label={item.label}
                onClick={() => setSelectedItem(item.id)}
                sx={{
                  width: 44,
                  height: 40,
                  borderRadius: 2,
                  color: isSelected ? "#F97316" : "#202124",
                  bgcolor: isSelected ? "rgba(249,115,22,0.08)" : "transparent",
                  "&:hover": {
                    bgcolor: isSelected
                      ? "rgba(249,115,22,0.12)"
                      : "rgba(0,0,0,0.04)",
                  },
                }}
              >
                <Icon sx={{ fontSize: 20 }} />
              </IconButton>
            );
          })}
        </Stack>
      </Stack>
      <Stack alignItems="center" spacing={3}>
        <Divider flexItem sx={{ borderColor: "#f6f6f6" }} />
        <IconButton
          aria-label="Favorites"
          sx={{
            width: 44,
            height: 40,
            borderRadius: 2,
            color: "#202124",
          }}
        >
          <StarOutlineIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </Stack>
    </Box>
  );
};
