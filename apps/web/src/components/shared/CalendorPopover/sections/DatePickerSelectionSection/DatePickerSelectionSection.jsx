import { useMemo } from "react";
import dayjs from "dayjs";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ArrowForward from "@mui/icons-material/ArrowForward";
import { Box, ButtonBase, Divider, IconButton, Stack, Typography, } from "@mui/material";

const presets = [
    "Today",
    "Yesterday",
    "Last week",
    "Last 7 days",
    "This month",
    "This Month till day",
    "Custom range",
];
const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export const DatePickerSelectionSection = ({
    dateRange, setDateRange, currentMonth, setCurrentMonth, activePreset, setActivePreset
}) => {
    const handlePresetClick = (preset) => {
        setActivePreset(preset);
        const today = dayjs();
        let start = null;
        let end = null;
        switch (preset) {
            case "Today":
                start = today;
                end = today;
                break;
            case "Yesterday":
                start = today.subtract(1, 'day');
                end = today.subtract(1, 'day');
                break;
            case "Last week":
                // Assuming last week starts on Sunday and ends on Saturday
                start = today.subtract(1, 'week').startOf('week');
                end = today.subtract(1, 'week').endOf('week');
                break;
            case "Last 7 days":
                start = today.subtract(6, 'day');
                end = today;
                break;
            case "This month":
                start = today.startOf('month');
                end = today.endOf('month');
                break;
            case "This Month till day":
            case "Month till day":
                start = today.startOf('month');
                end = today;
                break;
            case "Custom range":
                // Do not change dates, just allow custom selection
                return;
            default:
                break;
        }
        
        if (start && end) {
            setDateRange({ start, end });
            setCurrentMonth(start); // Go to the month where the range starts
        }
    };

    const handleDayClick = (dayDate) => {
        setActivePreset("Custom range");
        if (dateRange.start && !dateRange.end) {
            // If start is set but end is not, click sets end (if it's after start)
            if (dayDate.isBefore(dateRange.start, 'day')) {
                setDateRange({ start: dayDate, end: dateRange.start });
            } else {
                setDateRange({ start: dateRange.start, end: dayDate });
            }
        } else {
            // Otherwise, start a new range
            setDateRange({ start: dayDate, end: null });
        }
    };

    const calendarRows = useMemo(() => {
        const startOfMonth = currentMonth.startOf('month');
        const endOfMonth = currentMonth.endOf('month');
        
        const startDate = startOfMonth.startOf('week');
        const endDate = endOfMonth.endOf('week');
        
        const rows = [];
        let currentDay = startDate;
        
        while (currentDay.isBefore(endDate)) {
            const week = [];
            for (let i = 0; i < 7; i++) {
                const isStart = dateRange.start && currentDay.isSame(dateRange.start, 'day');
                const isEnd = dateRange.end && currentDay.isSame(dateRange.end, 'day');
                const isSelected = isStart || isEnd;
                
                const isInRange = dateRange.start && dateRange.end && 
                                  currentDay.isAfter(dateRange.start, 'day') && 
                                  currentDay.isBefore(dateRange.end, 'day');

                week.push({
                    date: currentDay,
                    label: currentDay.format('D'),
                    muted: currentDay.month() !== currentMonth.month(),
                    selected: isSelected,
                    isStart,
                    isEnd,
                    inRange: isInRange
                });
                currentDay = currentDay.add(1, 'day');
            }
            rows.push(week);
        }
        return rows;
    }, [currentMonth, dateRange]);

    return (
        <Stack direction="row" spacing={2} divider={<Divider orientation="vertical" flexItem/>} sx={{
            width: "100%",
            alignItems: "stretch",
        }}>
            <Stack component="nav" spacing={0.625} sx={{
                minWidth: 131,
                flexShrink: 0,
            }}>
              {presets.map((preset) => {
                const selected =
                  preset === activePreset ||
                  (preset === "This Month till day" &&
                    (activePreset === "Month till day" || activePreset === "This Month till day"));
                return (
                  <ButtonBase key={preset} aria-pressed={selected} onClick={() => handlePresetClick(preset)} sx={{
                        justifyContent: "flex-start",
                        px: 1.5,
                        height: 32,
                        borderRadius: 2,
                        bgcolor: selected ? "#E0EDFF" : "#F6F7F9",
                        border: selected
                            ? "1px solid #2F80ED"
                            : "1px solid transparent",
                    }}>
                    <Typography variant="body1" sx={{
                        color: "text.primary",
                        lineHeight: 1.25,
                    }}>
                      {preset}
                    </Typography>
                  </ButtonBase>
                );
              })}
            </Stack>
            <Stack spacing={1} sx={{ width: 300, minWidth: 300, flexShrink: 0 }}>
              <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minHeight: 32 }}>
                <Typography variant="body1" fontWeight={600} sx={{ flex: 1 }}>
                  {currentMonth.format("MMMM YYYY")}
                </Typography>
                <IconButton size="small" aria-label="Previous month" onClick={() => setCurrentMonth(currentMonth.subtract(1, 'month'))} sx={{
                    width: 32,
                    height: 32,
                    border: "1px solid",
                    borderColor: "#E5E7EB",
                    borderRadius: 2,
                    bgcolor: "common.white",
                    boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.05)",
                }}>
                  <ArrowBack fontSize="small" sx={{ color: "#111827" }}/>
                </IconButton>
                <IconButton size="small" aria-label="Next month" onClick={() => setCurrentMonth(currentMonth.add(1, 'month'))} sx={{
                    width: 32,
                    height: 32,
                    border: "1px solid",
                    borderColor: "#E5E7EB",
                    borderRadius: 2,
                    bgcolor: "common.white",
                    boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.05)",
                }}>
                  <ArrowForward fontSize="small" sx={{ color: "#111827" }}/>
                </IconButton>
              </Stack>
              <Box sx={{
                display: "grid",
                gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                width: "100%",
              }}>
                {weekDays.map((day) => (
                  <Box key={day} sx={{
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}>
                    <Typography variant="body1" sx={{ color: "#6F7C8E" }}>
                      {day}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Stack spacing={0.5}>
                {calendarRows.map((row, rowIndex) => (
                  <Box key={`row-${rowIndex}`} sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                    width: "100%",
                  }}>
                    {row.map((day, dayIndex) => {
                      const isSelected = Boolean(day.selected);
                      const isStart = Boolean(day.isStart);
                      const isEnd = Boolean(day.isEnd);
                      const isInRange = Boolean(day.inRange);
                      return (
                        <Box key={`${rowIndex}-${dayIndex}-${day.label}`} onClick={() => handleDayClick(day.date)} sx={{
                            height: 36,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            bgcolor: isSelected || isInRange ? "#E0EDFF" : "transparent",
                            ...(isSelected && {
                                bgcolor: "#3347FF",
                                border: "1px solid transparent",
                                backgroundOrigin: "border-box",
                                backgroundClip: "padding-box, border-box",
                                ...(isStart && !isEnd && {
                                    borderTopLeftRadius: 8,
                                    borderBottomLeftRadius: 8,
                                    backgroundImage: "linear-gradient(#3347FF, #3347FF), linear-gradient(329deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                                }),
                                ...(isEnd && !isStart && {
                                    borderTopRightRadius: 8,
                                    borderBottomRightRadius: 8,
                                    backgroundImage: "linear-gradient(#3347FF, #3347FF), linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                                }),
                                ...(isStart && isEnd && {
                                    borderRadius: 8,
                                    backgroundImage: "linear-gradient(#3347FF, #3347FF), linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
                                }),
                            }),
                        }}>
                          <Typography variant="body1" fontWeight={500} sx={{
                            color: isSelected
                                ? "#FFFFFF"
                                : day.muted
                                    ? "#6F7C8E"
                                    : "text.primary",
                          }}>
                            {day.label}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                ))}
              </Stack>
            </Stack>
        </Stack>
    );
};
