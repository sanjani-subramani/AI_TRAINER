import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import {
  Alert, Autocomplete, Box, Button, InputAdornment, Paper, Stack, TextField, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { PracticeLabel, StateView } from "../ui";

/** TRAINING CLONE ONLY: record a payment for the right customer, amount and date. Made-up practice that lives only
 * inside the trainer (payment entry is not part of the real CRM). The backend checks every field. */
export const PaymentExercise = ({ onBack }) => {
  const [ex, setEx] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ customer: null, amount: "", date: "" });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setResult(null);
    setForm({ customer: null, amount: "", date: "" });
    try {
      setEx(await trainerService.paymentExercise());
    } catch (err) {
      setError(`Could not load the exercise: ${err.message}`);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const check = async () => {
    setBusy(true);
    try {
      const res = await trainerService.checkPayment({ scenarioId: ex.id, customerId: form.customer?.id,
        amount: form.amount, date: form.date });
      setResult(res);
      if (res?.totals) setEx((cur) => ({ ...cur, ...res.totals }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fieldOk = (f) => result?.checks?.find((c) => c.field === f)?.ok;
  const mark = (f) => (result ? (fieldOk(f) ? <CheckCircleRoundedIcon color="success" titleAccess="Correct" />
    : <ErrorRoundedIcon color="error" titleAccess="Wrong" />) : null);

  return (
    <StateView loading={!ex && !error} error={!ex ? error : ""} onRetry={load}>
      {ex ? (
        <Stack spacing={2} data-testid="payment-exercise">
          <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
            <Typography variant="h6" sx={{ fontWeight: 800, flex: 1 }}>Record a payment</Typography>
            <PracticeLabel />
          </Stack>
          <Alert severity="info">
            Payment entry is not in the real CRM, so this exercise lives only inside the trainer. Every name, ID and
            amount is made up.
          </Alert>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, bgcolor: "#fff8f3" }}>
            <Typography variant="overline" color="text.secondary">The receipt</Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>{ex.story}</Typography>
            <Typography variant="caption" color="text.secondary">Receipt date: {ex.receiptDate} · Today: {ex.today}</Typography>
          </Paper>
          <Stack spacing={1.5} sx={{ maxWidth: 520 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Autocomplete fullWidth options={ex.customers} value={form.customer}
                onChange={(_, v) => setForm((f) => ({ ...f, customer: v }))}
                getOptionLabel={(c) => `${c.name} · ${c.id} · ${c.phone}`}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                renderInput={(params) => <TextField {...params} size="small" label="Customer (search name, ID or phone)" />} />
              {mark("customer")}
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField fullWidth size="small" label="Amount received" value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
                inputProps={{ inputMode: "decimal", "data-testid": "payment-amount" }} />
              {mark("amount")}
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField fullWidth size="small" type="date" label="Date received" InputLabelProps={{ shrink: true }}
                value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                inputProps={{ "data-testid": "payment-date" }} />
              {mark("date")}
            </Stack>
          </Stack>
          {result ? (
            <Alert severity={result.passed ? "success" : "warning"} data-testid="payment-result">
              <b>{result.passed ? "All correct. Payment recorded (practice)." : "Not yet. Fix the fields marked red."}</b>
              {result.checks.map((c) => <Box key={c.field}>{c.ok ? "✓" : "✗"} {c.text}</Box>)}
            </Alert>
          ) : null}
          {error && ex ? <Alert severity="error">{error}</Alert> : null}
          <Stack direction="row" spacing={1}>
            {onBack ? <Button onClick={onBack}>Back</Button> : null}
            {result?.passed ? (
              <Button variant="contained" onClick={load}>Next example</Button>
            ) : (
              <Button variant="contained" disabled={busy || !form.customer || !form.amount || !form.date} onClick={check}
                data-testid="payment-check">
                Check my entry
              </Button>
            )}
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Checked by fixed rules: customer, exact amount and the date the money was received. {ex.passed}/{ex.attempts} correct so far.
          </Typography>
        </Stack>
      ) : null}
    </StateView>
  );
};

PaymentExercise.propTypes = { onBack: PropTypes.func };
