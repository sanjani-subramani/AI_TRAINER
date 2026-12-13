import {
  Alert, Box, Button, Chip, List, ListItemButton, ListItemText, Paper, Stack, TextField, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { ReadinessView } from "./ReadinessView";

/** Supervisor / admin: trainees (confident-but-wrong answers first), their detail and the sign-off. */
export const TraineesSection = ({ onError, onViewSandbox }) => {
  const [list, setList] = useState(null);
  const [detail, setDetail] = useState(null);
  const [note, setNote] = useState("");
  const [flags, setFlags] = useState([]);

  const load = useCallback(async () => {
    try {
      setList(await trainerService.trainees());
    } catch (err) {
      onError(err.message);
    }
  }, [onError]);

  useEffect(() => { load(); }, [load]);

  const open = async (userName) => {
    try {
      setDetail(await trainerService.trainee(userName));
      setNote("");
      setFlags((await trainerService.complianceFlags(userName)) || []);
    } catch (err) {
      onError(err.message);
    }
  };

  const decide = async (decision) => {
    try {
      await trainerService.signoff(detail.userName, decision, note);
      await open(detail.userName);
      load();
    } catch (err) {
      onError(err.message);
    }
  };

  if (detail) {
    return (
      <Box data-testid="trainee-detail">
        <Button size="small" onClick={() => setDetail(null)}>← All trainees</Button>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>{detail.name}</Typography>
        <ReadinessView data={detail} />
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>Sure but wrong (most recent first)</Typography>
        {detail.confidentWrongAnswers.length === 0 ? (
          <Typography variant="body2" color="text.secondary">None.</Typography>
        ) : detail.confidentWrongAnswers.slice(0, 10).map((a) => (
          <Typography key={`${a.question}${a.at}`} variant="body2" color={a.risky ? "error.main" : undefined}>
            • {a.question} ({a.topic})
          </Typography>
        ))}
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>Compliance Guard flags in Execution messages and remarks</Typography>
        {flags.length === 0 ? (
          <Typography variant="body2" color="text.secondary">None.</Typography>
        ) : flags.slice(0, 10).map((f) => (
          <Typography key={f.id} variant="body2" color={f.severity === "high" ? "error.main" : undefined}
            data-testid="trainee-flag">
            • {f.source}: “{f.quote}” - {f.why}
          </Typography>
        ))}
        <Typography variant="subtitle2" sx={{ mt: 1.5 }}>Practice tasks</Typography>
        {detail.tasks.items.map((t) => (
          <Typography key={t.id} variant="body2">
            {t.order}. {t.title}: <b>{t.status.replace("_", " ")}</b> ({t.checks} checks, {t.hintsUsed} hints)
          </Typography>
        ))}
        {onViewSandbox ? (
          <Button size="small" sx={{ mt: 1 }} onClick={() => onViewSandbox((list || []).find((x) => x.userName === detail.userName)?.sandbox, detail.userName)}>
            View this trainee&apos;s practice data (read-only)
          </Button>
        ) : null}
        <Paper variant="outlined" sx={{ p: 1.25, mt: 1.5 }}>
          <Typography variant="subtitle2">Sign-off</Typography>
          {!detail.readyForSignoff ? (
            <Alert severity="warning" sx={{ my: 1 }}>
              Not every readiness item is met. To approve anyway, write a note.
            </Alert>
          ) : null}
          <TextField fullWidth size="small" multiline minRows={2} label="Note" value={note}
            onChange={(e) => setNote(e.target.value)} inputProps={{ "data-testid": "signoff-note" }} />
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Button variant="contained" color="success" onClick={() => decide("approved")}
              disabled={!detail.readyForSignoff && !note.trim()} data-testid="signoff-approve">
              Approve
            </Button>
            <Button variant="outlined" color="warning" onClick={() => decide("needs_work")}>Needs more work</Button>
          </Stack>
          {detail.signoffs.map((s) => (
            <Typography key={s.at} variant="caption" component="div" sx={{ mt: 0.5 }}>
              {s.decision === "approved" ? "Approved" : "Needs work"} by {s.by}{s.note ? `: ${s.note}` : ""}
            </Typography>
          ))}
        </Paper>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        Trainees with confident mistakes on compliance topics are listed first.
      </Typography>
      <List dense>
        {(list || []).map((t) => (
          <ListItemButton key={t.userName} onClick={() => open(t.userName)} data-testid={`trainee-${t.userName}`}>
            <ListItemText
              primary={t.name}
              secondary={`Readiness ${t.riskAdjusted}% · tasks ${t.tasks.passed}/${t.tasks.total} · quiz ${t.quizPct}%`}
            />
            <Stack direction="row" spacing={0.5}>
              {t.riskyConfidentWrong ? <Chip size="small" color="error" label={`${t.riskyConfidentWrong} risky`} /> : null}
              {t.signoff?.decision === "approved" ? <Chip size="small" color="success" label="Signed off" /> : null}
            </Stack>
          </ListItemButton>
        ))}
      </List>
    </Box>
  );
};

TraineesSection.propTypes = { onError: PropTypes.func.isRequired, onViewSandbox: PropTypes.func };
