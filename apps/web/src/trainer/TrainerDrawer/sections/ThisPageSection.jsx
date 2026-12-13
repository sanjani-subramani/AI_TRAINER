import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { TaskCard } from "./TaskCard";

/** What the trainer offers on the current page: its tours and practice tasks, and the "Practise as" switch. */
export const ThisPageSection = ({
  context, allTasks, practiceRoles, practiceRole, canPractiseAs, onPractiseAs, onStartTour, taskActions,
}) => {
  const pageTasks = context?.tasks || [];
  const otherTasks = (allTasks || []).filter((t) => !pageTasks.some((p) => p.id === t.id));
  return (
    <Box>
      {canPractiseAs ? (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
          <TextField select size="small" label="Practise as" value={practiceRole || ""} sx={{ minWidth: 170 }}
            onChange={(e) => onPractiseAs(e.target.value)} inputProps={{ "data-testid": "practise-as" }}>
            {(practiceRoles || []).map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
          </TextField>
          <Typography variant="caption" color="text.secondary">
            Changes the menus you see, in your own practice data only.
          </Typography>
        </Stack>
      ) : null}
      {(context?.tours || []).length ? (
        <Box sx={{ mb: 1.5 }}>
          <Typography variant="subtitle2">Guided tour</Typography>
          {context.tours.map((t) => (
            <Button key={t.id} size="small" variant="outlined" sx={{ mt: 0.5, mr: 1 }} onClick={() => onStartTour(t.id)}
              data-testid={`tour-${t.id}`}>
              {t.title}
            </Button>
          ))}
        </Box>
      ) : null}
      <Typography variant="subtitle2">Practice tasks on this page</Typography>
      {pageTasks.length === 0 ? (
        <Alert severity="info" sx={{ my: 1 }}>No task starts on this page. Tasks for other pages are listed below.</Alert>
      ) : pageTasks.map((t) => (
        <TaskCard key={t.id} task={t} practiceRole={practiceRole} onPractiseAs={onPractiseAs} {...taskActions} />
      ))}
      {otherTasks.length ? (
        <>
          <Typography variant="subtitle2" sx={{ mt: 2 }}>All practice tasks</Typography>
          {otherTasks.map((t) => (
            <TaskCard key={t.id} task={t} practiceRole={practiceRole} onPractiseAs={onPractiseAs} {...taskActions} />
          ))}
        </>
      ) : null}
    </Box>
  );
};

ThisPageSection.propTypes = {
  context: PropTypes.object,
  allTasks: PropTypes.array,
  practiceRoles: PropTypes.array,
  practiceRole: PropTypes.string,
  canPractiseAs: PropTypes.bool,
  onPractiseAs: PropTypes.func.isRequired,
  onStartTour: PropTypes.func.isRequired,
  taskActions: PropTypes.object.isRequired,
};
