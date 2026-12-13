import { Alert, Box, Button, Stack, TextField, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";

/** Compliance Guard: check a sentence before saying or sending it. Flags only against approved facts. */
export const WordingCheck = ({ onError }) => {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const check = async () => {
    setBusy(true);
    try {
      setResult(await trainerService.checkWording(text.trim()));
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="subtitle2">Check my wording (Compliance Guard)</Typography>
      <Typography variant="caption" color="text.secondary">
        Paste what you plan to say or send. Risky promises, OTP requests and any amount that is not approved are flagged.
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
        <TextField fullWidth size="small" multiline maxRows={4} value={text}
          onChange={(e) => { setText(e.target.value); setResult(null); }}
          inputProps={{ "data-testid": "wording-input" }} />
        <Button variant="outlined" disabled={busy || !text.trim()} onClick={check} data-testid="wording-check">Check</Button>
      </Stack>
      {result && (result.ok ? (
        <Alert severity="success" sx={{ mt: 1 }} data-testid="wording-result">Nothing risky found.</Alert>
      ) : (
        <Alert severity="warning" sx={{ mt: 1 }} data-testid="wording-result">
          {result.flags.map((f) => <div key={f.rule + f.quote}>“{f.quote}” - {f.why}</div>)}
        </Alert>
      ))}
    </Box>
  );
};

WordingCheck.propTypes = { onError: PropTypes.func.isRequired };

export default WordingCheck;
