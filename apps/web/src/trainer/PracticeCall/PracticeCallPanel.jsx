import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { practiceCallService } from "../../services/trainer/practiceCallService";
import { ScoreBreakdown } from "../Workspace/ui";

// TRAINING CLONE ONLY: voice practice call with an AI customer, shown inside the real Execution page.
// The call is simulated (nothing is dialled). After the call the trainee uses the real Dispose dialog; the score then
// checks that the saved disposition matches what happened on the call.

const LANGUAGES = [
  { value: "en", label: "English", speech: "en-IN" },
  { value: "ta", label: "Tamil (draft lines)", speech: "ta-IN" },
  { value: "hi", label: "Hindi (draft lines)", speech: "hi-IN" },
];

const speechLang = (lang) => LANGUAGES.find((l) => l.value === lang)?.speech || "en-IN";

const browserRecognition = () =>
  (typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

const speak = (text, lang) => {
  if (typeof window === "undefined" || !window.speechSynthesis || !text) return;
  const u = new window.SpeechSynthesisUtterance(text);
  u.lang = speechLang(lang);
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
};

const Bubble = ({ turn }) => {
  const agent = turn.role === "agent";
  return (
    <Box sx={{ display: "flex", justifyContent: agent ? "flex-end" : "flex-start" }}>
      <Box
        sx={{
          maxWidth: "80%",
          px: 1.5,
          py: 1,
          borderRadius: 2,
          bgcolor: agent ? "#FFF1EA" : "#F3F4F6",
          border: agent ? "1px solid #FFD2BD" : "1px solid #E5E7EB",
        }}
      >
        <Typography variant="caption" color="text.secondary">
          {agent ? "You" : "Customer (AI)"}
        </Typography>
        <Typography variant="body2">{turn.text}</Typography>
      </Box>
    </Box>
  );
};

Bubble.propTypes = { turn: PropTypes.shape({ role: PropTypes.string, text: PropTypes.string }).isRequired };

export const ScoreCard = ({ result, onAgain }) => (
  <Stack spacing={1.5} data-testid="practice-score">
    <Stack direction="row" spacing={1} alignItems="center">
      <Typography variant="h6">Score {result.total}/100</Typography>
      {result.disposition?.outcome ? (
        <Chip size="small" label={`Saved disposition: ${result.disposition.outcome}`} />
      ) : (
        <Chip size="small" color="warning" label="No disposition saved yet" />
      )}
    </Stack>
    <Typography variant="body2">{result.score?.summary}</Typography>
    <ScoreBreakdown score={result.score} />
    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Detailed rubric</Typography>
    {(result.score?.criteria || []).map((c) => (
      <Box key={c.key}>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2" fontWeight={600}>{c.label}</Typography>
          <Typography variant="body2">{c.score}/{c.max}</Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={(100 * c.score) / c.max}
          color={c.score === c.max ? "success" : c.score >= c.max / 2 ? "warning" : "error"}
          sx={{ height: 6, borderRadius: 3, my: 0.5 }}
        />
        <Typography variant="caption" color="text.secondary">{c.feedback}</Typography>
      </Box>
    ))}
    {result.replyTimes?.count ? (
      <Typography variant="caption" color="text.secondary">
        AI customer reply time (measured): average {(result.replyTimes.avgMs / 1000).toFixed(1)} s, slowest{" "}
        {(result.replyTimes.maxMs / 1000).toFixed(1)} s over {result.replyTimes.count} replies.
      </Typography>
    ) : null}
    <Stack direction="row" spacing={1}>
      <Button variant="outlined" onClick={onAgain}>Practise again</Button>
    </Stack>
  </Stack>
);

ScoreCard.propTypes = {
  result: PropTypes.shape({
    total: PropTypes.number,
    disposition: PropTypes.object,
    score: PropTypes.object,
    replyTimes: PropTypes.object,
  }).isRequired,
  onAgain: PropTypes.func.isRequired,
};

export const PracticeCallPanel = ({ lead, onStartCall, onEndCall }) => {
  const [phase, setPhase] = useState("idle"); // idle | setup | live | ended | scored
  const [personas, setPersonas] = useState([]);
  const [speech, setSpeech] = useState(null);
  const [personaId, setPersonaId] = useState("interested");
  const [language, setLanguage] = useState("en");
  const [consent, setConsent] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  const [session, setSession] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [flags, setFlags] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastReplyMs, setLastReplyMs] = useState(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const recognitionRef = useRef(null);
  const recorderRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [transcript]);

  const openSetup = async () => {
    setError("");
    try {
      const [list, options] = await Promise.all([practiceCallService.personas(), practiceCallService.speech()]);
      setPersonas(list || []);
      setSpeech(options || null);
      setPhase("setup");
    } catch (e) {
      setError(e.message);
    }
  };

  const applyReply = (res) => {
    setSession(res);
    setTranscript(res.transcript || []);
    setLastReplyMs(res.replyMs ?? null);
    if (res.flags?.length) setFlags((f) => [...f, ...res.flags]);
    if (readAloud && res.reply) speak(res.reply, language);
    if (res.ended) {
      setPhase("ended");
      onEndCall?.();
    }
  };

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      const record = lead ? await onStartCall?.(lead) : null;
      const res = await practiceCallService.start({
        personaId,
        language,
        campaignId: lead?.campaignId,
        leadId: lead?.leadId,
        callRecordId: record?.id,
        voiceConsent: consent,
      });
      setFlags([]);
      setResult(null);
      setPhase("live");
      applyReply(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const send = async (words) => {
    const said = (words ?? text).trim();
    if (!said || !session) return;
    setBusy(true);
    setError("");
    try {
      const res = await practiceCallService.say(session.id, said);
      setText("");
      applyReply(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const sendAudio = async (blob) => {
    setBusy(true);
    try {
      applyReply(await practiceCallService.sayAudio(session.id, blob));
    } catch (e) {
      setError(`${e.message} You can type instead.`);
    } finally {
      setBusy(false);
    }
  };

  // Push-to-talk: hold the button while speaking.
  const talkStart = async () => {
    if (!consent || busy || listening) return;
    setError("");
    if (speech?.serverStt && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [];
        const rec = new MediaRecorder(stream);
        rec.ondataavailable = (ev) => chunks.push(ev.data);
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          sendAudio(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
        };
        recorderRef.current = rec;
        rec.start();
        setListening(true);
      } catch (e) {
        setError(`Microphone not available (${e.message}). Type instead.`);
      }
      return;
    }
    const Recognition = browserRecognition();
    if (!Recognition) {
      setError("This browser has no speech recognition. Type your words instead.");
      return;
    }
    const r = new Recognition();
    r.lang = speechLang(language);
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      const heard = ev.results?.[0]?.[0]?.transcript || "";
      setText(heard);
      if (heard) send(heard);
    };
    r.onerror = (ev) => setError(`Speech not recognised (${ev.error}). Type instead.`);
    r.onend = () => setListening(false);
    recognitionRef.current = r;
    r.start();
    setListening(true);
  };

  const talkStop = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") recorderRef.current.stop();
    recorderRef.current = null;
    recognitionRef.current?.stop?.();
    setListening(false);
  };

  const endCall = async () => {
    if (!session) return;
    setBusy(true);
    try {
      await practiceCallService.end(session.id);
      setPhase("ended");
      await onEndCall?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const seeScore = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await practiceCallService.score(session.id));
      setPhase("scored");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setPhase("idle");
    setSession(null);
    setTranscript([]);
    setFlags([]);
    setResult(null);
  };

  const persona = personas.find((p) => p.id === personaId);

  return (
    <Paper variant="outlined" sx={{ p: 2, borderColor: "#FFD2BD" }} data-tour="practice-call">
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: phase === "idle" ? 0 : 1.5 }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ flexGrow: 1 }}>
          Practice call with an AI customer
        </Typography>
        <Chip size="small" label="AI Trainer · simulated" />
        {phase === "idle" && (
          <Button
            variant="contained"
            onClick={openSetup}
            disabled={!lead}
            data-testid="practice-call-start"
            sx={{ bgcolor: "#FF4A00", "&:hover": { bgcolor: "#E04200" }, textTransform: "none" }}
          >
            Start practice call
          </Button>
        )}
      </Stack>
      {phase === "idle" && !lead && (
        <Typography variant="caption" color="text.secondary">Pick a lead in your queue first.</Typography>
      )}

      {(phase === "live" || phase === "ended") && (
        <Stack spacing={1}>
          <Typography variant="caption" color="text.secondary">
            {persona?.name} · {LANGUAGES.find((l) => l.value === language)?.label} · goal: {persona?.trainee_goal}
          </Typography>
          <Box sx={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 1 }}
            data-testid="practice-transcript">
            {transcript.map((t, i) => <Bubble key={`${t.role}-${i}`} turn={t} />)}
            <div ref={endRef} />
          </Box>
          {flags.length > 0 && (
            <Alert severity="warning" data-testid="practice-flags">
              Compliance Guard: {flags.map((f) => `“${f.quote}” - ${f.why}`).join("; ")}
            </Alert>
          )}
          {lastReplyMs != null && (
            <Typography variant="caption" color="text.secondary">
              Last customer reply took {(lastReplyMs / 1000).toFixed(1)} s (measured).
            </Typography>
          )}
        </Stack>
      )}

      {phase === "live" && (
        <Stack spacing={1} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={1}>
            <TextField
              size="small"
              fullWidth
              placeholder="Type what you would say…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              disabled={busy}
              inputProps={{ "data-testid": "practice-input" }}
            />
            <Button variant="contained" onClick={() => send()} disabled={busy || !text.trim()} data-testid="practice-send">
              Send
            </Button>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Button
              variant={listening ? "contained" : "outlined"}
              color={listening ? "error" : "primary"}
              disabled={!consent || busy}
              onPointerDown={talkStart}
              onPointerUp={talkStop}
              onPointerLeave={() => listening && talkStop()}
            >
              {listening ? "Listening… release to send" : "Hold to talk"}
            </Button>
            <FormControlLabel
              control={<Switch size="small" checked={readAloud} onChange={(e) => setReadAloud(e.target.checked)} />}
              label="Read customer replies aloud"
            />
            <Box sx={{ flexGrow: 1 }} />
            <Button color="error" variant="outlined" onClick={endCall} disabled={busy} data-testid="practice-end">
              End call
            </Button>
          </Stack>
          {!consent && (
            <Typography variant="caption" color="text.secondary">
              Microphone is off because you did not give voice consent. Typing works the same.
            </Typography>
          )}
          {busy && <LinearProgress />}
        </Stack>
      )}

      {phase === "ended" && (
        <Stack spacing={1} sx={{ mt: 1 }}>
          <Alert severity="info" data-testid="practice-ended">
            Call ended. Now click <b>Dispose</b> above and save what happened, exactly as on a real call. Then press
            See my score - the score checks that your disposition matches the call.
          </Alert>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={seeScore} disabled={busy} data-testid="practice-score-button">
              See my score
            </Button>
            <Button onClick={reset}>Discard</Button>
          </Stack>
        </Stack>
      )}

      {phase === "scored" && result && (
        <Box sx={{ mt: 1 }}>
          <ScoreCard result={result} onAgain={reset} />
          <Button size="small" sx={{ mt: 1 }} onClick={seeScore} disabled={busy}>
            Re-check after fixing the disposition
          </Button>
        </Box>
      )}

      {error && (
        <Alert severity="error" onClose={() => setError("")} sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}

      <Dialog open={phase === "setup"} onClose={() => setPhase("idle")} maxWidth="sm" fullWidth>
        <DialogTitle>Start a practice call</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ mb: 1 }}>
            You will call <b>{lead?.customerName || "the selected lead"}</b>. An AI customer answers. Nothing is
            dialled; this is practice data.
          </Typography>
          <Typography variant="subtitle2" sx={{ mt: 1 }}>Customer type</Typography>
          <RadioGroup value={personaId} onChange={(e) => setPersonaId(e.target.value)}>
            {personas.map((p) => (
              <FormControlLabel
                key={p.id}
                value={p.id}
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2" component="span" fontWeight={600} sx={{ display: "block" }}>
                      {p.name} <Chip size="small" label={p.difficulty} sx={{ ml: 0.5, height: 18 }} />
                    </Typography>
                    <Typography variant="caption" color="text.secondary">{p.summary}</Typography>
                  </Box>
                }
                sx={{ alignItems: "flex-start", mb: 0.5 }}
              />
            ))}
          </RadioGroup>
          <FormControl size="small" sx={{ mt: 1, minWidth: 220 }}>
            <InputLabel id="practice-lang">Language</InputLabel>
            <Select labelId="practice-lang" label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <MenuItem key={l.value} value={l.value}>{l.label}</MenuItem>)}
            </Select>
          </FormControl>
          <Alert severity="info" sx={{ mt: 2 }}>
            <FormControlLabel
              control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />}
              label={
                speech?.serverStt
                  ? "I agree to use my microphone. My voice is turned into text on this computer and is not stored."
                  : "I agree to use my microphone. My voice is turned into text by this browser's speech service (it may be online). The training app does not store audio."
              }
            />
            <Typography variant="caption" display="block">
              Optional. Without consent you type your words instead.
            </Typography>
          </Alert>
          {speech && !speech.aiOnline && (
            <Alert severity="warning" sx={{ mt: 1 }}>The AI service is not running, so the call cannot start.</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPhase("idle")}>Cancel</Button>
          <Button variant="contained" onClick={start} disabled={busy || !personaId} data-testid="practice-begin">
            Start call
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

PracticeCallPanel.propTypes = {
  lead: PropTypes.shape({
    campaignId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    leadId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    customerName: PropTypes.string,
  }),
  onStartCall: PropTypes.func,
  onEndCall: PropTypes.func,
};

export default PracticeCallPanel;
