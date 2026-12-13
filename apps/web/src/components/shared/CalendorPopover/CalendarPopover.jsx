import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { Box, Paper, Stack } from "@mui/material";
import { DatePickerSelectionSection } from "./sections/DatePickerSelectionSection";
import { DateRangeActionsSection } from "./sections/DateRangeActionsSection";

export const CalendarPopover = ({
    initialState = null,
    onStateChange = null,
    onApply = null,
    onCancel = null,
}) => {
    const [dateRange, setDateRange] = useState(initialState?.dateRange ?? { start: null, end: null });
    const [currentMonth, setCurrentMonth] = useState(initialState?.currentMonth ?? dayjs());
    const [activePreset, setActivePreset] = useState(initialState?.activePreset ?? "Custom range");

    useEffect(() => {
        onStateChange?.({ dateRange, currentMonth, activePreset });
    }, [dateRange, currentMonth, activePreset, onStateChange]);

    return (<Paper elevation={0} sx={{
            display: "inline-block",
            bgcolor: "common.white",
            border: 1,
            borderColor: "#b6c1ca",
            borderRadius: 2,
            p: 2,
        }}>
      <Stack spacing={1} sx={{ width: 1 }}>
        <Box component="section" sx={{ width: 1 }}>
          <DatePickerSelectionSection 
              dateRange={dateRange}
              setDateRange={setDateRange}
              currentMonth={currentMonth}
              setCurrentMonth={setCurrentMonth}
              activePreset={activePreset}
              setActivePreset={setActivePreset}
          />
        </Box>
        <Box component="section" sx={{ width: 1 }}>
          <DateRangeActionsSection
              dateRange={dateRange}
              onCancel={onCancel}
              onApply={() => onApply?.({ dateRange, currentMonth, activePreset })}
          />
        </Box>
      </Stack>
    </Paper>);
};
