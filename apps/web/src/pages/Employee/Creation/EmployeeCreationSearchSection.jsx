import { useState } from "react";
import { useNavigate } from "react-router-dom";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import SearchIcon from "@mui/icons-material/Search";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import { employeeService } from "../../../services/employee/employeeService";
import { ROUTES, getEmployeeViewPath } from "../../../utils/constants";
import EmployeeSearchResultSection from "./EmployeeSearchResultSection";
import SelectAadhaarTypeSection from "./SelectAadhaarTypeSection";

const SEARCH_FIELDS = [
  { label: "Phone number", value: "phoneNumber" },
  { label: "Name", value: "name" },
  { label: "Aadhaar number", value: "aadhaarNumber" },
  { label: "PAN number", value: "panNumber" },
];

const SEARCH_FIELD_TO_FILTER_KEY = {
  phoneNumber: "phoneNumber",
  name: "employeeName",
  aadhaarNumber: "commonSearch",
  panNumber: "commonSearch",
};

const SEARCH_PAGE_SIZE = 25;

const sanitizeSearchValue = (fieldValue, input) => {
  if (fieldValue === "phoneNumber") {
    return input.replace(/\D/g, "").slice(0, 10);
  }
  if (fieldValue === "name") {
    return input.replace(/[^a-zA-Z ]/g, "");
  }
  if (fieldValue === "aadhaarNumber") {
    return input.replace(/\D/g, "").slice(0, 12);
  }
  if (fieldValue === "panNumber") {
    return input.slice(0, 10);
  }
  return input;
};

export const EmployeeCreationSearchSection = () => {
  const navigate = useNavigate();
  const [field, setField] = useState(SEARCH_FIELDS[0]);
  const [search, setSearch] = useState("");
  const [employees, setEmployees] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const [isAadhaarModalOpen, setIsAadhaarModalOpen] = useState(false);
  const isSearchDisabled = !search || !field?.value || isSearching;

  const handleOptionChange = (event) => {
    const nextField =
      SEARCH_FIELDS.find((option) => option.value === event.target.value) ??
      SEARCH_FIELDS[0];
    setField(nextField);
    setSearch("");
    setEmployees([]);
    setIsDataLoaded(false);
    setError("");
  };

  const handleSearchChange = (event) => {
    setSearch(sanitizeSearchValue(field?.value, event.target.value));
  };

  const handleSearch = async () => {
    if (isSearchDisabled) {
      return;
    }

    setError("");
    setIsSearching(true);
    setIsDataLoaded(false);

    try {
      const result = await employeeService.getEmployees({
        page: 0,
        size: SEARCH_PAGE_SIZE,
        search,
        searchField: SEARCH_FIELD_TO_FILTER_KEY[field.value] || "commonSearch",
      });
      setEmployees(result.rows ?? []);
    } catch (searchError) {
      setError(searchError?.message || "Failed to search employees.");
      setEmployees([]);
    } finally {
      setIsSearching(false);
      setIsDataLoaded(true);
    }
  };

  const employmentEntryState = {
    from: ROUTES.employeeCreation,
    phoneNumber: field?.value === "phoneNumber" ? search : "",
  };

  const handleSelectEmployee = (employee) => {
    if (!employee?.id) {
      return;
    }

    navigate(getEmployeeViewPath(employee.id), {
      state: {
        from: ROUTES.employeeCreation,
        employee,
      },
    });
  };

  const handleAddEmployee = () => {
    setIsAadhaarModalOpen(true);
  };

  const handleCloseAadhaarModal = () => {
    setIsAadhaarModalOpen(false);
  };

  const handleSkipAadhaar = () => {
    setIsAadhaarModalOpen(false);
    navigate(ROUTES.employmentEntry, { state: employmentEntryState });
  };

  const handleAadhaarVerified = ({ aadhaarType, ocrMetadata, aadhaarPhoto, aadhaarFileName } = {}) => {
    setIsAadhaarModalOpen(false);
    navigate(ROUTES.employmentEntry, {
      state: {
        ...employmentEntryState,
        aadhaarType,
        ocrMetadata,
        aadhaarPhoto,
        aadhaarFileName,
      },
    });
  };

  return (
    <Box
      sx={{
        bgcolor: "background.paper",
        minHeight: "calc(100vh - 180px)",
        pt: 4.25,
        pb: 2.5,
        px: { xs: 2, md: 6 },
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <Stack spacing={2} alignItems="center" sx={{ width: "100%" }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            width: "100%",
            maxWidth: 720,
            height: 46,
            borderRadius: "50px",
            border: "1px solid #ddd",
            boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
            pr: 0.5,
            bgcolor: "background.paper",
          }}
        >
          <Select
            variant="standard"
            disableUnderline
            value={field.value}
            onChange={handleOptionChange}
            IconComponent={KeyboardArrowDown}
            sx={{
              ml: 1.75,
              mr: 0.75,
              height: 44,
              fontSize: 14,
              color: "#222B45",
              flex: "0 0 auto",
              "& .MuiSelect-select": {
                py: 0,
                pl: 0,
                pr: "22px !important",
                whiteSpace: "nowrap",
              },
              "& .MuiSelect-icon": {
                right: 0,
                fontSize: 20,
                color: "grey.600",
              },
            }}
          >
            {SEARCH_FIELDS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          <Box
            sx={{
              width: "1px",
              height: 22,
              bgcolor: "#ddd",
              mr: 1,
              flexShrink: 0,
            }}
          />
          <SearchIcon sx={{ color: "grey.500", fontSize: 20, mr: 0.75, flexShrink: 0 }} />
          <TextField
            variant="standard"
            value={search}
            onChange={handleSearchChange}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSearch();
              }
            }}
            InputProps={{ disableUnderline: true }}
            sx={{ flex: 1, mr: 1 }}
          />
          <Button
            variant="contained"
            disabled={isSearchDisabled}
            onClick={handleSearch}
            sx={{
              borderRadius: 35,
              width: 113,
              minWidth: 113,
              bgcolor: isSearchDisabled ? "rgba(0, 0, 0, 0.12)" : "brand.main",
              color: isSearchDisabled ? "rgba(0, 0, 0, 0.26)" : "common.white",
              boxShadow: "none",
              "&:hover": {
                bgcolor: isSearchDisabled ? "rgba(0, 0, 0, 0.12)" : "brand.main",
                boxShadow: "none",
              },
            }}
          >
            Search
          </Button>
        </Box>

        {error ? (
          <Alert severity="error" sx={{ width: "100%", maxWidth: 720 }}>
            {error}
          </Alert>
        ) : null}

        {isDataLoaded ? (
          <EmployeeSearchResultSection
            employees={employees}
            searchValue={search}
            onAddEmployee={handleAddEmployee}
            onSelectEmployee={handleSelectEmployee}
          />
        ) : null}
      </Stack>

      <SelectAadhaarTypeSection
        open={isAadhaarModalOpen}
        phoneNumber={employmentEntryState.phoneNumber}
        onClose={handleCloseAadhaarModal}
        onSkip={handleSkipAadhaar}
        onVerified={handleAadhaarVerified}
      />
    </Box>
  );
};

export default EmployeeCreationSearchSection;
