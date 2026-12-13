import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Collapse,
  Divider,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import { employeeService } from "../../../services/employee/employeeService";
import { companyService } from "../../../services/company/companyService";

const HIERARCHY_LEVEL = {
  All: 0,
  Nation: 1,
  State: 2,
  Zone: 3,
  SubZone: 4,
  Branch: 5,
  Route: 6,
  Employees: 7,
};

const LEVEL_CHILD_FIELD = {
  All: "nation",
  Nation: "state",
  State: "zone",
  Zone: "subzone",
  SubZone: "branch_code",
  Branch: "route",
};

const NEXT_LEVEL = {
  All: "Nation",
  Nation: "State",
  State: "Zone",
  Zone: "SubZone",
  SubZone: "Branch",
  Branch: "Route",
  Route: "Employees",
};

const LEVEL_LABEL = {
  All: "All",
  Nation: "Nation",
  State: "State",
  Zone: "Zone",
  SubZone: "Cluster",
  Branch: "Branch",
  Route: "Route",
  Employees: "Employees",
};

const getColumnsForLevel = (level) => {
  const depth = HIERARCHY_LEVEL[level] ?? 0;
  const child = NEXT_LEVEL[level] || "Nation";

  if (depth < 4) {
    return [
      {
        field: LEVEL_CHILD_FIELD[level] || "nation",
        headerName: child === "SubZone" ? "Cluster" : child,
      },
      { field: "supervision", headerName: "Supervision" },
      { field: "sub_department", headerName: "Department" },
    ];
  }

  if (depth === 4) {
    return [
      { field: "branch_code", headerName: "Branch name" },
      { field: "supervision", headerName: "Supervision" },
      { field: "sub_department", headerName: "Department" },
      { field: "subzone", headerName: "Cluster" },
      { field: "zone", headerName: "Zone" },
      { field: "state", headerName: "State" },
      { field: "nation", headerName: "Nation" },
    ];
  }

  if (depth === 5) {
    return [
      { field: "name", headerName: "Name and ID" },
      { field: "designation", headerName: "Designation" },
      { field: "sub_department", headerName: "Department" },
      { field: "route", headerName: "Route" },
      { field: "supervisor", headerName: "Supervisor" },
      { field: "supervisor_subdpt", headerName: "Supervisor Dept" },
      { field: "subzone", headerName: "Cluster" },
      { field: "zone", headerName: "Zone" },
      { field: "state", headerName: "State" },
    ];
  }

  return [
    { field: "name", headerName: "Name and ID" },
    { field: "designation", headerName: "Designation" },
    { field: "sub_department", headerName: "Department" },
    { field: "route", headerName: "Route" },
    { field: "subzone", headerName: "Cluster" },
    { field: "zone", headerName: "Zone" },
    { field: "state", headerName: "State" },
  ];
};

const uniqueChildNodes = (rows, field) => {
  const seen = new Set();
  const nodes = [];

  rows.forEach((row) => {
    const value = row?.[field];
    if (!value || seen.has(value)) {
      return;
    }
    seen.add(value);
    nodes.push({
      name: String(value),
      key: String(value),
      children: [],
      childrenLoaded: false,
    });
  });

  return nodes;
};

const downloadCsv = (columns, rows, fileName) => {
  const headers = columns.map((col) => col.headerName);
  const lines = rows.map((row) =>
    columns
      .map((col) => `"${String(row[col.field] ?? "").replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [headers.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

const tableBorder = "1px solid rgba(34, 43, 69, 0.1)";

const OrgTreeNode = ({
  node,
  level,
  pathPrefix,
  expandedMap,
  onToggleExpand,
  onSelect,
  selectedKey,
}) => {
  const nodeId = `${pathPrefix}/${node.name}`;
  const isExpanded = Boolean(expandedMap[nodeId]);
  const childLevel = NEXT_LEVEL[level];
  const canExpand = Boolean(childLevel && childLevel !== "Employees");

  return (
    <Box sx={{ mb: 0.25 }}>
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.5}
        sx={{
          cursor: "pointer",
          py: 0.4,
          color: selectedKey === node.name ? "primary.main" : "text.primary",
          fontWeight: selectedKey === node.name ? 600 : 400,
        }}
      >
        {canExpand ? (
          <Box
            component="span"
            onClick={(event) => {
              event.stopPropagation();
              onToggleExpand(node, level, nodeId);
            }}
            sx={{ display: "inline-flex" }}
          >
            {isExpanded ? <RemoveIcon fontSize="small" /> : <AddIcon fontSize="small" />}
          </Box>
        ) : (
          <Box sx={{ width: 20 }} />
        )}
        <Typography
          variant="body2"
          onClick={() => onSelect(level, node.name)}
          sx={{ color: "rgba(7, 46, 119, 1)" }}
        >
          {node.name}
        </Typography>
      </Stack>

      <Collapse in={isExpanded}>
        <Box sx={{ pl: 2.5 }}>
          {childLevel && childLevel !== "Employees" ? (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
              {LEVEL_LABEL[childLevel] || childLevel}
            </Typography>
          ) : null}
          {(node.children || []).map((child) => (
            <OrgTreeNode
              key={`${nodeId}/${child.name}`}
              node={child}
              level={childLevel}
              pathPrefix={nodeId}
              expandedMap={expandedMap}
              onToggleExpand={onToggleExpand}
              onSelect={onSelect}
              selectedKey={selectedKey}
            />
          ))}
        </Box>
      </Collapse>
    </Box>
  );
};

const buildTree = (data) => {
  if (!data) return [];
  const nodes = Array.isArray(data) ? data : [data];
  return nodes.map((node) => ({
    key: node.key || node.name || node.id || String(Math.random()),
    name: node.name || node.title || node.key || "Unknown",
    children: buildTree(node.children || node.subNodes || []),
    childrenLoaded: true,
  }));
};

export const CompanyOrgHierarchySection = () => {
  const [treeData, setTreeData] = useState([]);
  const [expandedMap, setExpandedMap] = useState({});
  const [employeeData, setEmployeeData] = useState([]);
  const [orgLevel, setOrgLevel] = useState("Nation");
  const [orgKey, setOrgKey] = useState("All Department (Default)");
  const [parentOrgKey, setParentOrgKey] = useState("KCPL");
  const [columns, setColumns] = useState(() => getColumnsForLevel("All"));
  const [error, setError] = useState("");
  const [selectedKey, setSelectedKey] = useState("All");

  const updateNodeChildren = useCallback((nodes, targetName, pathParts, children) => {
    if (!pathParts.length) {
      return nodes.map((node) =>
        node.name === targetName
          ? { ...node, children, childrenLoaded: true }
          : node,
      );
    }

    const [current, ...rest] = pathParts;
    return nodes.map((node) => {
      if (node.name !== current) {
        return node;
      }
      return {
        ...node,
        children: updateNodeChildren(node.children || [], targetName, rest, children),
      };
    });
  }, []);

  const loadEmployees = useCallback(async (level, key) => {
    setError("");
    const child = NEXT_LEVEL[level] || "Nation";
    setColumns(getColumnsForLevel(level));
    setParentOrgKey(level === "All" ? "KCPL" : level);
    setOrgLevel(child);
    setOrgKey(key === "All" ? "All Department (Default)" : key);
    setSelectedKey(key);

    try {
      const rows = await employeeService.getOrgList(level, key);
      setEmployeeData(rows);
      return rows;
    } catch (loadError) {
      setEmployeeData([]);
      setError(loadError?.message || "Failed to load organization hierarchy.");
      return [];
    }
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [orgHierarchy, rows] = await Promise.all([
          companyService.getCompanyOrgHierarchy(),
          loadEmployees("All", "All")
        ]);
        
        if (orgHierarchy) {
          setTreeData(buildTree(orgHierarchy));
        } else {
          // Fallback if API is empty
          setTreeData(uniqueChildNodes(rows, "nation"));
        }
      } catch (err) {
        setError(err?.message || "Failed to load initial data.");
      }
    };
    bootstrap();
  }, [loadEmployees]);

  const handleSelect = useCallback(
    (level, key) => {
      loadEmployees(level, key);
    },
    [loadEmployees],
  );

  const handleToggleExpand = useCallback(
    async (node, level, nodeId) => {
      const isOpen = Boolean(expandedMap[nodeId]);
      setExpandedMap((prev) => ({ ...prev, [nodeId]: !isOpen }));

      if (isOpen || node.childrenLoaded) {
        return;
      }

      const childLevel = NEXT_LEVEL[level];
      const childField = LEVEL_CHILD_FIELD[level];
      if (!childLevel || !childField || childLevel === "Employees") {
        return;
      }

      try {
        const rows = await employeeService.getOrgList(level, node.name);
        const children = uniqueChildNodes(rows, childField);
        const pathParts = nodeId.split("/").slice(1, -1);
        setTreeData((prev) => updateNodeChildren(prev, node.name, pathParts, children));
      } catch (loadError) {
        setError(loadError?.message || "Failed to load hierarchy children.");
      }
    },
    [expandedMap, updateNodeChildren],
  );

  const childGroupLabel = useMemo(
    () => (orgLevel === "SubZone" ? "Cluster" : orgLevel),
    [orgLevel],
  );

  return (
    <Grid container columnSpacing={1}>
      <Grid item xs={12} md={3}>
        <Box
          sx={{
            height: { xs: "auto", md: "100%" },
            minHeight: { md: 520 },
            maxHeight: { xs: 360, md: 700 },
            overflowY: "auto",
            p: 2,
            border: 1,
            borderColor: "#f1f1f1",
            borderRadius: 2,
            bgcolor: "common.white",
          }}
        >
          <Typography variant="subtitle1" fontWeight={600} sx={{ py: 1, mb: 1 }}>
            Organization hierarchy
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Typography
            variant="subtitle2"
            onClick={() => handleSelect("All", "All")}
            sx={{
              color: "rgba(7, 46, 119, 1)",
              cursor: "pointer",
              fontWeight: selectedKey === "All" ? 700 : 600,
              mb: 1,
            }}
          >
            All Department (Default)
          </Typography>

          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            Nation
          </Typography>

          {treeData.map((nation) => (
            <OrgTreeNode
              key={nation.name}
              node={nation}
              level="Nation"
              pathPrefix="root"
              expandedMap={expandedMap}
              onToggleExpand={handleToggleExpand}
              onSelect={handleSelect}
              selectedKey={selectedKey}
            />
          ))}
        </Box>
      </Grid>

      <Grid item xs={12} md={9}>
        <Box
          sx={{
            overflowY: "auto",
            p: 2,
            border: 1,
            borderColor: "#f1f1f1",
            borderRadius: 2,
            bgcolor: "common.white",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            sx={{ pb: 2 }}
          >
            <Typography variant="subtitle1" fontWeight={600}>
              Organization hierarchy information
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button variant="outlined" endIcon={<AddIcon />} disabled sx={{ textTransform: "none" }}>
                Add hierarchy
              </Button>
              <Button variant="outlined" endIcon={<EditIcon />} disabled sx={{ textTransform: "none" }}>
                Edit
              </Button>
              <Button variant="outlined" endIcon={<DeleteIcon />} disabled sx={{ textTransform: "none" }}>
                Delete
              </Button>
            </Stack>
          </Stack>
          <Divider />

          <Box sx={{ pt: 2 }}>
            {error ? (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            ) : null}

            <Stack direction="row" sx={{ pb: 1 }} alignItems="center">
              <Typography variant="body2">Group Name :</Typography>
              <Typography variant="subtitle1" fontWeight={600} sx={{ pl: 1 }}>
                {orgKey}
              </Typography>
            </Stack>
            <Stack direction="row" sx={{ pb: 2 }} alignItems="center">
              <Typography variant="body2">Parent Group Name:</Typography>
              <Typography variant="subtitle1" fontWeight={600} sx={{ pl: 1 }}>
                {parentOrgKey === "SubZone" ? "Cluster" : parentOrgKey}
              </Typography>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={1.5}
              sx={{ mb: 1.5 }}
            >
              <Box>
                <Typography sx={{ fontSize: 18, px: 1, pb: 0.5 }}>
                  Child group name - {childGroupLabel}
                </Typography>
                <Typography sx={{ px: 1 }}>Total count - {employeeData?.length || 0}</Typography>
              </Box>
              <Button
                variant="outlined"
                endIcon={<DownloadIcon />}
                onClick={() => downloadCsv(columns, employeeData, "orgHierarchyInfo.csv")}
                sx={{ textTransform: "none" }}
              >
                Download
              </Button>
            </Stack>

            <TableContainer component={Paper} elevation={0} sx={{ border: tableBorder }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: "rgba(34, 43, 69, 0.08)" }}>
                    {columns.map((col) => (
                      <TableCell key={col.field} sx={{ border: tableBorder, fontWeight: 700 }}>
                        {col.headerName}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {employeeData.length > 0 ? (
                    employeeData.map((row) => (
                      <TableRow key={row.id || row.id1}>
                        {columns.map((col) => (
                          <TableCell key={`${row.id}-${col.field}`} sx={{ border: tableBorder }}>
                            {row[col.field] || "N/A"}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length || 1} align="center" sx={{ border: tableBorder }}>
                        No organization hierarchy data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Box>
      </Grid>
    </Grid>
  );
};

export default CompanyOrgHierarchySection;
