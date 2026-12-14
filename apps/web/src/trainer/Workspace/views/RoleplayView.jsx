import CallEndRoundedIcon from "@mui/icons-material/CallEndRounded";
import HeadsetMicRoundedIcon from "@mui/icons-material/HeadsetMicRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import {
  Alert, Box, Button, Card, CardActionArea, Checkbox, Chip, FormControlLabel, Grid, IconButton, MenuItem, Paper, Radio,
  RadioGroup, Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { practiceCallService } from "../../../services/trainer/practiceCallService";
import { trainerService } from "../../../services/trainer/trainerService";
import { ChatBubble, EngineTag, PracticeLabel, ScoreBreakdown, StateView, TypingDots } from "../ui";
import { canSpeak, speak, stopSpeaking, voiceConsent } from "../voice";
import { MicButton } from "./TutorView";

export const OUTCOMES = [
  { value: "CONNECTED_INTERESTED", label: "Connected - Interested" },
  { value: "CONNECTED_NOT_INTERESTED", label: "Connected - Not Interested" },
  { value: "FOLLOW_UP", label: "Call Back / Follow Up Required" },
  { value: "RNR", label: "RNR (Ring No Response)" },
  { value: "LINE_BUSY", label: "Line Busy" },
  { value: "WRONG_NUMBER", label: "Wrong Number" },
];

const DIFFICULTY = { easy: "success", medium: "warning", hard: "error" };

const ScenarioCard = ({ p, onPick }) => (
  <Card variant="outlined" sx={{ borderRadius: 3, height: "100%" }}>
    <CardActionArea onClick={() => onPick(p)} sx={{ p: 2, height: "100%" }} data-testid={`scenario-${p.id}`}>
      <Stack direction="row" spacing={0.75} sx={{ mb: 0.75 }} useFlexGap flexWrap="wrap">
        <Chip size="small" color={DIFFICULTY[p.difficulty] || "default"} label={p.difficulty} />
        {p.practice_example ? <PracticeLabel /> : null}
      </Stack>
      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{p.name}</Typography>
      <Typography variant="body2" color="text.secondary">{p.summary}</Typography>
    </CardActionArea>
  </Card>
);

ScenarioCard.propTypes = { p: PropTypes.object.isRequired, onPick: PropTypes.func.isRequired };

/** TRAINING CLONE ONLY: customer roleplay started from the trainer (no queue lead, nothing dialled). */
export const RoleplayView = () => {
  const [personas, setPersonas] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [persona, setPersona] = useState(null);
  const [phase, setPhase] = useState("pick"); // pick | live | decide | scored
  const [session, setSession] = useState(null);
  const [turns, setTurns] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [voiceOut, setVoiceOut] = useState(true);
  const [decision, setDecision] = useState({ outcome: "", interestLevel: "WARM", followUpInFuture: false, notes: "" });
  const [result, setResult] = useState(null);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setPersonas(await practiceCallService.personas());
    } catch (err) {
      setLoadError(`Could not load the customers: ${err.message}`);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [turns, busy]);
  useEffect(() => () => stopSpeaking(), []);

  const customerSays = (reply, engine) => {
    if (!reply) return;
    setTurns((t) => [...t, { from: "customer", text: reply, engine }]);
    if (voiceOut) speak(reply);
  };

  const start = async (p) => {
    setPersona(p);
    setError("");
    setBusy(true);
    setTurns([]);
    setResult(null);
    setDecision({ outcome: "", interestLevel: "WARM", followUpInFuture: false, notes: "" });
    try {
      const s = await practiceCallService.start({ personaId: p.id, language: "en", voiceConsent: voiceConsent.get() });
      // the microphone is transcribed through the Tutor endpoint (local model), then sent as a normal turn
      setSession(s);
      setPhase("live");
      customerSays(s.reply, s.engine);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const afterTurn = (res, mine) => {
    setTurns((t) => [...t.slice(0, -1), { ...mine, flags: res.flags || [] }]);
    customerSays(res.reply, res.engine);
    if (res.ended) setPhase("decide");
  };

  const say = async (value) => {
    const words = (value || "").trim();
    if (!words || busy) return;
    setText("");
    setError("");
    const mine = { from: "me", text: words };
    setTurns((t) => [...t, mine]);
    setBusy(true);
    try {
      afterTurn(await practiceCallService.say(session.id, words), mine);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const endCall = async () => {
    setBusy(true);
    try {
      await practiceCallService.end(session.id);
      stopSpeaking();
      setPhase("decide");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const getScore = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await practiceCallService.score(session.id, decision));
      setPhase("scored");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (phase === "pick") {
    const crm = (personas || []).filter((p) => !p.practice_example);
    const practice = (personas || []).filter((p) => p.practice_example);
    return (
      <StateView loading={!personas && !loadError} error={loadError} onRetry={load} loadingText="Finding customers…">
        <Stack spacing={2} data-testid="roleplay-pick">
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>Customer Roleplay</Typography>
            <Typography variant="body2" color="text.secondary">
              Pick a customer. Talk by voice or text. When the call ends, say what you decided and get your score.
              Nothing is dialled.
            </Typography>
          </Box>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Practice examples: payments, complaints, auctions</Typography>
          <Grid container spacing={1.5}>
            {practice.map((p) => <Grid item xs={12} sm={6} md={4} key={p.id}><ScenarioCard p={p} onPick={start} /></Grid>)}
          </Grid>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Lead calls (as in Execution)</Typography>
          <Grid container spacing={1.5}>
            {crm.map((p) => <Grid item xs={12} sm={6} md={4} key={p.id}><ScenarioCard p={p} onPick={start} /></Grid>)}
          </Grid>
        </Stack>
      </StateView>
    );
  }

  return (
    <Stack spacing={1.5} sx={{ height: "100%" }} data-testid="roleplay-call">
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <HeadsetMicRoundedIcon color="secondary" />
          <Box sx={{ flex: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{persona?.name}</Typography>
              {persona?.practice_example ? <PracticeLabel /> : null}
            </Stack>
            <Typography variant="caption" color="text.secondary">Your goal: {persona?.trainee_goal}</Typography>
          </Box>
          {canSpeak() ? (
            <Tooltip title={voiceOut ? "Customer voice on" : "Customer voice off"}>
              <IconButton onClick={() => { setVoiceOut((v) => !v); stopSpeaking(); }} aria-pressed={voiceOut}
                aria-label="Customer voice">
                {voiceOut ? <VolumeUpRoundedIcon /> : <VolumeOffRoundedIcon />}
              </IconButton>
            </Tooltip>
          ) : null}
        </Stack>
      </Paper>

      {phase === "scored" && result ? (
        <Box data-testid="roleplay-score">
          <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mb: 1.5 }}>
            <Typography variant="h3" sx={{ fontWeight: 800 }}>{result.total}</Typography>
            <Typography variant="h6" color="text.secondary">/ 100</Typography>
          </Stack>
          <Typography variant="body2" sx={{ mb: 2 }}>{result.score?.summary}</Typography>
          <ScoreBreakdown score={result.score} />
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button variant="contained" onClick={() => start(persona)}>Try again</Button>
            <Button onClick={() => setPhase("pick")}>Pick another customer</Button>
          </Stack>
        </Box>
      ) : (
        <>
          <Box sx={{ flex: 1, overflowY: "auto", minHeight: 200 }} aria-live="polite">
            {turns.map((t, i) => (
              <ChatBubble key={i} from={t.from} footer={t.from === "customer" ? <EngineTag engine={t.engine} /> : (
                (t.flags || []).length ? (
                  <Stack spacing={0.5} alignItems="flex-end">
                    {t.flags.map((f) => <Chip key={f.rule + f.quote} size="small" color="error" label={f.why} sx={{ maxWidth: "100%" }} />)}
                  </Stack>
                ) : null)}>
                {t.text}
              </ChatBubble>
            ))}
            {busy && phase === "live" ? <TypingDots label="The customer is replying" /> : null}
            <div ref={endRef} />
          </Box>
          {error ? <Alert severity="error" onClose={() => setError("")}>{error}</Alert> : null}

          {phase === "live" ? (
            <Stack direction="row" spacing={1} alignItems="center" component="form"
              onSubmit={(e) => { e.preventDefault(); say(text); }}>
              <MicButton onText={say} onError={setError} disabled={busy} transcribe={trainerService.tutorTranscribe} />
              <TextField size="small" fullWidth placeholder="Type what you say to the customer…" value={text}
                onChange={(e) => setText(e.target.value)} inputProps={{ "aria-label": "What you say" }} />
              <IconButton type="submit" color="primary" disabled={busy || !text.trim()} aria-label="Say it">
                <SendRoundedIcon />
              </IconButton>
              <Button color="error" variant="outlined" startIcon={<CallEndRoundedIcon />} disabled={busy}
                onClick={endCall}>End call</Button>
            </Stack>
          ) : null}

          {phase === "decide" ? (
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }} data-testid="roleplay-decide">
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>The call has ended. What did you decide?</Typography>
              <Typography variant="caption" color="text.secondary">
                This is the same choice as the Call Outcome in the dispose dialog.
              </Typography>
              <RadioGroup value={decision.outcome} onChange={(e) => setDecision((d) => ({ ...d, outcome: e.target.value }))}
                aria-label="Call outcome">
                {OUTCOMES.map((o) => <FormControlLabel key={o.value} value={o.value} control={<Radio size="small" />} label={o.label} />)}
              </RadioGroup>
              {decision.outcome === "CONNECTED_INTERESTED" ? (
                <TextField select size="small" label="Interest level" value={decision.interestLevel} sx={{ mb: 1, minWidth: 180 }}
                  onChange={(e) => setDecision((d) => ({ ...d, interestLevel: e.target.value }))}>
                  <MenuItem value="HOT">Hot</MenuItem>
                  <MenuItem value="WARM">Warm</MenuItem>
                </TextField>
              ) : null}
              {decision.outcome === "FOLLOW_UP" ? (
                <FormControlLabel control={<Checkbox checked={decision.followUpInFuture}
                  onChange={(e) => setDecision((d) => ({ ...d, followUpInFuture: e.target.checked }))} />}
                  label="I agreed a call-back date and time in the future" />
              ) : null}
              <TextField size="small" fullWidth multiline minRows={2} label="Remark: what did the customer say?"
                value={decision.notes} onChange={(e) => setDecision((d) => ({ ...d, notes: e.target.value }))} sx={{ mt: 1 }} />
              <Button variant="contained" sx={{ mt: 1.5 }} disabled={busy || !decision.outcome} onClick={getScore}
                data-testid="roleplay-get-score">
                See my score
              </Button>
            </Paper>
          ) : null}
        </>
      )}
    </Stack>
  );
};
