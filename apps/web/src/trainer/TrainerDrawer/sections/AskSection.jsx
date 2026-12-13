import { Alert, Box, Button, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { WordingCheck } from "./WordingCheck";

/** Ask the Trainer: answers only from APPROVED lessons and facts, with sources; says "I don't know" otherwise. */
export const AskSection = ({ route, onError }) => {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);

  const ask = async () => {
    const q = question.trim();
    if (!q) return;
    setBusy(true);
    try {
      const res = await trainerService.ask(q, route);
      setHistory((h) => [{ q, ...res }, ...h]);
      setQuestion("");
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const feedback = async (id, helpful) => {
    try {
      await trainerService.askFeedback(id, helpful);
      setHistory((h) => h.map((x) => (x.id === id ? { ...x, helpful } : x)));
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        Answers come only from lessons and facts an admin has approved.
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
        <TextField fullWidth size="small" placeholder="e.g. What happens when I move a lead to Un-allocated?"
          value={question} onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") ask(); }}
          inputProps={{ "data-testid": "ask-input" }} />
        <Button variant="contained" disabled={busy || !question.trim()} onClick={ask}>Ask</Button>
      </Stack>
      {history.map((h) => (
        <Paper key={h.id ?? h.q} variant="outlined" sx={{ p: 1.25, mt: 1.25 }} data-testid="ask-answer">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{h.q}</Typography>
          {h.answered === false ? (
            <Alert severity="info" sx={{ mt: 0.75 }}>{h.answer}</Alert>
          ) : (
            <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: "pre-wrap" }}>{h.answer}</Typography>
          )}
          {h.sources?.length ? (
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
              {h.sources.map((s) => <Chip key={s.path + s.excerpt} size="small" label={`Source: ${s.title}`} />)}
            </Stack>
          ) : null}
          {h.answered !== false ? (
            <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
              {h.engine === "llm" ? "Written by the local AI model from the sources" : "Quoted from the sources"}
            </Typography>
          ) : null}
          {h.id && h.helpful === undefined ? (
            <Stack direction="row" spacing={1}>
              <Button size="small" onClick={() => feedback(h.id, true)}>Helpful</Button>
              <Button size="small" onClick={() => feedback(h.id, false)}>Not helpful</Button>
            </Stack>
          ) : null}
        </Paper>
      ))}
      <WordingCheck onError={onError} />
    </Box>
  );
};

AskSection.propTypes = { route: PropTypes.string, onError: PropTypes.func.isRequired };
