import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import InfoRoundedIcon from "@mui/icons-material/InfoRounded";
import SmartToyRoundedIcon from "@mui/icons-material/SmartToyRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import {
  Alert, Avatar, Box, Button, Chip, CircularProgress, LinearProgress, Paper, Stack, Tooltip, Typography,
} from "@mui/material";
import { keyframes } from "@mui/system";
import PropTypes from "prop-types";

// TRAINING CLONE ONLY: small building blocks of the AI Trainer workspace and coach.

/** One chat message. `from`: "coach" | "me" | "customer". */
export const ChatBubble = ({ from, children, footer, testId }) => {
  const mine = from === "me";
  return (
    <Stack direction="row" spacing={1} justifyContent={mine ? "flex-end" : "flex-start"} sx={{ my: 0.75 }}
      data-testid={testId}>
      {!mine ? (
        <Avatar sx={{ width: 28, height: 28, bgcolor: from === "customer" ? "secondary.main" : "primary.main" }}
          aria-hidden>
          <SmartToyRoundedIcon sx={{ fontSize: 17 }} />
        </Avatar>
      ) : null}
      <Box sx={{ maxWidth: "82%" }}>
        <Paper elevation={0} sx={{
          px: 1.5, py: 1, borderRadius: 2.5,
          borderTopLeftRadius: mine ? 10 : 2, borderTopRightRadius: mine ? 2 : 10,
          bgcolor: mine ? "primary.main" : from === "customer" ? "#fff4ec" : "grey.100",
          color: mine ? "primary.contrastText" : "text.primary",
        }}>
          <Typography variant="body2" component="div" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
            {children}
          </Typography>
        </Paper>
        {footer ? <Box sx={{ mt: 0.4, textAlign: mine ? "right" : "left" }}>{footer}</Box> : null}
      </Box>
    </Stack>
  );
};

ChatBubble.propTypes = {
  from: PropTypes.oneOf(["coach", "me", "customer"]).isRequired,
  children: PropTypes.node,
  footer: PropTypes.node,
  testId: PropTypes.string,
};

const bounce = keyframes`0%, 80%, 100% { transform: scale(0.6); opacity: .4 } 40% { transform: scale(1); opacity: 1 }`;

/** "…" while the coach or the customer is replying. */
export const TypingDots = ({ label = "The trainer is typing" }) => (
  <Stack direction="row" spacing={1} alignItems="center" sx={{ my: 0.75 }} role="status" aria-label={label}>
    <Avatar sx={{ width: 28, height: 28, bgcolor: "primary.main" }} aria-hidden>
      <SmartToyRoundedIcon sx={{ fontSize: 17 }} />
    </Avatar>
    <Paper elevation={0} sx={{ px: 1.5, py: 1.2, borderRadius: 2.5, bgcolor: "grey.100", display: "flex", gap: 0.5 }}>
      {[0, 1, 2].map((i) => (
        <Box key={i} sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "text.secondary",
          animation: `${bounce} 1.2s ${i * 0.15}s infinite ease-in-out` }} />
      ))}
    </Paper>
  </Stack>
);

TypingDots.propTypes = { label: PropTypes.string };

/** Tappable suggested replies. */
export const QuickReplies = ({ options, onPick, disabled }) => (
  <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ my: 1 }}>
    {options.map((o) => (
      <Chip key={o.label || o} label={o.label || o} onClick={disabled ? undefined : () => onPick(o)}
        color="primary" variant="outlined" clickable={!disabled} disabled={disabled}
        sx={{ fontWeight: 600, bgcolor: "background.paper" }} />
    ))}
  </Stack>
);

QuickReplies.propTypes = {
  options: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.object])).isRequired,
  onPick: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

/** Says honestly where a reply came from: the local AI model, or fixed text / rules. */
export const EngineTag = ({ engine }) => {
  const ai = engine === "llm";
  return (
    <Tooltip title={ai ? "Worded by the small AI model on this computer, from approved text only"
      : "Fixed wording from the lesson or the scenario script (no AI model used)"}>
      <Chip size="small" variant="outlined" icon={ai ? <AutoAwesomeRoundedIcon /> : undefined}
        label={ai ? "AI-worded" : "Scripted"} sx={{ height: 20, fontSize: 11 }} />
    </Tooltip>
  );
};

EngineTag.propTypes = { engine: PropTypes.string };

export const PRACTICE_LABEL = "Practice example - needs confirmation";

export const PracticeLabel = ({ size = "small" }) => (
  <Chip size={size} color="warning" label={PRACTICE_LABEL}
    sx={{ fontWeight: 600, height: "auto", maxWidth: "100%", "& .MuiChip-label": { whiteSpace: "normal", py: 0.25 } }} />
);

PracticeLabel.propTypes = { size: PropTypes.string };

/** Loading / error / empty states in plain English. */
export const StateView = ({ loading, error, empty, onRetry, children, loadingText = "Loading…" }) => {
  if (loading) {
    return (
      <Stack alignItems="center" spacing={1.5} sx={{ py: 6 }} role="status">
        <CircularProgress size={28} />
        <Typography variant="body2" color="text.secondary">{loadingText}</Typography>
      </Stack>
    );
  }
  if (error) {
    return (
      <Alert severity="error" sx={{ my: 2 }} action={onRetry ? <Button color="inherit" size="small" onClick={onRetry}>Try again</Button> : null}>
        {error}
      </Alert>
    );
  }
  if (empty) {
    return <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>{empty}</Typography>;
  }
  return children;
};

StateView.propTypes = {
  loading: PropTypes.bool, error: PropTypes.string, empty: PropTypes.string, onRetry: PropTypes.func,
  children: PropTypes.node, loadingText: PropTypes.string,
};

export const masteryColor = (pct) => (pct >= 75 ? "success" : pct >= 40 ? "warning" : "error");

/** Mastery per topic as bars. */
export const MasteryBars = ({ topics, limit }) => {
  // Real CRM topics first; made-up practice topics after them (stable sort keeps the server order otherwise).
  const sorted = [...topics].sort((a, b) => Number(Boolean(a.practice)) - Number(Boolean(b.practice)));
  const list = limit ? sorted.slice(0, limit) : sorted;
  if (!list.length) return <Typography variant="body2" color="text.secondary">No topics yet.</Typography>;
  return (
    <Stack spacing={1}>
      {list.map((t) => {
        const pct = t.pct ?? t.mastery ?? 0;
        return (
          <Box key={t.topic}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t.label}
                {t.practice ? <Typography component="span" variant="caption" color="warning.dark"> · practice example</Typography> : null}
                {t.risky ? <Typography component="span" variant="caption" color="error.main"> · compliance</Typography> : null}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t.answered ? `${pct}%` : "not tested"}
              </Typography>
            </Stack>
            <LinearProgress variant="determinate" value={t.answered ? pct : 0} color={masteryColor(pct)}
              aria-label={`${t.label} mastery ${t.answered ? `${pct}%` : "not tested"}`}
              sx={{ height: 8, borderRadius: 4, bgcolor: "grey.200" }} />
          </Box>
        );
      })}
    </Stack>
  );
};

MasteryBars.propTypes = { topics: PropTypes.array.isRequired, limit: PropTypes.number };

export const VerdictIcon = ({ verdict }) => {
  if (verdict === "good") return <CheckCircleRoundedIcon color="success" fontSize="small" titleAccess="Right" />;
  if (verdict === "bad") return <ErrorRoundedIcon color="error" fontSize="small" titleAccess="Wrong" />;
  if (verdict === "warn") return <WarningAmberRoundedIcon color="warning" fontSize="small" titleAccess="Check this" />;
  return <InfoRoundedIcon color="info" fontSize="small" titleAccess="Noted" />;
};

VerdictIcon.propTypes = { verdict: PropTypes.string };

/** Practice-call score: three headline dimensions plus concrete "say this instead" examples. */
export const ScoreBreakdown = ({ score }) => {
  if (!score?.dimensions) return null;
  return (
    <Stack spacing={2} data-testid="score-breakdown">
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        {score.dimensions.map((d) => (
          <Paper key={d.key} variant="outlined" sx={{ p: 1.5, flex: 1, borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
              {d.label}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{d.pct}%</Typography>
            <LinearProgress variant="determinate" value={d.pct} color={masteryColor(d.pct)}
              sx={{ height: 6, borderRadius: 3, my: 0.75 }} aria-label={`${d.label} ${d.pct}%`} />
            <Typography variant="caption" color="text.secondary">{d.feedback}</Typography>
          </Paper>
        ))}
      </Stack>
      {score.sayInstead?.length ? (
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>What to say instead</Typography>
          <Stack spacing={1}>
            {score.sayInstead.map((x, i) => (
              <Paper key={`${x.criterion}-${i}`} variant="outlined" sx={{ p: 1.25, borderRadius: 2, borderLeft: 4, borderLeftColor: "success.main" }}>
                <Typography variant="caption" color="text.secondary">{x.issue}</Typography>
                {x.youSaid ? (
                  <Typography variant="body2" sx={{ color: "error.main", textDecoration: "line-through" }}>
                    You said: “{x.youSaid}”
                  </Typography>
                ) : null}
                <Typography variant="body2" sx={{ fontWeight: 600 }}>Try: “{x.tryThis}”</Typography>
              </Paper>
            ))}
          </Stack>
        </Box>
      ) : (
        <Alert severity="success">Nothing to change. That's how a good call sounds.</Alert>
      )}
      <Typography variant="caption" color="text.secondary">
        Scored by fixed rules (not by the AI model), so the same call always gets the same score.
      </Typography>
    </Stack>
  );
};

ScoreBreakdown.propTypes = { score: PropTypes.object };
