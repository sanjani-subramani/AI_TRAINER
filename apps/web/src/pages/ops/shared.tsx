import { useState } from 'react';
import { Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { errMsg, get } from '../../api/client';
import { notify } from '../../store/ui';

/** Run an API call, show a toast, refresh every query. Returns the result or undefined on error. */
export function useAct() {
  const qc = useQueryClient();
  return async <T,>(fn: () => Promise<T>, ok?: string | ((r: T) => string)): Promise<T | undefined> => {
    try {
      const r = await fn();
      if (ok) notify(typeof ok === 'function' ? ok(r) : ok);
      qc.invalidateQueries();
      return r;
    } catch (e) {
      notify(errMsg(e), 'error');
      return undefined;
    }
  };
}

export const useList = <T = any,>(key: string, url: string, params?: Record<string, unknown>) =>
  useQuery({ queryKey: [key, url, params], queryFn: () => get<T[]>(url, params) });

/** Pick a member's ticket (enrollment) by name / phone / code / group. */
export function TicketPicker({ value, onChange, label = 'Member / ticket', filter }: {
  value: any;
  onChange: (v: any) => void;
  label?: string;
  filter?: (r: any) => boolean;
}) {
  const [q, setQ] = useState('');
  const res = useQuery({ queryKey: ['enrol-search', q], queryFn: () => get<any[]>('/ops/enrollment-search', { q }) });
  const opts = (res.data ?? []).filter(filter ?? (() => true));
  return (
    <Autocomplete
      options={opts}
      value={value}
      onChange={(_, v) => onChange(v)}
      onInputChange={(_, v, reason) => reason === 'input' && setQ(v)}
      filterOptions={(x) => x}
      getOptionLabel={(o: any) => `${o.member} (${o.member_code}) - ${o.group} / T${o.ticket_no}`}
      isOptionEqualToValue={(a: any, b: any) => a.enrollment_id === b.enrollment_id}
      renderInput={(p) => <TextField {...p} label={label} placeholder="Type name, phone, member code or group" inputProps={{ ...p.inputProps, 'data-tour': 'ticket-picker' }} />}
      loading={res.isLoading}
    />
  );
}

/** A small dialog asking for one text value (reason, PSO number, UTR ...). */
export function PromptDialog({ open, title, label, onClose, onSubmit, submitText = 'Save', required = true, help }: {
  open: boolean;
  title: string;
  label: string;
  onClose: () => void;
  onSubmit: (v: string) => void;
  submitText?: string;
  required?: boolean;
  help?: string;
}) {
  const [v, setV] = useState('');
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1 }}>
          <TextField autoFocus fullWidth label={label} value={v} onChange={(e) => setV(e.target.value)} helperText={help} inputProps={{ 'data-tour': 'prompt-input' }} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color="secondary"
          disabled={required && !v.trim()}
          onClick={() => {
            onSubmit(v.trim());
            setV('');
            onClose();
          }}
          data-tour="prompt-save"
        >
          {submitText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export const MODE_LABEL: Record<string, string> = {
  cash: 'Cash', upi: 'UPI', neft_rtgs: 'NEFT/RTGS', cheque: 'Cheque', nach: 'NACH', wallet: 'Wallet', multiple: 'Multiple payment', autopay: 'Auto-pay',
};
