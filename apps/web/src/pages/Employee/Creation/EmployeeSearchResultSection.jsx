import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import { Avatar, Box, Button, Stack, Typography } from "@mui/material";
import { grey } from "@mui/material/colors";

const cardField = (label, value) => {
  if (!value) {
    return null;
  }

  return (
    <Box sx={{ flex: "0.4", minWidth: 90 }}>
      <Typography sx={{ color: "#727E84", fontSize: 12, fontWeight: 400 }}>
        {label}
      </Typography>
      <Typography sx={{ color: "#222B45", fontSize: 12, fontWeight: 600 }}>
        {value}
      </Typography>
    </Box>
  );
};

export const EmployeeSearchResultSection = ({
  employees = [],
  searchValue = "",
  onAddEmployee,
  onSelectEmployee,
}) => {
  const hasEmployees = employees.length > 0;

  return (
    <Box sx={{ width: "100%", mt: 2 }}>
      {!hasEmployees ? (
        <Stack spacing={1}>
          <Stack
            direction="row"
            alignItems="center"
            sx={{
              bgcolor: "#E0E0E0",
              border: "1px solid rgba(34, 43, 69, 0.1)",
              borderRadius: "8px",
              boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
              px: 1.75,
              py: 1,
              minHeight: 48,
            }}
          >
            <Typography sx={{ color: "#222B45", fontSize: 14 }}>
              No records found
            </Typography>
          </Stack>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              bgcolor: "background.paper",
              border: "1px solid rgba(34, 43, 69, 0.1)",
              borderRadius: "8px",
              boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
              px: 1.75,
              py: 1,
              minHeight: 48,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={2}>
              <Avatar sx={{ bgcolor: grey[500], width: 40, height: 40, flexShrink: 0 }} />
              <Typography sx={{ color: "#222B45", fontSize: 12, fontWeight: 600 }}>
                {searchValue}
              </Typography>
            </Stack>
            <Button
              variant="text"
              onClick={onAddEmployee}
              title="Add employee"
              sx={{
                minWidth: "auto",
                p: 0.75,
                color: "#072E77",
                boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
                borderRadius: "8px",
                "&:hover": { bgcolor: "background.paper" },
              }}
            >
              <PersonAddAlt1Icon />
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Stack spacing={1}>
          {employees.map((employee) => (
            <Box
              key={employee.id ?? `${employee.employeeId}-${employee.phoneNumber}`}
              onClick={() => onSelectEmployee?.(employee)}
              sx={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 2,
                bgcolor: "background.paper",
                border: "1px solid rgba(34, 43, 69, 0.1)",
                boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
                borderRadius: "8px",
                p: 1.25,
                cursor: "pointer",
                "&:hover": { bgcolor: "rgba(0, 0, 0, 0.04)" },
              }}
            >
              <Avatar sx={{ bgcolor: grey[500], width: 40, height: 40, flexShrink: 0 }} />
              <Box sx={{ flex: "0.4", minWidth: 120 }}>
                <Typography sx={{ color: "#222B45", fontSize: 12, fontWeight: 600, m: 0 }}>
                  {employee.phoneNumber || "-"}
                </Typography>
                <Typography sx={{ color: "#727E84", fontSize: 12, fontWeight: 400, m: 0 }}>
                  {employee.employeeName ? employee.employeeName.toUpperCase() : ""}
                </Typography>
              </Box>
              {cardField("Employee ID", employee.employeeId)}
              {cardField("Designation", employee.designation)}
              {cardField("Department", employee.department)}
              {cardField("Branch", employee.branch)}
              {cardField("Status", employee.status)}
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
};

export default EmployeeSearchResultSection;
