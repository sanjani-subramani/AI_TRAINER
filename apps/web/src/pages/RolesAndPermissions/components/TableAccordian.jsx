import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Stack,
  Checkbox,
  IconButton,
  Tooltip,
} from "@mui/material";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import FolderCopyOutlinedIcon from "@mui/icons-material/FolderCopyOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import { generatePermName } from "../../../services/permissionService";

const COLUMNS = [
  { id: "name", label: "Screen Name", minWidth: 280 },
  { id: "view", label: "View", minWidth: 100, align: "center" },
  { id: "add", label: "Add", minWidth: 100, align: "center" },
  { id: "edit", label: "Edit", minWidth: 100, align: "center" },
  { id: "delete", label: "Delete", minWidth: 100, align: "center" },
];

export const TableAccordian = ({
  category,
  groups = [],
  payload = [],
  setPayload,
  isEdit = false,
}) => {
  // All accordion groups are collapsed by default
  const [openGroups, setOpenGroups] = useState({});

  const normalize = (str) => {
    const s = String(str || "").toLowerCase().replace(/\s+/g, "");
    if (s === "addbranch" || s === "branch") return "branch";
    if (s === "companyprofile") return "companyprofile";
    return s;
  };

  const toggleGroup = (groupName) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  const isChecked = (pageName, action) => {
    return payload.some(
      (p) =>
        p.category === category &&
        normalize(p.page) === normalize(pageName) &&
        p.action.toLowerCase() === action.toLowerCase()
    );
  };

  const handleCheckboxChange = (pageName, action, checked) => {
    if (!isEdit) return;

    if (checked) {
      const newItem = {
        category,
        page: pageName,
        action,
        permName: generatePermName(pageName, action),
      };
      setPayload((prev) => {
        const alreadyExists = prev.some(
          (p) =>
            p.category === category &&
            normalize(p.page) === normalize(pageName) &&
            p.action.toLowerCase() === action.toLowerCase()
        );
        return alreadyExists ? prev : [...prev, newItem];
      });
    } else {
      if (action.toLowerCase() === "view") {
        // Revoking view revokes ALL permissions for this page
        setPayload((prev) =>
          prev.filter(
            (p) =>
              !(
                p.category === category &&
                normalize(p.page) === normalize(pageName)
              )
          )
        );
      } else {
        // Revoke specific action
        setPayload((prev) =>
          prev.filter(
            (p) =>
              !(
                p.category === category &&
                normalize(p.page) === normalize(pageName) &&
                p.action.toLowerCase() === action.toLowerCase()
              )
          )
        );
      }
    }
  };

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        border: "1px solid #E0E0E0",
        borderRadius: 2,
        overflowX: "auto",
      }}
    >
      <Table sx={{ minWidth: 650 }} size="medium">
        <TableHead sx={{ bgcolor: "#FAFBFC" }}>
          <TableRow>
            {COLUMNS.map((col) => (
              <TableCell
                key={col.id}
                align={col.align || "left"}
                sx={{
                  fontWeight: 600,
                  color: "#072E77",
                  fontSize: 13,
                  py: 1.5,
                  minWidth: col.minWidth,
                  borderBottom: "1px solid #E0E0E0",
                }}
              >
                {col.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          {groups.map((group) => {
            const isOpen = Boolean(openGroups[group.name]);
            return (
              <React.Fragment key={group.name}>
                {/* Accordion Group Header */}
                <TableRow
                  sx={{
                    bgcolor: "rgba(7, 46, 119, 0.04)",
                    cursor: "pointer",
                    "&:hover": { bgcolor: "rgba(7, 46, 119, 0.08)" },
                  }}
                  onClick={() => toggleGroup(group.name)}
                >
                  <TableCell colSpan={COLUMNS.length} sx={{ py: 1.2, px: 2 }}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                    >
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <FolderCopyOutlinedIcon
                          sx={{ fontSize: 18, color: "#072E77" }}
                        />
                        <Typography
                          variant="subtitle2"
                          sx={{ fontWeight: 600, color: "#072E77" }}
                        >
                          {group.name}
                        </Typography>
                      </Stack>
                      <IconButton size="small">
                        {isOpen ? (
                          <KeyboardArrowUpIcon fontSize="small" />
                        ) : (
                          <KeyboardArrowDownIcon fontSize="small" />
                        )}
                      </IconButton>
                    </Stack>
                  </TableCell>
                </TableRow>

                {/* Page Rows */}
                {isOpen &&
                  group.pages.map((page) => {
                    const hasView = isChecked(page.name, "view");

                    return (
                      <TableRow
                        key={page.name}
                        hover
                        sx={{
                          "&:last-child td, &:last-child th": { border: 0 },
                        }}
                      >
                        {/* Screen Name */}
                        <TableCell sx={{ py: 1.2, px: 3 }}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <InsertDriveFileOutlinedIcon
                              sx={{ fontSize: 16, color: "#757575" }}
                            />
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: 500, color: "#2F2F2F" }}
                            >
                              {page.name}
                            </Typography>
                          </Stack>
                        </TableCell>

                        {/* View Checkbox */}
                        <TableCell align="center" sx={{ py: 1 }}>
                          <Checkbox
                            size="small"
                            checked={hasView}
                            disabled={!page.view || !isEdit}
                            onChange={(e) =>
                              handleCheckboxChange(page.name, "view", e.target.checked)
                            }
                            data-testid={`perm-${page.name}-view`}
                            sx={{
                              color: "#757575",
                              "&.Mui-checked": { color: "#FF4A00" },
                              "&.Mui-disabled": { color: "#D9D9D9" },
                            }}
                          />
                        </TableCell>

                        {/* Add Checkbox */}
                        <TableCell align="center" sx={{ py: 1 }}>
                          <Tooltip
                            title={
                              !hasView && page.add
                                ? "Requires View permission"
                                : ""
                            }
                          >
                            <span>
                              <Checkbox
                                size="small"
                                checked={isChecked(page.name, "add")}
                                disabled={!page.add || !isEdit || !hasView}
                                onChange={(e) =>
                                  handleCheckboxChange(page.name, "add", e.target.checked)
                                }
                                data-testid={`perm-${page.name}-add`}
                                sx={{
                                  color: "#757575",
                                  "&.Mui-checked": { color: "#FF4A00" },
                                  "&.Mui-disabled": { color: "#D9D9D9" },
                                }}
                              />
                            </span>
                          </Tooltip>
                        </TableCell>

                        {/* Edit Checkbox */}
                        <TableCell align="center" sx={{ py: 1 }}>
                          <Tooltip
                            title={
                              !hasView && page.edit
                                ? "Requires View permission"
                                : ""
                            }
                          >
                            <span>
                              <Checkbox
                                size="small"
                                checked={isChecked(page.name, "edit")}
                                disabled={!page.edit || !isEdit || !hasView}
                                onChange={(e) =>
                                  handleCheckboxChange(page.name, "edit", e.target.checked)
                                }
                                data-testid={`perm-${page.name}-edit`}
                                sx={{
                                  color: "#757575",
                                  "&.Mui-checked": { color: "#FF4A00" },
                                  "&.Mui-disabled": { color: "#D9D9D9" },
                                }}
                              />
                            </span>
                          </Tooltip>
                        </TableCell>

                        {/* Delete Checkbox */}
                        <TableCell align="center" sx={{ py: 1 }}>
                          <Tooltip
                            title={
                              !hasView && page.delete
                                ? "Requires View permission"
                                : ""
                            }
                          >
                            <span>
                              <Checkbox
                                size="small"
                                checked={isChecked(page.name, "delete")}
                                disabled={!page.delete || !isEdit || !hasView}
                                onChange={(e) =>
                                  handleCheckboxChange(page.name, "delete", e.target.checked)
                                }
                                data-testid={`perm-${page.name}-delete`}
                                sx={{
                                  color: "#757575",
                                  "&.Mui-checked": { color: "#FF4A00" },
                                  "&.Mui-disabled": { color: "#D9D9D9" },
                                }}
                              />
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
};
