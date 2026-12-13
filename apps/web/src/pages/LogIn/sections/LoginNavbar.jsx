import { Box } from "@mui/material";
import { useSyncExternalStore } from "react";
import { companyStore, defaultCompanyLogo } from "../../../stores/companyStore";

const navBorderColor = "#ff3830";
const navSurfaceColor = "#ffffff";

// Mirrors the skewed login navbar of the existing KCPL admin application.
export const LoginNavbar = () => {
    const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);

    return (<Box component="header" sx={{
            position: "fixed",
            top: 0,
            left: 0,
            height: 73,
            width: "100%",
            display: "flex",
            alignItems: "flex-end",
            overflow: "hidden",
            zIndex: 23,
            background: "linear-gradient(#ff4a00 91.3%, #ffffff 95.65%)",
        }}>
      <Box sx={{
            position: "relative",
            left: "30px",
            width: 655,
            height: 74,
            ml: "-56.5px",
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: navSurfaceColor,
            border: `5px solid ${navBorderColor}`,
            borderTop: 0,
            borderRight: `7px solid ${navBorderColor}`,
            borderBottomRightRadius: "12px",
            borderTopRightRadius: "7px",
            transform: "skew(-30deg)",
        }}>
        <Box sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 500,
            transform: "skew(30deg)",
        }}>
          <Box component="img" src={companyLogoSrc || defaultCompanyLogo} alt={companyName} onError={(event) => {
            if (!event.currentTarget.dataset.fallback) {
                event.currentTarget.dataset.fallback = "true";
                event.currentTarget.src = defaultCompanyLogo;
            }
        }} sx={{ width: 55, height: 48, mt: "7px", objectFit: "contain" }}/>
          <Box component="span" sx={{
            pl: "8px",
            fontSize: "23px",
            fontWeight: 600,
            lineHeight: "28px",
            letterSpacing: "1px",
            fontFamily: "sans-serif",
            color: "#263238",
            whiteSpace: "nowrap",
        }}>
            {companyName}
          </Box>
        </Box>
      </Box>
      <Box sx={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            pl: "20px",
        }}>
        <Box sx={{
            width: "105%",
            height: 50,
            mr: "-15px",
            bgcolor: navSurfaceColor,
            transform: "skew(-30deg)",
            borderTopLeftRadius: "28px",
            boxShadow: "0px -4px 12px rgb(205 73 25)",
            "&::before": {
                content: "\"\"",
                display: "block",
                height: 14,
                ml: "3px",
                bgcolor: navSurfaceColor,
                transform: "skew(-1deg)",
                borderTopLeftRadius: "11px",
            },
        }}/>
      </Box>
    </Box>);
};
