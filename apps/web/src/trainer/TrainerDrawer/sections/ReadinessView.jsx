import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import { Box, Chip, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import PropTypes from "prop-types";

/** Readiness summary used by the trainee (Progress tab) and the supervisor (trainee detail). */
export const ReadinessView = ({ data }) => {
  if (!data) return null;
  return (
    <Box data-testid="readiness">
      <Stack direction="row" spacing={2} alignItems="baseline">
        <Typography variant="h5" sx={{ fontWeight: 700 }}>{data.riskAdjusted}%</Typography>
        <Typography variant="caption" color="text.secondary">
          readiness (overall {data.overall}%, minus 10 for each confident mistake on a compliance topic)
        </Typography>
      </Stack>
      <LinearProgress variant="determinate" value={data.riskAdjusted} sx={{ my: 1, height: 8, borderRadius: 4 }} />
      <Typography variant="body2">
        Lessons {data.lessons.done}/{data.lessons.total} · Tasks {data.tasks.passed}/{data.tasks.total} ·
        Quiz {data.quiz.pct}% · Practice calls {data.roleplay.avg} avg ({data.roleplay.personas} customer types)
      </Typography>
      <Box sx={{ mt: 1 }}>
        {data.gate.map((g) => (
          <Stack key={g.item} direction="row" spacing={1} alignItems="center">
            {g.ok ? <CheckCircleRoundedIcon color="success" fontSize="small" />
              : <RadioButtonUncheckedRoundedIcon color="disabled" fontSize="small" />}
            <Typography variant="body2">{g.item}</Typography>
          </Stack>
        ))}
      </Box>
      {data.signoff ? (
        <Chip sx={{ mt: 1 }} color={data.signoff.decision === "approved" ? "success" : "warning"}
          label={`Sign-off: ${data.signoff.decision === "approved" ? "approved" : "needs work"} by ${data.signoff.by}`} />
      ) : null}
      <Typography variant="subtitle2" sx={{ mt: 1.5 }}>Quiz topics</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Topic</TableCell>
            <TableCell align="right">Mastery</TableCell>
            <TableCell align="right">Sure but wrong</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.quiz.topics.map((t) => (
            <TableRow key={t.topic}>
              <TableCell>
                {t.topic} {t.risky ? <Chip size="small" color="error" variant="outlined" label="Compliance" /> : null}
              </TableCell>
              <TableCell align="right">{t.answered ? `${Math.round(t.mastery * 100)}%` : "-"}</TableCell>
              <TableCell align="right" sx={{ color: t.confidentWrong ? "error.main" : undefined }}>
                {t.confidentWrong}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
};

ReadinessView.propTypes = { data: PropTypes.object };
