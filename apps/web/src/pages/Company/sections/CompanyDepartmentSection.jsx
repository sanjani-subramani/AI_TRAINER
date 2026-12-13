import { useMemo, useState } from "react";
import {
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
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import { hasPermission } from "../../../utils/permissionUtils";

const buildDepartmentTree = (departmentInfo = []) => {
  const treeData = [];

  departmentInfo.forEach((item) => {
    let foundDep = treeData.find((fd) => item.department === fd.name);
    if (foundDep) {
      let foundSubDep = foundDep.children.find((fsd) => item.subDepartment === fsd.name);
      if (foundSubDep) {
        foundSubDep.children.push(`${item.designation || ""}^${item.designationLevel || ""}`);
      } else {
        foundDep.children.push({
          name: item.subDepartment,
          children: [`${item.designation || ""}^${item.designationLevel || ""}`],
        });
      }
    } else {
      treeData.push({
        name: item.department,
        children: [
          {
            name: item.subDepartment,
            children: [`${item.designation || ""}^${item.designationLevel || ""}`],
          },
        ],
      });
    }
  });

  return treeData;
};

const downloadDepartmentsCsv = (departmentInfo = []) => {
  const headers = ["department", "subDepartment", "designation", "designationLevel"];
  const rows = departmentInfo.map((item) =>
    headers
      .map((key) => `"${String(item[key] ?? "").replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "Department.csv";
  link.click();
  URL.revokeObjectURL(url);
};

const tableBorder = "1px solid rgba(34, 43, 69, 0.1)";

export const CompanyDepartmentSection = ({ departmentInfo = [] }) => {
  const treeData = useMemo(() => buildDepartmentTree(departmentInfo), [departmentInfo]);
  const [expandedDeps, setExpandedDeps] = useState({});
  const [selectedDept, setSelectedDept] = useState(null);
  const canDownloadDept = hasPermission("department-view");

  const toggleDep = (name) => {
    setExpandedDeps((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <Grid container columnSpacing={2}>
      <Grid item xs={12} md={3}>
        <Box
          sx={{
            height: { xs: "auto", md: 700 },
            maxHeight: { xs: 360, md: 700 },
            overflowY: "auto",
            p: 2,
            border: 1,
            borderColor: "#f1f1f1",
            borderRadius: 2,
            bgcolor: "common.white",
          }}
        >
          <Typography variant="subtitle1" fontWeight={600} sx={{ py: 1 }}>
            Department hierarchy
          </Typography>
          <Divider />
          <Box sx={{ pt: 2 }}>
            {treeData.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No departments available
              </Typography>
            ) : (
              treeData.map((dep) => {
                const isOpen = Boolean(expandedDeps[dep.name]);
                return (
                  <Box key={dep.name} sx={{ mb: 0.5 }}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={0.5}
                      onClick={() => toggleDep(dep.name)}
                      sx={{ cursor: "pointer", py: 0.5 }}
                    >
                      {isOpen ? <RemoveIcon fontSize="small" /> : <AddIcon fontSize="small" />}
                      <Typography variant="body2" fontWeight={600}>
                        {dep.name}
                      </Typography>
                    </Stack>
                    <Collapse in={isOpen}>
                      <Box sx={{ pl: 3 }}>
                        {(dep.children || []).map((subDep) => (
                          <Typography
                            key={`${dep.name}-${subDep.name}`}
                            variant="body2"
                            onClick={() => setSelectedDept(subDep)}
                            sx={{
                              py: 0.75,
                              cursor: "pointer",
                              color:
                                selectedDept?.name === subDep.name
                                  ? "primary.main"
                                  : "text.primary",
                              fontWeight: selectedDept?.name === subDep.name ? 600 : 400,
                              "&:hover": { color: "primary.main" },
                            }}
                          >
                            {subDep.name}
                          </Typography>
                        ))}
                      </Box>
                    </Collapse>
                  </Box>
                );
              })
            )}
          </Box>
        </Box>
      </Grid>

      <Grid item xs={12} md={9}>
        <Box
          sx={{
            height: { xs: "auto", md: 700 },
            maxHeight: { xs: 480, md: 700 },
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
              Department hierarchy information
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button variant="outlined" endIcon={<AddIcon />} disabled sx={{ textTransform: "none" }}>
                Add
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
            {selectedDept ? (
              <TableContainer component={Paper} elevation={0} sx={{ border: tableBorder }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "rgba(34, 43, 69, 0.08)" }}>
                      <TableCell align="left">
                        <Typography variant="subtitle2" fontWeight={700}>
                          Sub department Name: {selectedDept.name}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title={!canDownloadDept ? "You do not have permission to download department data" : ""}>
                          <span>
                            <Button
                              variant="outlined"
                              disabled={!canDownloadDept}
                              endIcon={<DownloadIcon />}
                              onClick={() => {
                                if (!canDownloadDept) return;
                                downloadDepartmentsCsv(departmentInfo);
                              }}
                              sx={{ textTransform: "none" }}
                            >
                              Download
                            </Button>
                          </span>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                    <TableRow sx={{ bgcolor: "rgba(34, 43, 69, 0.08)" }}>
                      <TableCell sx={{ border: tableBorder }}>
                        <b>Designation</b>
                      </TableCell>
                      <TableCell sx={{ border: tableBorder }}>
                        <b>Level</b>
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(selectedDept.children || []).map((item) => {
                      const [designation, level] = String(item).split("^");
                      return (
                        <TableRow key={item}>
                          <TableCell sx={{ border: tableBorder }}>{designation || "N/A"}</TableCell>
                          <TableCell sx={{ border: tableBorder }}>{level || "N/A"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Select a sub-department to view designations
              </Typography>
            )}
          </Box>
        </Box>
      </Grid>
    </Grid>
  );
};

export default CompanyDepartmentSection;
