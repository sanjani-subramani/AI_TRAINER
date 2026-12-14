import MicRoundedIcon from "@mui/icons-material/MicRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Tooltip,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { Markdown } from "../../Markdown";
import { ChatBubble, EngineTag, PracticeLabel, QuickReplies, TypingDots } from "../ui";
import { WordingCheck } from "../../TrainerDrawer/sections/WordingCheck";
import { canRecord, canSpeak, speak, stopSpeaking, useRecorder, voiceConsent } from "../voice";

/** "Lesson title › section" -> "Lesson title" */
export const sourceTitle = (title = "") => title.split(" › ")[0];
export const uniqueSources = (sources = []) => [...new Set(sources.map((s) => sourceTitle(s.title)))];

const STARTERS = [
  "How do I dispose a lead as RNR?",
  "What happens when a lead moves to Un-allocated?",
  "How do I handle an overdue member?",
  "Can I promise someone will win the auction?",
];

/** Asks once before the microphone is used. */
export const VoiceConsentDialog = ({ open, onAnswer }) => (
  <Dialog open={open} onClose={() => onAnswer(false)} aria-labelledby="voice-consent-title">
    <DialogTitle id="voice-consent-title">Use your microphone?</DialogTitle>
    <DialogContent>
      <Typography variant="body2">
        Your voice is recorded only while the microphone button is on. It is turned into text by the speech model on
        this computer, then thrown away. Nothing is stored or sent online. You can always type instead.
      </Typography>
    </DialogContent>
    <DialogActions>
      <Button onClick={() => onAnswer(false)}>No, I'll type</Button>
      <Button variant="contained" onClick={() => onAnswer(true)}>Yes, use my voice</Button>
    </DialogActions>
  </Dialog>
);

VoiceConsentDialog.propTypes = { open: PropTypes.bool.isRequired, onAnswer: PropTypes.func.isRequired };

/** Push-to-talk button: click to talk, click again to stop. The clip becomes text on this computer. */
export const MicButton = ({ onText, onError, disabled, transcribe }) => {
  const [askConsent, setAskConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const onClip = useCallback(async (blob) => {
    setBusy(true);
    try {
      const res = await transcribe(blob);
      onText(res.text);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }, [onError, onText, transcribe]);
  const { recording, error, toggle } = useRecorder(onClip);

  useEffect(() => { if (error) onError(error); }, [error, onError]);

  const press = () => {
    if (!voiceConsent.get()) {
      setAskConsent(true);
      return;
    }
    toggle();
  };

  if (!canRecord()) {
    return (
      <Tooltip title="This browser cannot record. Type instead.">
        <span><IconButton disabled aria-label="Microphone not available"><MicRoundedIcon /></IconButton></span>
      </Tooltip>
    );
  }
  return (
    <>
      <Tooltip title={recording ? "Stop and send" : "Click, speak, click again"}>
        <span>
          <IconButton onClick={press} disabled={disabled || busy} color={recording ? "error" : "primary"}
            aria-label={recording ? "Stop recording" : "Speak your question"} aria-pressed={recording}
            sx={recording ? { bgcolor: "#fdecea" } : undefined}>
            {recording ? <StopRoundedIcon /> : <MicRoundedIcon />}
          </IconButton>
        </span>
      </Tooltip>
      <VoiceConsentDialog open={askConsent} onAnswer={(yes) => {
        setAskConsent(false);
        voiceConsent.set(yes);
        if (yes) toggle();
      }} />
    </>
  );
};

MicButton.propTypes = {
  onText: PropTypes.func.isRequired, onError: PropTypes.func.isRequired, disabled: PropTypes.bool,
  transcribe: PropTypes.func.isRequired,
};

/** TRAINING CLONE ONLY: the AI Voice Tutor. Short answers from approved or practice-example lessons, with sources. */
export const TutorView = ({ route, compact = false }) => {
  const [messages, setMessages] = useState([{ from: "coach", text: "Hi! Ask me anything about the CRM or calls. I answer only from the training lessons and tell you when I don't know.", engine: "script" }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [voiceOut, setVoiceOut] = useState(false);
  const [showWording, setShowWording] = useState(false);
  const [wordingError, setWordingError] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [messages, busy]);
  useEffect(() => () => stopSpeaking(), []);

  const ask = useCallback(async (q) => {
    const question = (q || "").trim();
    if (!question || busy) return;
    setError("");
    setText("");
    const history = messages.filter((m) => m.question).map((m) => ({ question: m.question })).slice(-3);
    setMessages((m) => [...m, { from: "me", text: question }]);
    setBusy(true);
    try {
      const res = await trainerService.tutorAsk(question, history, route);
      setMessages((m) => [...m, { from: "coach", text: res.answer, question, ...res }]);
      if (voiceOut) speak(res.answer);
    } catch (err) {
      setMessages((m) => [...m, { from: "coach", text: "Sorry, I couldn't answer that just now.", failed: true }]);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }, [busy, messages, route, voiceOut]);

  const last = [...messages].reverse().find((m) => m.from === "coach");
  const asked = new Set(messages.filter((m) => m.from === "me").map((m) => (m.text || "").trim().toLowerCase()));
  const suggestions = (last?.suggestions?.length ? last.suggestions : STARTERS)
    .filter((o) => !asked.has(o.trim().toLowerCase()));

  return (
    <Stack sx={{ height: "100%", minHeight: compact ? 0 : 420 }} data-testid="tutor">
      {!compact ? (
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>AI Voice Tutor</Typography>
            <Typography variant="body2" color="text.secondary">
              CRM operations plus practice examples on collections, auctions and payments.
            </Typography>
          </Box>
          <Button size="small" variant={showWording ? "contained" : "text"} onClick={() => setShowWording((v) => !v)}
            aria-pressed={showWording} data-testid="tutor-wording-toggle">
            Check my wording
          </Button>
          {canSpeak() ? (
            <Tooltip title={voiceOut ? "Stop reading answers aloud" : "Read answers aloud"}>
              <IconButton onClick={() => { setVoiceOut((v) => !v); stopSpeaking(); }} aria-pressed={voiceOut}
                aria-label="Read answers aloud" color={voiceOut ? "primary" : "default"}>
                {voiceOut ? <VolumeUpRoundedIcon /> : <VolumeOffRoundedIcon />}
              </IconButton>
            </Tooltip>
          ) : null}
        </Stack>
      ) : null}

      {showWording && !compact ? (
        <Box sx={{ mb: 1, "& > div": { mt: 0 } }}><WordingCheck onError={setWordingError} />
          {wordingError ? <Typography variant="caption" color="error">{wordingError}</Typography> : null}
        </Box>
      ) : null}
      <Box sx={{ flex: 1, overflowY: "auto", pr: 0.5 }} aria-live="polite">
        {messages.map((m, i) => (
          <ChatBubble key={i} from={m.from} testId={m.from === "coach" && i > 0 ? "tutor-answer" : undefined}
            footer={m.from === "coach" && i > 0 && !m.failed ? (
              <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" alignItems="center">
                <EngineTag engine={m.engine} />
                {m.practiceExample ? <PracticeLabel /> : null}
                {m.followUp ? <Chip size="small" variant="outlined" label="Follow-up" sx={{ height: 20, fontSize: 11 }} /> : null}
                {uniqueSources(m.sources).map((title) => (
                  <Chip key={title} size="small" label={`Source: ${title}`} sx={{ height: 20, fontSize: 11 }} />
                ))}
                {canSpeak() ? (
                  <Button size="small" sx={{ minWidth: 0, py: 0 }} onClick={() => speak(m.text)}
                    aria-label="Read this answer aloud">Listen</Button>
                ) : null}
              </Stack>
            ) : null}>
            {m.from === "coach" && i > 0 ? <Markdown text={m.text} /> : m.text}
            {m.pendingApproval ? (
              <Typography variant="caption" component="div" sx={{ mt: 0.5, color: "text.secondary" }}>
                A lesson on this (“{m.pendingApproval.title}”) is waiting for an admin to approve it.
              </Typography>
            ) : null}
          </ChatBubble>
        ))}
        {busy ? <TypingDots /> : null}
        <div ref={endRef} />
      </Box>

      {error ? <Alert severity="error" onClose={() => setError("")} sx={{ my: 1 }}>{error}</Alert> : null}
      <QuickReplies options={suggestions.slice(0, compact ? 2 : 4)} onPick={(o) => ask(o)} disabled={busy} />
      <Stack direction="row" spacing={1} alignItems="center" component="form"
        onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <MicButton onText={(t) => ask(t)} onError={setError} disabled={busy} transcribe={trainerService.tutorTranscribe} />
        <TextField size="small" fullWidth placeholder="Type a question…" value={text}
          onChange={(e) => setText(e.target.value)} inputProps={{ "aria-label": "Your question", maxLength: 500 }} />
        <IconButton type="submit" color="primary" disabled={busy || !text.trim()} aria-label="Send question">
          <SendRoundedIcon />
        </IconButton>
      </Stack>
    </Stack>
  );
};

TutorView.propTypes = { route: PropTypes.string, compact: PropTypes.bool };
