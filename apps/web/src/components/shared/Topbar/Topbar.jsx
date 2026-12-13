import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import AppsIcon from "@mui/icons-material/Apps";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import StarBorderOutlinedIcon from "@mui/icons-material/StarBorderOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import { Avatar, Box, Button, IconButton, Menu, Stack, Typography } from "@mui/material";
import { ChangePasswordModal } from "../ChangePasswordModal";
import { authService } from "../../../services/auth/authService";
import { userStore } from "../../../stores/userStore";
import { companyStore, defaultCompanyLogo } from "../../../stores/companyStore";
import { hasPermission } from "../../../utils/permissionUtils";
import { ROUTES } from "../../../utils/constants";
import companyIcon from "../../../assets/images/campaign_dashboard/company.svg";
import addBranchIcon from "../../../assets/images/campaign_dashboard/addBranch.svg";
import departmentIcon from "../../../assets/images/campaign_dashboard/department.svg";
import hierarchyIcon from "../../../assets/images/campaign_dashboard/hierarchy.svg";
import rolesIcon from "../../../assets/images/campaign_dashboard/roles.svg";

const headerMeta = {
    dateTime: "11.20.00, 20/11/2023",
    userName: "Visvesvaraya Madh...",
    userAvatar: "https://c.animaapp.com/mqy9zrvfPNgSuF/img/userpic---photo.svg",
};
const navbarHeight = 64;

const WatchFace = ({ date = new Date() }) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();

    const hourDeg = ((hours % 12) + minutes / 60) * 30;
    const minuteDeg = (minutes + seconds / 60) * 6;
    const secondDeg = seconds * 6;

    const timeString = date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
    });
    const dateString = date.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    return (
        <Stack alignItems="center" spacing={1.5} sx={{ p: 1, minWidth: 170 }}>
            <Box
                sx={{
                    width: 130,
                    height: 130,
                    borderRadius: "50%",
                    bgcolor: "#ffffff",
                    border: "4px solid #004c8f",
                    boxShadow: "inset 0 2px 8px rgba(0,0,0,0.1), 0 4px 14px rgba(0,0,0,0.12)",
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                {[
                    { label: "12", top: 6, left: "50%", transform: "translateX(-50%)" },
                    { label: "3", right: 8, top: "50%", transform: "translateY(-50%)" },
                    { label: "6", bottom: 6, left: "50%", transform: "translateX(-50%)" },
                    { label: "9", left: 8, top: "50%", transform: "translateY(-50%)" },
                ].map((item) => (
                    <Typography
                        key={item.label}
                        sx={{
                            position: "absolute",
                            fontSize: 10,
                            fontWeight: 700,
                            color: "#475569",
                            lineHeight: 1,
                            top: item.top,
                            bottom: item.bottom,
                            left: item.left,
                            right: item.right,
                            transform: item.transform,
                        }}
                    >
                        {item.label}
                    </Typography>
                ))}

                {Array.from({ length: 12 }).map((_, i) => (
                    <Box
                        key={i}
                        sx={{
                            position: "absolute",
                            width: 1.5,
                            height: i % 3 === 0 ? 6 : 4,
                            bgcolor: i % 3 === 0 ? "#004c8f" : "#cbd5e1",
                            top: 3,
                            left: "calc(50% - 0.75px)",
                            transformOrigin: "50% 61px",
                            transform: `rotate(${i * 30}deg)`,
                        }}
                    />
                ))}

                <Box
                    sx={{
                        position: "absolute",
                        width: 3.5,
                        height: 34,
                        bgcolor: "#1e293b",
                        borderRadius: 2,
                        bottom: "50%",
                        left: "calc(50% - 1.75px)",
                        transformOrigin: "bottom center",
                        transform: `rotate(${hourDeg}deg)`,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                    }}
                />

                <Box
                    sx={{
                        position: "absolute",
                        width: 2.5,
                        height: 46,
                        bgcolor: "#004c8f",
                        borderRadius: 2,
                        bottom: "50%",
                        left: "calc(50% - 1.25px)",
                        transformOrigin: "bottom center",
                        transform: `rotate(${minuteDeg}deg)`,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                    }}
                />

                <Box
                    sx={{
                        position: "absolute",
                        width: 1.5,
                        height: 50,
                        bgcolor: "#FF4A00",
                        borderRadius: 1,
                        bottom: "50%",
                        left: "calc(50% - 0.75px)",
                        transformOrigin: "bottom center",
                        transform: `rotate(${secondDeg}deg)`,
                        boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
                        zIndex: 1,
                    }}
                />

                <Box
                    sx={{
                        position: "absolute",
                        width: 8,
                        height: 8,
                        bgcolor: "#FF4A00",
                        borderRadius: "50%",
                        border: "1.5px solid #ffffff",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                        top: "calc(50% - 4px)",
                        left: "calc(50% - 4px)",
                        zIndex: 3,
                    }}
                />
            </Box>

            <Box sx={{ textAlign: "center" }}>
                <Typography
                    sx={{
                        fontWeight: 700,
                        fontSize: "15px",
                        color: "#1e293b",
                        fontFamily: "monospace, monospace",
                        letterSpacing: "0.05em",
                    }}
                >
                    {timeString}
                </Typography>
                <Typography
                    sx={{
                        fontSize: "12px",
                        fontWeight: 500,
                        color: "#64748b",
                        mt: 0.25,
                    }}
                >
                    {dateString}
                </Typography>
            </Box>
        </Stack>
    );
};

export const Topbar = () => {
    const { companyName, companyLogoSrc } = useSyncExternalStore(companyStore.subscribe, companyStore.getState);
    const navigate = useNavigate();
    const location = useLocation();
    const isLoginPage = location.pathname === "/login" || location.pathname === "/";
    const [currentTime, setCurrentTime] = useState("");
    const [currentDate, setCurrentDate] = useState(new Date());
    const [userMenuAnchor, setUserMenuAnchor] = useState(null);
    const [appsMenuAnchor, setAppsMenuAnchor] = useState(null);
    const [notificationsMenuAnchor, setNotificationsMenuAnchor] = useState(null);
    const [favoritesMenuAnchor, setFavoritesMenuAnchor] = useState(null);
    const [timeMenuAnchor, setTimeMenuAnchor] = useState(null);
    const [changePasswordOpen, setChangePasswordOpen] = useState(false);
    const loggedInUserName = userStore.getState().profile?.userName;

    const handleOpenTimeMenu = (event) => {
        setTimeMenuAnchor(event.currentTarget);
    };

    const handleCloseTimeMenu = () => {
        setTimeMenuAnchor(null);
    };

    const handleOpenFavoritesMenu = (event) => {
        setFavoritesMenuAnchor(event.currentTarget);
    };

    const handleCloseFavoritesMenu = () => {
        setFavoritesMenuAnchor(null);
    };

    const handleOpenNotificationsMenu = (event) => {
        setNotificationsMenuAnchor(event.currentTarget);
    };

    const handleCloseNotificationsMenu = () => {
        setNotificationsMenuAnchor(null);
    };

    const handleOpenUserMenu = (event) => {
        setUserMenuAnchor(event.currentTarget);
    };

    const handleCloseUserMenu = () => {
        setUserMenuAnchor(null);
    };

    const handleLogout = () => {
        handleCloseUserMenu();
        authService.logout();
        navigate("/login", { replace: true });
    };

    const handleAppsDropdownToggle = (event) => {
        setAppsMenuAnchor(event.currentTarget);
    };

    const handleAppsDropdownClose = () => {
        setAppsMenuAnchor(null);
    };

    const appsMenuItems = useMemo(
        () => {
            const allItems = [
                { id: "company-profile", icon: companyIcon, alt: "Company", lines: ["Company", "Profile"], path: ROUTES.companyView, perm: "companyprofile-view" },
                { id: "add-branches", icon: addBranchIcon, alt: "Add Branches", lines: ["Add", "Branches"], path: ROUTES.branchList, perm: "branch-view" },
                { id: "department", icon: departmentIcon, alt: "Department", lines: ["Department"], path: ROUTES.department, perm: "department-view" },
                { id: "hierarchy", icon: hierarchyIcon, alt: "Hierarchy", lines: ["Hierarchy"], path: ROUTES.organizationHierarchy, perm: "hierarchy-view" },
                { id: "roles-permission", icon: rolesIcon, alt: "Roles & Permission", lines: ["Roles &", "Permission"], path: ROUTES.rolesPermission, perm: "rolespermission-view" },
            ];
            return allItems.filter((item) => !item.perm || hasPermission(item.perm));
        },
        [appsMenuAnchor],
    );

    const handleAppsItemClick = (path) => {
        handleAppsDropdownClose();
        navigate(path);
    };

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            const timeOptions = { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
            const dateOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
            
            const timeString = now.toLocaleTimeString('en-US', timeOptions).replace(/:/g, '.');
            const dateString = now.toLocaleDateString('en-GB', dateOptions);
            
            setCurrentTime(`${timeString}, ${dateString}`);
            setCurrentDate(now);
        };
        updateTime();
        const intervalId = setInterval(updateTime, 1000);
        return () => clearInterval(intervalId);
    }, []);

    return (<Box component="header" sx={{
            width: "100%",
            position: "relative",
            zIndex: 1,
        }}>
      <Stack direction="row" alignItems="stretch" sx={{
            width: "100%",
            height: navbarHeight,
            background: (theme) => `linear-gradient(180deg, ${theme.palette.brand.main} 50%, ${theme.palette.common.white} 50%)`,
            position: "relative",
            "&::after": {
                content: "\"\"",
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: "3px",
                bgcolor: "brand.main",
                zIndex: 10,
                pointerEvents: "none",
            },
        }}>
        <Box sx={{
            position: "relative",
            width: { xs: "36%", md: "30%", lg: "22%" },
            minWidth: { xs: 250, sm: 300, md: 340 },
            height: "100%",
            bgcolor: "common.white",
            display: "flex",
            alignItems: "center",
            px: 2,
            py: 0.75,
            borderTopRightRadius: "30px 65%",
            flexShrink: 0,
            zIndex: 2,
        }}>
          <Stack direction="row" spacing={0} alignItems="center" sx={{ gap: 0.5, ml: 1.5 }}>
            <Box sx={{
            width: 50,
            height: 44,
            flexShrink: 0,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
        }}>
              <Box component="img" src={companyLogoSrc || defaultCompanyLogo} alt={companyName} onError={(event) => {
                // Signed URLs expire and the API may be unreachable; fall back to the bundled logo.
                if (!event.currentTarget.dataset.fallback) {
                    event.currentTarget.dataset.fallback = "true";
                    event.currentTarget.src = defaultCompanyLogo;
                }
            }} sx={{
            width: 88,
            height: 44,
            objectFit: "contain",
            objectPosition: "left center",
            display: "block",
        }}/>
            </Box>
            <Typography variant="body2" sx={{
            color: "brand.navy",
            fontWeight: 700,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
            fontSize: 15,
        }}>
              {companyName}
            </Typography>
          </Stack>
        </Box>
        <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={{ xs: 1.5, sm: 2.25 }} sx={{
            flex: 1,
            ml: "-2px",
            pl: 1.5,
            px: { xs: 1.5, sm: 2.5, md: 3 },
            minWidth: 0,
            bgcolor: "brand.main",
            borderBottomLeftRadius: "30px 75%",
        }}>
          {!isLoginPage && (
            <>
              <IconButton
                aria-label="Time and Date"
                onClick={handleOpenTimeMenu}
                sx={{ color: "common.white", p: 0, width: 32, height: 32 }}
              >
                <AccessTimeOutlinedIcon sx={{ fontSize: 25 }}/>
              </IconButton>
              <Menu
                anchorEl={timeMenuAnchor}
                open={Boolean(timeMenuAnchor)}
                onClose={handleCloseTimeMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    p: 1.5,
                    borderRadius: 2.5,
                    boxShadow: "0px 6px 24px rgba(0, 0, 0, 0.14)",
                  },
                }}
              >
                <WatchFace date={currentDate} />
              </Menu>
              <IconButton
                aria-label="Favorites"
                onClick={handleOpenFavoritesMenu}
                sx={{ color: "common.white", p: 0, width: 32, height: 32 }}
              >
                <StarBorderOutlinedIcon sx={{ fontSize: 27 }}/>
              </IconButton>
              <Menu
                anchorEl={favoritesMenuAnchor}
                open={Boolean(favoritesMenuAnchor)}
                onClose={handleCloseFavoritesMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    p: 2,
                    minWidth: 200,
                    borderRadius: 2,
                    boxShadow: "0px 6px 24px rgba(0, 0, 0, 0.14)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  },
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    color: "#94a3b8",
                    fontSize: "14px",
                    fontWeight: 500,
                    py: 1,
                    px: 1.5,
                    textAlign: "center",
                    whiteSpace: "nowrap",
                  }}
                >
                  No favourites
                </Typography>
              </Menu>
              <IconButton
                aria-label="Notifications"
                onClick={handleOpenNotificationsMenu}
                sx={{ color: "common.white", p: 0, width: 32, height: 32 }}
              >
                <NotificationsNoneOutlinedIcon sx={{ fontSize: 27 }}/>
              </IconButton>
              <Menu
                anchorEl={notificationsMenuAnchor}
                open={Boolean(notificationsMenuAnchor)}
                onClose={handleCloseNotificationsMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    p: 2,
                    minWidth: 200,
                    borderRadius: 2,
                    boxShadow: "0px 6px 24px rgba(0, 0, 0, 0.14)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  },
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    color: "#94a3b8",
                    fontSize: "14px",
                    fontWeight: 500,
                    py: 1,
                    px: 1.5,
                    textAlign: "center",
                    whiteSpace: "nowrap",
                  }}
                >
                  No notifications
                </Typography>
              </Menu>
              <Box sx={{ position: "relative" }}>
                <IconButton
                  aria-label="Applications"
                  onClick={handleAppsDropdownToggle}
                  sx={{ color: "common.white", p: 0, width: 32, height: 32 }}
                >
                  <AppsIcon sx={{ fontSize: 25 }}/>
                </IconButton>
                <Menu
                  anchorEl={appsMenuAnchor}
                  open={Boolean(appsMenuAnchor)}
                  onClose={handleAppsDropdownClose}
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                  <Box sx={{ p: 1.25, width: 346 }}>
                    <Box sx={{ display: "grid", gridTemplateColumns: "98px 99px 99px", columnGap: 2, rowGap: 2 }}>
                      {appsMenuItems.map((item) => (
                        <Box
                          key={item.id}
                          onClick={() => handleAppsItemClick(item.path)}
                          sx={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            cursor: "pointer",
                          }}
                        >
                          <Box component="img" src={item.icon} alt={item.alt} sx={{ width: 53, height: 53 }} />
                          {item.lines.map((line) => (
                            <Typography key={line} variant="body2" sx={{ fontSize: 14, textAlign: "center" }}>
                              {line}
                            </Typography>
                          ))}
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </Menu>
              </Box>

              <Box sx={{ position: "relative", flexShrink: 0, width: 32, height: 32 }}>
                <IconButton
                  aria-label="User profile"
                  onClick={handleOpenUserMenu}
                  sx={{ p: 0, width: 32, height: 32 }}
                >
                  <Avatar
                    src={headerMeta.userAvatar}
                    alt={loggedInUserName || headerMeta.userName}
                    sx={{ width: 32, height: 32, cursor: "pointer" }}
                  />
                </IconButton>
                <Box
                  sx={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: "success.light",
                    border: "2px solid",
                    borderColor: "brand.main",
                    pointerEvents: "none",
                  }}
                />
              </Box>

              <Menu
                anchorEl={userMenuAnchor}
                open={Boolean(userMenuAnchor)}
                onClose={handleCloseUserMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    p: 2.5,
                    minWidth: 340,
                    borderRadius: 2.5,
                    boxShadow: "0px 6px 24px rgba(0, 0, 0, 0.14)",
                  },
                }}
              >
                <Stack alignItems="center" spacing={1.5}>
                  <Avatar
                    src={headerMeta.userAvatar}
                    alt={loggedInUserName || headerMeta.userName}
                    sx={{
                      width: 96,
                      height: 96,
                      border: "3px solid #ffffff",
                      boxShadow: "0px 4px 16px rgba(0, 0, 0, 0.12)",
                    }}
                  />
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontSize: "16px",
                      color: "#1E293B",
                      textAlign: "center",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Hi, {loggedInUserName || headerMeta.userName} !
                  </Typography>

                  <Stack direction="row" spacing={1.25} sx={{ width: "100%", pt: 1 }}>
                    <Button
                      variant="outlined"
                      size="medium"
                      startIcon={<LockOutlinedIcon sx={{ fontSize: 16 }} />}
                      onClick={() => {
                        handleCloseUserMenu();
                        setChangePasswordOpen(true);
                      }}
                      sx={{
                        flex: 1.25,
                        borderColor: "brand.navy",
                        color: "brand.navy",
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "12.5px",
                        height: 38,
                        borderRadius: "6px",
                        whiteSpace: "nowrap",
                        px: 1.25,
                        "& .MuiButton-startIcon": {
                          mr: 0.75,
                          ml: 0,
                        },
                        "&:hover": {
                          borderColor: "brand.navy",
                          bgcolor: "rgba(0, 76, 143, 0.06)",
                        },
                      }}
                    >
                      Change password
                    </Button>
                    <Button
                      variant="contained"
                      size="medium"
                      startIcon={<ExitToAppOutlinedIcon sx={{ fontSize: 16 }} />}
                      onClick={handleLogout}
                      sx={{
                        flex: 0.85,
                        bgcolor: "#FF4A00",
                        color: "common.white",
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "12.5px",
                        height: 38,
                        borderRadius: "6px",
                        boxShadow: "none",
                        whiteSpace: "nowrap",
                        px: 1.25,
                        "& .MuiButton-startIcon": {
                          mr: 0.75,
                          ml: 0,
                        },
                        "&:hover": {
                          bgcolor: "#e04100",
                          boxShadow: "none",
                        },
                      }}
                    >
                      Log out
                    </Button>
                  </Stack>
                </Stack>
              </Menu>
            </>
          )}
        </Stack>
      </Stack>
      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        userName={loggedInUserName}
        logoSrc={companyLogoSrc}
      />
    </Box>);
};
