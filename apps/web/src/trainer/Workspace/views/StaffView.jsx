import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import {
  Box, Button, Chip, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { CallToLessonSection } from "../../TrainerDrawer/sections/CallToLessonSection";
import { ContentSection } from "../../TrainerDrawer/sections/ContentSection";
import { StateView } from "../ui";
import { ReportView } from "./ReportView";

/** TRAINING CLONE ONLY: supervisor / admin tools: trainee reports (view, export, sign-off), content approval and
 * Call-to-Lesson. */
export const StaffView = ({ isAdmin, onError, onViewSandbox }) => {
  const [tab, setTab] = useState("trainees");
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setList(await trainerService.trainees());
    } catch (err) {
      setError(`Could not load the trainees: ${err.message}`);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <Stack spacing={1.5} data-testid="staff">
      <Tabs value={tab} onChange={(_, v) => { setTab(v); setOpen(null); }} aria-label="Staff tools">
        <Tab value="trainees" label="Trainees" />
        <Tab value="content" label="Content" />
        <Tab value="c2l" label="Call → Lesson" />
      </Tabs>
      {tab === "content" ? <ContentSection isAdmin={isAdmin} onError={onError} /> : null}
      {tab === "c2l" ? <CallToLessonSection onError={onError} /> : null}
      {tab === "trainees" && open ? (
        <>
          <Box><Button startIcon={<ArrowBackRoundedIcon />} onClick={() => { setOpen(null); load(); }}>All trainees</Button></Box>
          <ReportView staff userName={open.userName} onError={onError}
            onViewSandbox={() => onViewSandbox(open.sandbox, open.userName)} />
        </>
      ) : null}
      {tab === "trainees" && !open ? (
        <StateView loading={!list && !error} error={error} onRetry={load} empty={list && !list.length ? "No trainees yet." : ""}>
          {list ? (
            <Box sx={{ overflowX: "auto" }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Confident-but-wrong answers on risky topics are listed first. Open a trainee for the full report.
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Trainee</TableCell><TableCell>Overall</TableCell><TableCell>Missions</TableCell>
                    <TableCell>Quiz</TableCell><TableCell>Calls</TableCell><TableCell>Flags</TableCell><TableCell>Sign-off</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {list.map((t) => (
                    <TableRow key={t.userName} hover>
                      <TableCell><b>{t.name}</b><Typography variant="caption" component="div" color="text.secondary">{t.userName}</Typography></TableCell>
                      <TableCell>{t.overall}%</TableCell>
                      <TableCell>{t.tasks.passed}/{t.tasks.total}</TableCell>
                      <TableCell>{t.quizPct}%</TableCell>
                      <TableCell>{t.roleplayAvg}</TableCell>
                      <TableCell>
                        {t.riskyConfidentWrong ? <Chip size="small" color="error" label={`${t.riskyConfidentWrong} risky`} /> : null}
                        {!t.riskyConfidentWrong && t.confidentWrong ? <Chip size="small" color="warning" label={`${t.confidentWrong} sure-wrong`} /> : null}
                      </TableCell>
                      <TableCell>
                        {t.signoff ? <Chip size="small" color={t.signoff.decision === "approved" ? "success" : "warning"}
                          label={t.signoff.decision === "approved" ? "Approved" : "Needs work"} />
                          : t.readyForSignoff ? <Chip size="small" color="info" label="Ready" /> : "-"}
                      </TableCell>
                      <TableCell><Button size="small" onClick={() => setOpen(t)} data-testid={`open-report-${t.userName}`}>Report</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          ) : null}
        </StateView>
      ) : null}
    </Stack>
  );
};

StaffView.propTypes = {
  isAdmin: PropTypes.bool, onError: PropTypes.func.isRequired, onViewSandbox: PropTypes.func.isRequired,
};
