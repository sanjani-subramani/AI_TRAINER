import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { errMsg, get, post } from '../../api/client';
import { notify } from '../../store/ui';

const LEVELS = [
  ['nation', 'Nation'],
  ['state', 'State'],
  ['zone', 'Zone'],
  ['subzone', 'Subzone'],
  ['branch', 'Branch'],
  ['route', 'Route'],
] as const;

/** Employee picker filtered by Nation / State / Zone / Subzone / Branch / Route (as in the Figma). */
export function EmployeePicker({ selected, onChange, single }: { selected: number[]; onChange: (ids: number[]) => void; single?: boolean }) {
  const [f, setF] = useState<Record<string, string>>({ nation: 'India' });
  const branches = useQuery({ queryKey: ['branches'], queryFn: () => get('/branches') });
  const emps = useQuery({
    queryKey: ['crm-employees', f],
    queryFn: () => get('/crm/employees', { ...f, nation: undefined }),
  });
  const b = branches.data ?? [];
  const opts: Record<string, string[]> = useMemo(() => {
    const filtered = (k: string) => b.filter((x: any) => (!f.state || x.state === f.state) && (k === 'zone' || !f.zone || x.zone === f.zone) && (k === 'zone' || k === 'subzone' || !f.subzone || x.subzone === f.subzone) && (k !== 'route' || !f.branch || x.code === f.branch));
    return {
      nation: ['India'],
      state: Array.from(new Set(b.map((x: any) => x.state))) as string[],
      zone: Array.from(new Set(filtered('zone').map((x: any) => x.zone))) as string[],
      subzone: Array.from(new Set(filtered('subzone').map((x: any) => x.subzone))) as string[],
      branch: filtered('branch').map((x: any) => x.code),
      route: filtered('route').flatMap((x: any) => x.routes),
    };
  }, [b, f]);
  const list = (emps.data ?? []).filter((e: any) => ['Telecaller', 'DSR executive'].includes(e.designation) || e.is_self);
  return (
    <Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 1 }} data-tour="employee-filters">
        {LEVELS.map(([k, l]) => (
          <TextField key={k} select label={l} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} size="small">
            <MenuItem value="">All</MenuItem>
            {opts[k].map((o) => (
              <MenuItem key={o} value={o}>{o}</MenuItem>
            ))}
          </TextField>
        ))}
      </Box>
      <List dense sx={{ maxHeight: 260, overflow: 'auto', border: '1px solid #E3E3E3', borderRadius: 1 }}>
        {list.map((e: any) => (
          <ListItemButton
            key={e.id}
            onClick={() => onChange(single ? [e.id] : selected.includes(e.id) ? selected.filter((x) => x !== e.id) : [...selected, e.id])}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              {single ? <Radio size="small" checked={selected.includes(e.id)} /> : <Checkbox size="small" checked={selected.includes(e.id)} />}
            </ListItemIcon>
            <ListItemText primary={`${e.name} · ${e.designation}`} secondary={`${e.branch_code} · ${e.route} · ${e.active} active, ${e.converted} converted`} />
          </ListItemButton>
        ))}
        {list.length === 0 && <Typography sx={{ p: 2 }} color="text.secondary">No employees match these filters.</Typography>}
      </List>
    </Box>
  );
}

export function AllocateDialog({
  open,
  onClose,
  onDone,
  leadIds = [],
  campaign,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
  leadIds?: number[];
  campaign?: { id: number; name: string; unallocated: number } | null;
}) {
  const [emps, setEmps] = useState<number[]>([]);
  const [count, setCount] = useState<number>(10);
  const [err, setErr] = useState('');
  const meta = useQuery({ queryKey: ['crm-meta'], queryFn: () => get('/crm/meta') });
  const max = meta.data?.max_allocation ?? 200;
  useEffect(() => {
    if (open) {
      setEmps([]);
      setErr('');
      setCount(Math.min(campaign?.unallocated ?? 10, 10));
    }
  }, [open]);
  const total = campaign ? count : leadIds.length;
  const go = async () => {
    try {
      const r = await post('/crm/allocate', campaign ? { campaign_id: campaign.id, count, employee_ids: emps } : { lead_ids: leadIds, employee_ids: emps });
      notify(`${r.allocated} leads allocated`);
      onDone();
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Allocate leads{campaign ? ` - ${campaign.name}` : ''}</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        {campaign ? (
          <TextField
            type="number"
            label={`Number of leads (max ${Math.min(max, campaign.unallocated)})`}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(Number(e.target.value), max, campaign.unallocated)))}
            sx={{ mb: 2, width: 260 }}
          />
        ) : (
          <Typography sx={{ mb: 2 }}>{leadIds.length} leads selected (you can select up to {max}).</Typography>
        )}
        {total > max && <Alert severity="warning" sx={{ mb: 2 }}>You can allocate up to {max} leads at a time.</Alert>}
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Select employees (leads are shared equally)</Typography>
        <EmployeePicker selected={emps} onChange={setEmps} />
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="secondary" disabled={!emps.length || total < 1 || total > max} onClick={go} data-testid="allocate-submit">
          Allocate
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function MoveDialog({ open, onClose, onDone, leadIds }: { open: boolean; onClose: () => void; onDone: () => void; leadIds: number[] }) {
  const [target, setTarget] = useState<'user' | 'unallocated' | 'inactive'>('user');
  const [emp, setEmp] = useState<number[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (open) {
      setTarget('user');
      setEmp([]);
      setErr('');
    }
  }, [open]);
  const go = async () => {
    try {
      const r = await post('/crm/move', { lead_ids: leadIds, target, employee_id: emp[0] });
      notify(`${r.moved} leads moved`);
      onDone();
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Move {leadIds.length} leads</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <RadioGroup row value={target} onChange={(e) => setTarget(e.target.value as any)} sx={{ mb: 2 }}>
          <FormControlLabel value="user" control={<Radio />} label="To another user" />
          <FormControlLabel value="unallocated" control={<Radio />} label="To un-allocated" />
          <FormControlLabel value="inactive" control={<Radio />} label="To inactive" />
        </RadioGroup>
        {target === 'user' && <EmployeePicker selected={emp} onChange={setEmp} single />}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="secondary" disabled={target === 'user' && !emp.length} onClick={go}>Move</Button>
      </DialogActions>
    </Dialog>
  );
}
