import { useCallback, useEffect, useState } from "react";
import { Alert, Box } from "@mui/material";
import { departmentService } from "../../../services/department/departmentService";
import CompanyDepartmentSection from "./CompanyDepartmentSection";

const DepartmentInfoSection = () => {
  const [departmentInfo, setDepartmentInfo] = useState([]);
  const [error, setError] = useState("");

  const loadDepartments = useCallback(async () => {
    setError("");
    try {
      const departments = await departmentService.getDepartments();
      setDepartmentInfo(departments);
    } catch (loadError) {
      setError(loadError?.message || "Failed to load departments.");
      setDepartmentInfo([]);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        position: "relative",
        bgcolor: "background.default",
      }}
    >
      {error ? (
        <Box sx={{ px: { xs: 2, md: 3 }, pt: 2, pb: 2 }}>
          <Alert severity="error">{error}</Alert>
        </Box>
      ) : null}

      <Box sx={{ px: { xs: 2, md: 3 }, pt: error ? 0 : 2, pb: 3 }}>
        <CompanyDepartmentSection departmentInfo={departmentInfo} />
      </Box>
    </Box>
  );
};

export default DepartmentInfoSection;
