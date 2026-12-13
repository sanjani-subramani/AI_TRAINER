import {
  Alert, Box, Button, Chip, FormControl, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { Markdown } from "../../Markdown";

const OUTCOMES = [
  ["", "(not saved)"],
  ["CONNECTED_INTERESTED", "Connected - Interested"],
  ["CONNECTED_NOT_INTERESTED", "Connected - Not Interested"],
  ["RNR", "RNR (Ring No Response)"],
  ["FOLLOW_UP", "Call Back / Follow Up Required"],
  ["WRONG_NUMBER", "Wrong Number"],
  ["LINE_BUSY", "Line Busy"],
];
const DIRECTIONS = ["OUTBOUND", "INBOUND", "UNKNOWN"];
const STATUSES = ["COMPLETED", "MISSED", "BUSY", "FAILED", "REJECTED", "UNKNOWN"];

const Pick = ({ label, value, options, onChange }) => (
  <FormControl size="small" sx={{ minWidth: 150 }}>
    <InputLabel shrink>{label}</InputLabel>
    <Select label={label} value={value} displayEmpty notched onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (Array.isArray(o)
        ? <MenuItem key={o[0]} value={o[0]}>{o[1]}</MenuItem>
        : <MenuItem key={o} value={o}>{o}</MenuItem>))}
    </Select>
  </FormControl>
);

Pick.propTypes = {
  label: PropTypes.string.isRequired, value: PropTypes.string.isRequired,
  options: PropTypes.array.isRequired, onChange: PropTypes.func.isRequired,
};

/** Call-to-Lesson (staff): a masked real call -> draft lesson + draft practice customer, approved by an admin. */
export const CallToLessonSection = ({ onError }) => {
  const [title, setTitle] = useState("");
  const [transcript, setTranscript] = useState("");
  const [outcome, setOutcome] = useState("");
  const [call, setCall] = useState({ callDirection: "OUTBOUND", callStatus: "COMPLETED", startTime: "", endTime: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [note, setNote] = useState("");

  const loadDrafts = useCallback(async () => {
    try {
      setDrafts((await trainerService.callToLessonDrafts()) || []);
    } catch (err) {
      onError(err.message);
    }
  }, [onError]);

  useEffect(() => { loadDrafts(); }, [loadDrafts]);

  const transcribe = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const res = await trainerService.transcribeRecording(file);
      setTranscript(res.text);
      setNote(res.note);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const generate = async () => {
    setBusy(true);
    try {
      const callFields = Object.fromEntries(Object.entries(call).filter(([, v]) => v));
      setResult(await trainerService.callToLesson({ title, transcript, outcome, call: callFields }));
      loadDrafts();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 1.5 }}>
        Turns a real call into a <b>draft</b> lesson and a <b>draft</b> practice customer. Names, phone numbers,
        Aadhaar, PAN, emails and account numbers are masked first. Recordings are transcribed on this computer only.
        Trainees see nothing until an admin approves it in the Content tab.
      </Alert>
      <Stack spacing={1.25}>
        <TextField size="small" label="Lesson title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Pick label="Direction" value={call.callDirection} options={DIRECTIONS}
            onChange={(v) => setCall((c) => ({ ...c, callDirection: v }))} />
          <Pick label="Call status" value={call.callStatus} options={STATUSES}
            onChange={(v) => setCall((c) => ({ ...c, callStatus: v }))} />
          <Pick label="Disposition saved" value={outcome} options={OUTCOMES} onChange={setOutcome} />
        </Stack>
        <Stack direction="row" spacing={1}>
          <TextField size="small" type="datetime-local" label="Start" InputLabelProps={{ shrink: true }}
            value={call.startTime} onChange={(e) => setCall((c) => ({ ...c, startTime: e.target.value }))} />
          <TextField size="small" type="datetime-local" label="End" InputLabelProps={{ shrink: true }}
            value={call.endTime} onChange={(e) => setCall((c) => ({ ...c, endTime: e.target.value }))} />
        </Stack>
        <TextField multiline minRows={6} size="small" label="Transcript (one line each: Agent: … / Customer: …)"
          value={transcript} onChange={(e) => setTranscript(e.target.value)}
          inputProps={{ "data-testid": "c2l-transcript" }} />
        <Stack direction="row" spacing={1} alignItems="center">
          <Button component="label" variant="outlined" disabled={busy}>
            Transcribe a recording
            <input hidden type="file" accept="audio/*" onChange={(e) => transcribe(e.target.files?.[0])} />
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="contained" disabled={busy || !transcript.trim()} onClick={generate} data-testid="c2l-generate">
            Create drafts
          </Button>
        </Stack>
        {note && <Typography variant="caption" color="text.secondary">{note}</Typography>}
      </Stack>

      {result && (
        <Paper variant="outlined" sx={{ p: 1.5, mt: 2 }} data-testid="c2l-result">
          <Stack direction="row" spacing={1} sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
            <Chip size="small" color="warning" label="Draft - needs admin approval" />
            <Chip size="small" label={result.lessonPath} />
            <Chip size="small" label={result.personaPath} />
          </Stack>
          {result.flags?.length > 0 && (
            <Alert severity="warning" sx={{ mb: 1 }}>
              Compliance Guard found in the agent's lines: {result.flags.map((f) => `“${f.quote}”`).join(", ")}
            </Alert>
          )}
          <Markdown text={result.lessonMd.replace(/^---[\s\S]*?---\s*/, "").replace(/<!--[\s\S]*?-->/g, "")} />
        </Paper>
      )}

      <Typography variant="subtitle2" sx={{ mt: 2 }}>Call-to-Lesson drafts</Typography>
      {drafts.length === 0 ? (
        <Typography variant="caption" color="text.secondary">None yet.</Typography>
      ) : drafts.map((d) => (
        <Stack key={d.path} direction="row" spacing={1} alignItems="center" sx={{ py: 0.25 }}>
          <Typography variant="body2" sx={{ flexGrow: 1 }}>{d.path.split("/").pop()}</Typography>
          <Chip size="small" color={d.status === "approved" ? "success" : "default"}
            label={d.status === "approved" ? "Approved - published" : "Draft"} />
        </Stack>
      ))}
    </Box>
  );
};

CallToLessonSection.propTypes = { onError: PropTypes.func.isRequired };

export default CallToLessonSection;
