import { Button, Stack, Typography } from "@mui/material";

export const DateRangeActionsSection = ({ dateRange, onCancel, onApply }) => {
    let formattedRange = "";
    if (dateRange && dateRange.start && dateRange.end) {
        formattedRange = `${dateRange.start.format("MMM D, YYYY")} - ${dateRange.end.format("MMM D, YYYY")}`;
    } else if (dateRange && dateRange.start) {
        formattedRange = `${dateRange.start.format("MMM D, YYYY")} - `;
    }

    return (
        <Stack component="section" direction="row" justifyContent="space-between" alignItems="center" spacing={1.5} sx={{
            width: "100%",
            pt: 1.5,
            borderTop: 1,
            borderColor: "divider",
        }}>
          <Typography component="p" variant="body1" color="text.primary" sx={{ flex: 1, minWidth: 0 }}>
            {formattedRange}
          </Typography>
          <Stack direction="row" spacing={0.75}>
            <Button type="button" variant="outlined" color="inherit" size="small" onClick={onCancel} sx={{
                minWidth: "auto",
                px: 1.5,
                py: 0.75,
                borderColor: "divider",
                color: "text.primary",
                borderRadius: 2,
                textTransform: "none",
                boxShadow: 1,
                bgcolor: "common.white",
            }}>
              Cancel
            </Button>
            <Button type="button" variant="contained" size="small" onClick={onApply} sx={{
                minWidth: "auto",
                px: 1.5,
                py: 0.75,
                borderRadius: 2,
                textTransform: "none",
                boxShadow: 1,
                color: "common.white",
                background: "linear-gradient(149deg, rgba(255,74,0,1) 0%, rgba(255,183,94,1) 100%)",
            }}>
              Done
            </Button>
          </Stack>
        </Stack>
    );
};
