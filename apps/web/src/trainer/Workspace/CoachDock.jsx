import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import OpenInFullRoundedIcon from "@mui/icons-material/OpenInFullRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import SmartToyRoundedIcon from "@mui/icons-material/SmartToyRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import {
  Box, Chip, IconButton, LinearProgress, Paper, Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { trainerService } from "../../services/trainer/trainerService";
import { MissionCard } from "./MissionCard";
import { ChatBubble, EngineTag, PracticeLabel, QuickReplies, TypingDots, VerdictIcon } from "./ui";

const POLL_MS = 4000;

/** TRAINING CLONE ONLY: the small docked coach. It watches what the trainee does on the real CRM screens (by
 * reading their sandbox through /trainer/watch, never by changing the CRM UI), says what was right or wrong, ticks
 * the mission steps live and answers questions. Every verdict is from fixed rules. */
export const CoachDock = ({ missionId, practiceRole, route, side, onSide, onExpand, onClose, onTour, onStartMission }) => {
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState([]);
  const [mission, setMission] = useState(null);
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [text, setText] = useState("");
  const [offline, setOffline] = useState(false);
  const since = useRef(null);
  const seen = useRef(new Set());
  const endRef = useRef(null);
  const greeted = useRef(false);

  const say = useCallback((msg) => setMessages((m) => [...m.slice(-40), msg]), []);

  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    say({ from: "coach", text: missionId
      ? "I'm watching. Do the steps on the real screens; I'll tick them off and tell you what I see."
      : "I'm watching your practice data. Work in the CRM and I'll comment on what you do.", engine: "script" });
  }, [missionId, say]);

  const poll = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const res = await trainerService.watch({ since: since.current, missionId });
      setOffline(false);
      since.current = res.now;
      if (res.mission) setMission(res.mission);
      res.events.filter((e) => !seen.current.has(e.id)).forEach((e) => {
        seen.current.add(e.id);
        say({ from: "coach", event: e, text: e.text });
      });
    } catch {
      setOffline(true);
    }
  }, [missionId, say]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [messages, thinking, open]);

  const nextStep = () => {
    const step = mission?.steps?.find((s) => s.done === false);
    if (!mission) return say({ from: "coach", text: "Pick a mission in the trainer and I'll guide you step by step.", engine: "script" });
    if (mission.status === "passed") return say({ from: "coach", text: "This mission is passed. Open the trainer for the next one.", engine: "script" });
    return say({ from: "coach", text: step ? `Next: ${step.text}.` : "All steps look done. Press Check my work.", engine: "script" });
  };

  const hint = async () => {
    if (!mission) return nextStep();
    setBusy(true);
    try {
      const res = await trainerService.hint(mission.id);
      const h = res.hints?.[res.hints.length - 1];
      say({ from: "coach", text: h ? `Hint: ${h}` : "No more hints. Try Show me where, or ask me a question.", engine: "script" });
      setMission((m) => ({ ...m, ...res, steps: m.steps, progress: m.progress }));
    } catch (err) {
      say({ from: "coach", text: err.message, engine: "script" });
    } finally {
      setBusy(false);
    }
  };

  const check = async (id, answer) => {
    setBusy(true);
    try {
      const res = await trainerService.checkTask(id, answer);
      const fresh = await trainerService.mission(id);
      setMission(fresh);
      say({ from: "coach", engine: "script", event: { verdict: res.passed ? "good" : "bad" },
        text: res.passed ? "Mission passed! Well done." : `Not yet: ${(res.feedback || []).filter((f) => !f.ok).map((f) => f.text).join("; ")}` });
      return res;
    } catch (err) {
      say({ from: "coach", text: err.message, engine: "script" });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const ask = async (q) => {
    const question = (q || "").trim();
    if (!question) return;
    setText("");
    say({ from: "me", text: question });
    setThinking(true);
    try {
      const res = await trainerService.tutorAsk(question, [], route);
      say({ from: "coach", text: res.answer, engine: res.engine, practiceExample: res.practiceExample });
    } catch (err) {
      say({ from: "coach", text: `I couldn't answer just now: ${err.message}`, engine: "script" });
    } finally {
      setThinking(false);
    }
  };

  const quick = [
    { label: "What's next?", run: nextStep },
    { label: "Give me a hint", run: hint },
    ...(mission?.tour && onTour ? [{ label: "Show me where", run: () => onTour(mission.tour) }] : []),
  ];

  return (
    <Paper elevation={8} role="complementary" aria-label="AI Trainer coach" data-testid="coach-dock"
      sx={{ position: "fixed", bottom: 16, [side === "left" ? "left" : "right"]: 16, zIndex: 1250,
        width: { xs: "calc(100vw - 32px)", sm: 350 }, maxHeight: open ? "min(560px, calc(100vh - 150px))" : "auto",
        display: "flex", flexDirection: "column", borderRadius: 3, overflow: "hidden" }}>
      <Stack direction="row" alignItems="center" spacing={1}
        sx={{ px: 1.5, py: 1, bgcolor: "primary.main", color: "primary.contrastText" }}>
        <VisibilityRoundedIcon fontSize="small" />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>Coach is watching</Typography>
          <Typography variant="caption" noWrap component="div" sx={{ opacity: 0.85 }}>
            {mission ? `Mission ${mission.order}: ${mission.title}` : `Practising as ${practiceRole || "Telecaller"}`}
          </Typography>
        </Box>
        <Tooltip title={`Move to the ${side === "left" ? "right" : "left"}`}>
          <IconButton size="small" color="inherit" onClick={onSide} aria-label="Move the coach to the other side"><SwapHorizRoundedIcon fontSize="small" /></IconButton>
        </Tooltip>
        <Tooltip title={open ? "Minimise" : "Show"}>
          <IconButton size="small" color="inherit" onClick={() => setOpen((o) => !o)} aria-expanded={open}
            aria-label={open ? "Minimise the coach" : "Show the coach"}>
            {open ? <ExpandMoreRoundedIcon fontSize="small" /> : <ExpandLessRoundedIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
        <Tooltip title="Open the full trainer">
          <IconButton size="small" color="inherit" onClick={onExpand} aria-label="Open the full trainer" data-testid="coach-expand">
            <OpenInFullRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Stop coaching">
          <IconButton size="small" color="inherit" onClick={onClose} aria-label="Stop coaching"><CloseRoundedIcon fontSize="small" /></IconButton>
        </Tooltip>
      </Stack>
      {mission && !open ? <LinearProgress variant="determinate" value={mission.progress || 0} color="success" /> : null}
      {open ? (
        <>
          <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, pt: 1, minHeight: 120 }} aria-live="polite">
            {mission ? (
              <MissionCard compact mission={mission} practiceRole={practiceRole} busy={busy}
                onStart={onStartMission} onCheck={check} onHint={hint} />
            ) : null}
            {offline ? <Chip size="small" color="warning" label="Can't reach the trainer. Retrying…" sx={{ mt: 1 }} /> : null}
            {messages.map((m, i) => (
              <ChatBubble key={i} from={m.from} footer={m.from === "coach" ? (
                <Stack direction="row" spacing={0.5} alignItems="center">
                  {m.event ? <VerdictIcon verdict={m.event.verdict} /> : null}
                  {m.engine ? <EngineTag engine={m.engine} /> : <EngineTag engine="rules" />}
                  {m.practiceExample ? <PracticeLabel /> : null}
                </Stack>
              ) : null}>
                {m.text}
                {m.event?.tip ? <Typography variant="caption" component="div" sx={{ mt: 0.5, opacity: 0.8 }}>{m.event.tip}</Typography> : null}
              </ChatBubble>
            ))}
            {thinking ? <TypingDots /> : null}
            <div ref={endRef} />
          </Box>
          <Box sx={{ px: 1.5, pb: 1.25, borderTop: 1, borderColor: "divider" }}>
            <QuickReplies options={quick} onPick={(o) => o.run()} disabled={busy} />
            <Stack direction="row" spacing={0.5} component="form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
              <SmartToyRoundedIcon color="disabled" sx={{ mt: 1 }} aria-hidden />
              <TextField size="small" fullWidth placeholder="Ask the coach…" value={text} onChange={(e) => setText(e.target.value)}
                inputProps={{ "aria-label": "Ask the coach", maxLength: 500 }} />
              <IconButton type="submit" color="primary" disabled={!text.trim() || thinking} aria-label="Send to the coach">
                <SendRoundedIcon />
              </IconButton>
            </Stack>
          </Box>
        </>
      ) : null}
    </Paper>
  );
};

CoachDock.propTypes = {
  missionId: PropTypes.string,
  practiceRole: PropTypes.string,
  route: PropTypes.string,
  side: PropTypes.oneOf(["left", "right"]),
  onSide: PropTypes.func.isRequired,
  onExpand: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  onTour: PropTypes.func,
  onStartMission: PropTypes.func.isRequired,
};
