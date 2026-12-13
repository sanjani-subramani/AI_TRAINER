import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import { Box, Divider, Stack, Tooltip, Typography } from "@mui/material";
import { ROUTES } from "../../../utils/constants";
import { hasPermission } from "../../../utils/permissionUtils";
import operationIcon from "../../../assets/images/campaign_dashboard/Operation.svg";
import operationOpenIcon from "../../../assets/images/campaign_dashboard/OperationOpen.svg";
import hrIcon from "../../../assets/images/campaign_dashboard/HR.svg";
import hrOpenIcon from "../../../assets/images/campaign_dashboard/HROpen.svg";
import employeeIcon from "../../../assets/images/campaign_dashboard/employee.svg";
import dashBoardIcon from "../../../assets/images/campaign_dashboard/DashBoard.svg";

const sidebarIconSx = {
    width: 20,
    height: 20,
    objectFit: "contain",
    display: "block",
};

const OPERATION_BLUE = "#072E77";
const HR_ORANGE = "#F97316";

const MAIN_MENU = {
    operation: "Operation",
    hr: "HR",
};

const operationMenuItems = [
    {
        label: "Dashboard",
        icon: dashBoardIcon,
        ariaLabel: "Dashboard",
        path: ROUTES.dashboard,
    },
];

const hrMenuItems = [
    {
        label: "Employee",
        icon: employeeIcon,
        ariaLabel: "Employee",
        path: ROUTES.employeeList,
        perm: "employee-view",
    },
];

const mainMenus = [
    {
        id: MAIN_MENU.operation,
        label: "Operation",
        icon: operationIcon,
        selectedIcon: operationOpenIcon,
        labelColor: OPERATION_BLUE,
        selectedLabelColor: OPERATION_BLUE,
    },
    {
        id: MAIN_MENU.hr,
        label: "HR",
        icon: hrIcon,
        selectedIcon: hrOpenIcon,
        labelColor: "#2f2f2f",
        selectedLabelColor: HR_ORANGE,
    },
];

export const Sidebar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isExpanded, setIsExpanded] = useState(false);

    const isHrRoute =
        location.pathname.startsWith("/employee") ||
        location.pathname.startsWith("/employment") ||
        location.pathname.startsWith("/company") ||
        location.pathname.startsWith("/branch") ||
        location.pathname.startsWith("/department") ||
        location.pathname.startsWith("/organization");

    const activeRouteMainMenu = isHrRoute ? MAIN_MENU.hr : MAIN_MENU.operation;

    const [selectedMainMenu, setSelectedMainMenu] = useState(activeRouteMainMenu);
    const [openMenuGroups, setOpenMenuGroups] = useState({ Employee: true });

    useEffect(() => {
        setSelectedMainMenu(activeRouteMainMenu);
    }, [activeRouteMainMenu, location.pathname]);

    const handleMouseLeave = () => {
        setIsExpanded(false);
        setSelectedMainMenu(activeRouteMainMenu);
    };

    const handleToggleMenuGroup = (label) => {
        setOpenMenuGroups((current) => ({
            ...current,
            [label]: !current[label],
        }));
    };

    const permittedItems = (items) => items.filter((item) => !item.perm || hasPermission(item.perm));
    const menuItemsById = {
        [MAIN_MENU.operation]: permittedItems(operationMenuItems),
        [MAIN_MENU.hr]: permittedItems(hrMenuItems),
    };

    const visibleMainMenus = (isExpanded
        ? mainMenus
        : mainMenus.filter((menu) => menu.id === (isExpanded ? selectedMainMenu : activeRouteMainMenu)))
        .filter((menu) => menuItemsById[menu.id].length > 0);

    const menuItems = menuItemsById[selectedMainMenu === MAIN_MENU.hr ? MAIN_MENU.hr : MAIN_MENU.operation];

    return (
        <Box
            component="aside"
            sx={{
                width: 92,
                minWidth: 92,
                flexShrink: 0,
                minHeight: "100%",
                position: "relative",
            }}
        >
          <Box
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={handleMouseLeave}
            sx={{
                position: "absolute",
                top: 0,
                left: 0,
                height: "100%",
                width: isExpanded ? 240 : 92,
                zIndex: isExpanded ? 999 : 1,
                bgcolor: "#fff",
                borderRight: "1px solid rgba(0, 0, 0, 0.10)",
                py: 3,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                transition: "width 0.3s ease",
                overflow: "hidden",
                whiteSpace: "nowrap",
            }}
          >
          <Stack spacing={1} alignItems={isExpanded ? "stretch" : "center"} width="100%" px={isExpanded ? 2 : 0}>
            <Stack spacing={3} alignItems={isExpanded ? "stretch" : "center"} width="100%">
              <Stack
                direction={isExpanded ? "row" : "column"}
                spacing={isExpanded ? 0.5 : 0}
                alignItems="center"
                justifyContent="center"
                width="100%"
              >
                {visibleMainMenus.map((menu) => {
                  const isSelected = menu.id === selectedMainMenu;
                  const labelColor = isSelected
                    ? (menu.selectedLabelColor || "#2f2f2f")
                    : (menu.labelColor || "#2f2f2f");

                  return (
                    <Stack
                      key={menu.id}
                      component="button"
                      type="button"
                      direction="column"
                      spacing={0.5}
                      alignItems="center"
                      justifyContent="center"
                      onClick={() => setSelectedMainMenu(menu.id)}
                      sx={{
                        width: isExpanded ? "50%" : 68,
                        px: isExpanded ? 0.5 : 0,
                        py: 1,
                        border: 0,
                        borderRadius: 1,
                        bgcolor: "transparent",
                        cursor: "pointer",
                        alignSelf: "center",
                      }}
                    >
                      <Box
                        component="img"
                        src={isSelected ? menu.selectedIcon : menu.icon}
                        alt={menu.label}
                        sx={{ display: "block", width: "auto", height: "auto", maxWidth: 44, maxHeight: 44 }}
                      />
                      <Typography variant="body2" sx={{
                          color: labelColor,
                          fontFamily: "'Open Sans', Helvetica, Arial, sans-serif",
                          fontSize: 14,
                          lineHeight: "20px",
                          letterSpacing: "-0.28px",
                          fontWeight: isSelected ? 600 : 500,
                      }}>
                        {menu.label}
                      </Typography>
                    </Stack>
                  );
                })}
              </Stack>
              <Divider flexItem sx={{
                mx: isExpanded ? 0 : 1.5,
                borderColor: "#f6f6f6",
                borderBottomWidth: 2,
                borderRadius: 1,
              }}/>
              <Typography component="p" sx={{
                color: "#757575",
                fontFamily: "'Inter', Helvetica, Arial, sans-serif",
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "12px",
                letterSpacing: "0.4px",
                textAlign: isExpanded ? "left" : "center",
                pl: isExpanded ? 1 : 0,
              }}>
                MENU
              </Typography>
            </Stack>

            {menuItems.map((item) => {
              const hasChildren = Boolean(item.children?.length);
              const isGroupOpen = Boolean(openMenuGroups[item.label]);
              const isItemActive = item.path
                ? item.path === ROUTES.dashboard
                  ? location.pathname === ROUTES.dashboard
                  : location.pathname.startsWith(item.path)
                : false;

              const IconComponent = typeof item.icon === "function" || (typeof item.icon === "object" && item.icon?.$$typeof) ? item.icon : null;

              return (
                <Box key={item.label} sx={{ width: "100%" }}>
                  <Tooltip title={!isExpanded ? item.label : ""} placement="right">
                    <Box
                      onClick={
                        hasChildren
                          ? () => handleToggleMenuGroup(item.label)
                          : item.path
                            ? () => navigate(item.path)
                            : undefined
                      }
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: isExpanded ? "flex-start" : "center",
                        width: isExpanded ? "100%" : 48,
                        height: 44,
                        borderRadius: 2,
                        cursor: "pointer",
                        px: isExpanded ? 2 : 0,
                        alignSelf: "center",
                        mx: isExpanded ? 0 : "auto",
                        bgcolor: isItemActive ? "rgba(7, 46, 119, 0.08)" : "transparent",
                        "&:hover": {
                          bgcolor: isItemActive ? "rgba(7, 46, 119, 0.12)" : "rgba(0,0,0,0.04)",
                        },
                      }}
                    >
                      {typeof item.icon === "string" ? (
                        <Box
                          component="img"
                          src={item.icon}
                          alt=""
                          sx={{
                            ...sidebarIconSx,
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 20,
                            height: 20,
                            flexShrink: 0,
                          }}
                        >
                          {item.icon}
                        </Box>
                      )}
                      {isExpanded && (
                        <>
                          <Typography
                            variant="body2"
                            sx={{
                              ml: 2,
                              color: "#2f2f2f",
                              fontWeight: 500,
                              flex: 1,
                            }}
                          >
                            {item.label}
                          </Typography>
                          {hasChildren ? (
                            isGroupOpen ? (
                              <KeyboardArrowDownIcon sx={{ fontSize: 18, color: "#2f2f2f" }} />
                            ) : (
                              <KeyboardArrowRightIcon sx={{ fontSize: 18, color: "#2f2f2f" }} />
                            )
                          ) : null}
                        </>
                      )}
                    </Box>
                  </Tooltip>
                  {hasChildren && isGroupOpen && isExpanded
                    ? item.children.map((child) => (
                        <Box
                          key={child.label}
                          onClick={() => navigate(child.path)}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            width: "100%",
                            height: 36,
                            borderRadius: 2,
                            cursor: "pointer",
                            pl: 6,
                            pr: 2,
                            "&:hover": { bgcolor: "rgba(0,0,0,0.04)" },
                          }}
                        >
                          <Typography variant="body2" sx={{ color: "#2f2f2f", fontWeight: 500 }}>
                            {child.label}
                          </Typography>
                        </Box>
                      ))
                    : null}
                </Box>
              );
            })}
          </Stack>
          </Box>
        </Box>
    );
};
