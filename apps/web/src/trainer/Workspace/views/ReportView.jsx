import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import {
  Alert, Box, Button, Chip, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { StatusChip } from "../MissionCard";
import { MasteryBars, StateView } from "../ui";

/** TRAINING CLONE ONLY: a trainee's progress report. Supervisors and admins can export it and sign off. */
export const ReportView = ({ userName, staff = false, onError, onViewSandbox }) => {
  const [rep, setRep] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [flags, setFlags] = useState([]);

  const load = useCallback(async () => {
    setError("");
    try {
      setRep(await trainerService.report(staff ? userName : undefined));
      if (staff) setFlags((await trainerService.complianceFlags(userName)) || []);
    } catch (err) {
      setError(`Could not load the report: ${err.message}`);
    }
  }, [staff, userName]);
  useEffect(() => { load(); }, [load]);

  const signoff = async (decision) => {
    setBusy(true);
    try {
      await trainerService.signoff(userName, decision, note);
      setNote("");
      await load();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <StateView loading={!rep && !error} error={error} onRetry={load} loadingText="Building the report…">
      {rep ? (
        <Stack spacing={2} data-testid="progress-report" className="trainer-report">
          <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Progress report: {rep.name}</Typography>
              <Typography variant="caption" color="text.secondary">Practice data, training mode</Typography>
            </Box>
            <Button size="small" startIcon={<PrintRoundedIcon />} onClick={() => window.print()}>Print</Button>
            {staff ? (
              <Button size="small" variant="outlined" startIcon={<DownloadRoundedIcon />} data-testid="report-export"
                onClick={() => trainerService.downloadReportCsv(userName).catch((e) => onError(e.message))}>
                Export CSV
              </Button>
            ) : null}
            {staff && onViewSandbox ? (
              <Button size="small" onClick={() => onViewSandbox()}>View practice data</Button>
            ) : null}
          </Stack>

          <Grid container spacing={1.5}>
            {[["Overall", `${rep.overall}%`], ["Risk-adjusted", `${rep.riskAdjusted}%`],
              ["Missions", `${rep.tasks.passed}/${rep.tasks.total}`], ["Call average", rep.roleplay.avg]].map(([k, v]) => (
              <Grid item xs={6} md={3} key={k}>
                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">{k}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>{v}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Readiness checklist</Typography>
            {rep.gate.map((g) => (
              <Stack key={g.item} direction="row" spacing={1} alignItems="center">
                {g.ok ? <CheckCircleRoundedIcon color="success" fontSize="small" /> : <RadioButtonUncheckedRoundedIcon color="disabled" fontSize="small" />}
                <Typography variant="body2">{g.item}</Typography>
              </Stack>
            ))}
            {rep.signoff ? (
              <Chip sx={{ mt: 1 }} color={rep.signoff.decision === "approved" ? "success" : "warning"}
                label={`Sign-off: ${rep.signoff.decision === "approved" ? "approved" : "needs work"} by ${rep.signoff.by}`} />
            ) : null}
          </Paper>

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Mastery by topic</Typography>
                <MasteryBars topics={rep.topicsLabelled} />
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Missions</Typography>
                <Table size="small">
                  <TableBody>
                    {rep.tasks.items.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell sx={{ pl: 0 }}>{t.order}. {t.title}</TableCell>
                        <TableCell align="right" sx={{ pr: 0 }}><StatusChip status={t.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            </Grid>
          </Grid>

          {staff ? (
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }} data-testid="report-flags">
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                Compliance Guard flags in Execution messages and remarks
              </Typography>
              {flags.length === 0 ? (
                <Typography variant="body2" color="text.secondary">None.</Typography>
              ) : flags.slice(0, 10).map((f) => (
                <Typography key={f.id} variant="body2" color={f.severity === "high" ? "error.main" : undefined}>
                  • {f.source}: “{f.quote}” - {f.why}
                </Typography>
              ))}
            </Paper>
          ) : null}

          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Practice calls</Typography>
            {rep.calls.length ? (
              <Table size="small">
                <TableHead>
                  <TableRow><TableCell>Customer</TableCell><TableCell>Score</TableCell><TableCell>Communication / Accuracy / Decisions</TableCell></TableRow>
                </TableHead>
                <TableBody>
                  {rep.calls.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>{c.persona}{c.practiceExample ? " (practice example)" : ""}</TableCell>
                      <TableCell>{c.total}</TableCell>
                      <TableCell>{c.dimensions.length ? c.dimensions.map((d) => `${d.pct}%`).join(" / ") : "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <Typography variant="body2" color="text.secondary">No scored practice calls yet.</Typography>}
          </Paper>

          {staff ? (
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Sign-off</Typography>
              {!rep.readyForSignoff ? (
                <Alert severity="info" sx={{ mb: 1 }}>Not every readiness item is met. Approving needs a note.</Alert>
              ) : null}
              <TextField size="small" fullWidth label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Button variant="contained" color="success" disabled={busy} onClick={() => signoff("approved")}>Approve</Button>
                <Button variant="outlined" color="warning" disabled={busy} onClick={() => signoff("needs_work")}>Needs more work</Button>
              </Stack>
            </Paper>
          ) : null}
        </Stack>
      ) : null}
    </StateView>
  );
};

ReportView.propTypes = {
  userName: PropTypes.string, staff: PropTypes.bool, onError: PropTypes.func.isRequired, onViewSandbox: PropTypes.func,
};
