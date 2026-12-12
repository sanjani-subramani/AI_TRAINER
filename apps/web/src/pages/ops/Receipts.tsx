import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import dayjs from 'dayjs';
import { errMsg, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import { PageHeader, StatCard, StatusChip } from '../../components/common';
import { fmtDate, fmtDateSlash, fmtDateTime, inr } from '../../format';
import { notify } from '../../store/ui';
import { can, useAuth } from '../../store/auth';
import { MODE_LABEL, PromptDialog, TicketPicker, useAct, useList } from './shared';

const NEEDS_REF = ['upi', 'neft_rtgs', 'nach', 'wallet', 'autopay'];

/** Receipt generation (#/dashboard/directReciept): all payment modes, multiple payment split, BP / advance adjustment. */
export function ReceiptPage() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const [ticket, setTicket] = useState<any>(null);
  const [v, setV] = useState({ amount: '', mode: 'cash', reference: '', bank: '', receipt_date: dayjs().format('YYYY-MM-DD'), bp_adjustment: '', advance_adjustment: '' });
  const [split, setSplit] = useState([{ mode: 'cash', amount: '' }, { mode: 'upi', amount: '' }]);
  const [err, setErr] = useState('');
  const [printed, setPrinted] = useState<any>(null);
  const [cancel, setCancel] = useState<any>(null);
  const today = useList('receipts-today', '/ops/receipts', { date_from: dayjs().format('YYYY-MM-DD') });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });

  const submit = async () => {
    setErr('');
    if (!ticket) return setErr('Select the member ticket');
    const amount = Number(v.amount);
    if (!amount || amount <= 0) return setErr('Enter the amount');
    if (NEEDS_REF.includes(v.mode) && !v.reference.trim()) return setErr('Enter the transaction / UTR reference');
    if (v.mode === 'cheque' && (!v.reference.trim() || !v.bank.trim())) return setErr('Enter cheque number and bank');
    if (v.mode === 'multiple') {
      const tot = split.reduce((s, p) => s + Number(p.amount || 0), 0);
      if (Math.abs(tot - amount) > 0.01) return setErr(`Split amounts add up to ${inr(tot)}, total is ${inr(amount)}`);
    }
    try {
      const r = await post('/ops/receipts', {
        enrollment_id: ticket.enrollment_id, amount, mode: v.mode, reference: v.reference, bank: v.bank, receipt_date: v.receipt_date,
        bp_adjustment: Number(v.bp_adjustment || 0), advance_adjustment: Number(v.advance_adjustment || 0),
        split: v.mode === 'multiple' ? split.map((p) => ({ mode: p.mode, amount: Number(p.amount) })) : [],
      });
      notify(`Receipt ${r.receipt_no} generated for ${inr(r.amount)}`);
      setPrinted(r);
      setTicket(null);
      setV({ ...v, amount: '', reference: '', bank: '', bp_adjustment: '', advance_adjustment: '' });
      today.refetch();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const cols: Column<any>[] = [
    { key: 'receipt_no', label: 'Receipt no' },
    { key: 'member', label: 'Member' },
    { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
    { key: 'amount', label: 'Amount', align: 'right', render: (r) => inr(r.amount) },
    { key: 'mode', label: 'Mode', render: (r) => MODE_LABEL[r.mode] ?? r.mode },
    { key: 'created_at', label: 'Time', render: (r) => fmtDateTime(r.created_at) },
    { key: 'settled', label: 'Settled', render: (r) => <StatusChip value={r.status === 'cancelled' ? 'cancelled' : r.settled ? 'completed' : 'pending'} label={r.status === 'cancelled' ? 'Cancelled' : r.settled ? 'Settled' : 'Unsettled'} /> },
    {
      key: '_a', label: 'Action',
      render: (r) => (
        <Box sx={{ display: 'flex', gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
          <IconButton size="small" onClick={() => setPrinted(r)} aria-label="print receipt"><PrintOutlinedIcon fontSize="small" /></IconButton>
          {!r.settled && r.status === 'active' && can(user, 'operation', 'edit') && (
            <Button size="small" color="error" onClick={() => setCancel(r)}>Cancel</Button>
          )}
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader title="Receipt" crumbs={['Operation']} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card data-tour="receipt-form">
            <CardContent sx={{ display: 'grid', gap: 2 }}>
              <Typography variant="subtitle1">Generate receipt</Typography>
              <TicketPicker value={ticket} onChange={setTicket} />
              {ticket && (
                <Alert severity={ticket.due_today > 0 ? 'warning' : 'success'}>
                  {ticket.member} - {ticket.group} ticket {ticket.ticket_no} ({ticket.status}). Due today: <b>{inr(ticket.due_today, 2)}</b>
                  {ticket.due_today > 0 && (
                    <Button size="small" sx={{ ml: 1 }} onClick={() => setV({ ...v, amount: String(ticket.due_today) })}>
                      Use due amount
                    </Button>
                  )}
                </Alert>
              )}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="Amount (₹) *" type="number" value={v.amount} onChange={set('amount')} inputProps={{ 'data-tour': 'receipt-amount' }} />
                <TextField label="Receipt date" type="date" value={v.receipt_date} onChange={set('receipt_date')} InputLabelProps={{ shrink: true }} />
                <TextField select label="Payment mode *" value={v.mode} onChange={set('mode')} inputProps={{ 'data-tour': 'receipt-mode' }} sx={{ gridColumn: '1 / -1' }}>
                  {Object.entries(MODE_LABEL).map(([k, l]) => (
                    <MenuItem key={k} value={k}>{l}</MenuItem>
                  ))}
                </TextField>
                {(NEEDS_REF.includes(v.mode) || v.mode === 'cheque') && (
                  <TextField label={v.mode === 'cheque' ? 'Cheque no *' : 'Transaction / UTR ref *'} value={v.reference} onChange={set('reference')} inputProps={{ 'data-tour': 'receipt-ref' }} />
                )}
                {v.mode === 'cheque' && <TextField label="Bank *" value={v.bank} onChange={set('bank')} />}
                <TextField label="BP adjustment" type="number" value={v.bp_adjustment} onChange={set('bp_adjustment')} helperText="Bid payable adjusted" />
                <TextField label="Advance adjustment" type="number" value={v.advance_adjustment} onChange={set('advance_adjustment')} helperText="From advance paid earlier" />
              </Box>
              {v.mode === 'multiple' && (
                <Box>
                  <Typography variant="body2" sx={{ mb: 1 }}>Split by mode</Typography>
                  {split.map((p, i) => (
                    <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1 }}>
                      <TextField select size="small" value={p.mode} onChange={(e) => setSplit(split.map((x, j) => (j === i ? { ...x, mode: e.target.value } : x)))} sx={{ width: 160 }}>
                        {['cash', 'upi', 'neft_rtgs', 'cheque'].map((k) => <MenuItem key={k} value={k}>{MODE_LABEL[k]}</MenuItem>)}
                      </TextField>
                      <TextField size="small" type="number" label="Amount" value={p.amount} onChange={(e) => setSplit(split.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} />
                      <IconButton size="small" disabled={split.length <= 2} onClick={() => setSplit(split.filter((_, j) => j !== i))} aria-label="remove split"><DeleteOutlineIcon fontSize="small" /></IconButton>
                    </Box>
                  ))}
                  <Button size="small" startIcon={<AddIcon />} onClick={() => setSplit([...split, { mode: 'cash', amount: '' }])}>Add mode</Button>
                </Box>
              )}
              {v.mode === 'cash' && Number(v.amount) >= 200000 && <Alert severity="error">Cash of ₹2,00,000 or more cannot be accepted.</Alert>}
              {err && <Alert severity="error">{err}</Alert>}
              <Button variant="contained" color="secondary" onClick={submit} disabled={!can(user, 'operation', 'create')} data-tour="receipt-submit">
                Generate receipt
              </Button>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, mb: 2 }}>
            <StatCard label="Receipts today" value={(today.data ?? []).filter((r: any) => r.status === 'active').length} />
            <StatCard label="Collected today" value={inr((today.data ?? []).filter((r: any) => r.status === 'active').reduce((s: number, r: any) => s + r.amount, 0))} />
            <StatCard label="Unsettled" value={(today.data ?? []).filter((r: any) => !r.settled && r.status === 'active').length} color="#B45309" />
          </Box>
          <DataTable dense title="Today's receipts" columns={cols} rows={today.data ?? []} loading={today.isLoading} exportName="receipts-today" />
        </Grid>
      </Grid>
      {printed && <ReceiptPrint r={printed} onClose={() => setPrinted(null)} />}
      <PromptDialog
        open={!!cancel}
        title={`Cancel receipt ${cancel?.receipt_no ?? ''}`}
        label="Reason for cancelling"
        submitText="Cancel receipt"
        onClose={() => setCancel(null)}
        onSubmit={(reason) => act(() => post(`/ops/receipts/${cancel.id}/cancel`, { reason }), 'Receipt cancelled and dues reversed')}
      />
    </Box>
  );
}

function ReceiptPrint({ r, onClose }: { r: any; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ textAlign: 'center' }}>
        Kodachadri Chits Pvt Ltd
        <Typography variant="caption" display="block" color="error">TRAINING COPY - NOT A VALID RECEIPT</Typography>
      </DialogTitle>
      <DialogContent dividers data-tour="receipt-print">
        {[
          ['Receipt no', r.receipt_no], ['Date', fmtDateSlash(r.date)], ['Member', `${r.member} (${r.member_code})`], ['Group / ticket', `${r.group} / ${r.ticket_no}`],
          ['Mode', MODE_LABEL[r.mode] ?? r.mode], ['Reference', r.reference || '-'],
        ].map(([k, x]) => (
          <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
            <Typography variant="body2" color="text.secondary">{k}</Typography>
            <Typography variant="body2">{x}</Typography>
          </Box>
        ))}
        <Divider sx={{ my: 1 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1">Amount</Typography>
          <Typography variant="subtitle1">{inr(r.amount, 2)}</Typography>
        </Box>
        {r.months_paid?.length > 0 && <Typography variant="caption" color="text.secondary">Adjusted to month(s): {r.months_paid.join(', ')}{r.advance ? ` · advance ${inr(r.advance)}` : ''}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => window.print()} startIcon={<PrintOutlinedIcon />}>Print</Button>
        <Button variant="contained" color="secondary" onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}

// ------------------------------------------------------------------ collection
export function DueList() {
  const [bucket, setBucket] = useState('');
  const q = useList('duelist', '/ops/collection/duelist', { bucket });
  const rows = q.data ?? [];
  return (
    <Box>
      <PageHeader title="Due list" crumbs={['Operation', 'Collection']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
        <StatCard label="Tickets with dues" value={rows.length} />
        <StatCard label="Total due" value={inr(rows.reduce((s: number, r: any) => s + r.due_amount, 0))} color="#B45309" />
        <StatCard label="Over 30 days" value={rows.filter((r: any) => r.days_overdue > 30).length} color="#C62828" />
        <StatCard label="Over 90 days (legal risk)" value={rows.filter((r: any) => r.days_overdue > 90).length} color="#C62828" />
      </Box>
      <DataTable
        tour="duelist-table"
        columns={[
          { key: 'member', label: 'Member' },
          { key: 'phone', label: 'Phone' },
          { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
          { key: 'branch', label: 'Branch' },
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
          { key: 'months_due', label: 'Months', align: 'right' },
          { key: 'due_amount', label: 'Due amount', align: 'right', render: (r) => inr(r.due_amount, 2) },
          { key: 'oldest_due', label: 'Oldest due', render: (r) => fmtDate(r.oldest_due) },
          { key: 'days_overdue', label: 'Days overdue', align: 'right' },
          { key: 'bucket', label: 'Bucket' },
          { key: 'agent', label: 'Agent' },
        ]}
        rowKey={(r) => r.enrollment_id}
        rows={rows}
        loading={q.isLoading}
        exportName="due-list"
        toolbar={
          <TextField select size="small" label="Bucket" value={bucket} onChange={(e) => setBucket(e.target.value)} sx={{ width: 150 }}>
            <MenuItem value="">All</MenuItem>
            {['0-30 days', '31-60 days', '61-90 days', '90+ days'].map((b) => <MenuItem key={b} value={b}>{b}</MenuItem>)}
          </TextField>
        }
      />
    </Box>
  );
}

export function UnsettleReport() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('unsettled', '/ops/receipts', { settled: false });
  const rows = (q.data ?? []).filter((r: any) => r.status === 'active');
  const [sel, setSel] = useState<(string | number)[]>([]);
  const [confirm, setConfirm] = useState(false);
  const total = rows.filter((r: any) => sel.includes(r.id)).reduce((s: number, r: any) => s + r.amount, 0);
  return (
    <Box>
      <PageHeader title="Unsettle report" crumbs={['Operation', 'Collection']} />
      <Alert severity="info" sx={{ mb: 2 }}>Receipts collected but not yet handed over / deposited. Tick them and press Settle at day end.</Alert>
      <DataTable
        selectable
        selected={sel}
        onSelect={setSel}
        tour="unsettle-table"
        columns={[
          { key: 'receipt_no', label: 'Receipt no' },
          { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
          { key: 'member', label: 'Member' },
          { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
          { key: 'mode', label: 'Mode', render: (r) => MODE_LABEL[r.mode] ?? r.mode },
          { key: 'amount', label: 'Amount', align: 'right', render: (r) => inr(r.amount, 2) },
        ]}
        rows={rows}
        loading={q.isLoading}
        exportName="unsettled"
        toolbar={
          can(user, 'operation', 'edit') ? (
            <Button variant="contained" color="secondary" size="small" disabled={!sel.length} onClick={() => setConfirm(true)} data-tour="settle-btn">
              Settle {sel.length ? `(${sel.length} · ${inr(total)})` : ''}
            </Button>
          ) : undefined
        }
      />
      <Dialog open={confirm} onClose={() => setConfirm(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Settle {sel.length} receipts?</DialogTitle>
        <DialogContent>Total {inr(total, 2)}. Cash is posted as deposited into the bank (contra voucher). This action cannot be undone.</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="secondary"
            data-tour="settle-confirm"
            onClick={async () => {
              setConfirm(false);
              const r = await act(() => post('/ops/collection/settle', { receipt_ids: sel }), (x: any) => `${x.settled} receipts settled`);
              if (r) setSel([]);
            }}
          >
            Yes, settle
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function SettleReport() {
  const [on, setOn] = useState(dayjs().format('YYYY-MM-DD'));
  const q = useList('settled', '/ops/collection/settled', { on });
  const rows = q.data ?? [];
  return (
    <Box>
      <PageHeader title="Settle report" crumbs={['Operation', 'Collection']} />
      <DataTable
        columns={[
          { key: 'receipt_no', label: 'Receipt no' },
          { key: 'date', label: 'Receipt date', render: (r) => fmtDate(r.date) },
          { key: 'member', label: 'Member' },
          { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
          { key: 'mode', label: 'Mode', render: (r) => MODE_LABEL[r.mode] ?? r.mode },
          { key: 'amount', label: 'Amount', align: 'right', render: (r) => inr(r.amount, 2) },
          { key: 'settled_at', label: 'Settled at', render: (r) => fmtDateTime(r.settled_at) },
        ]}
        rows={rows}
        loading={q.isLoading}
        title={`Settled on ${fmtDate(on)}: ${rows.length} receipts · ${inr(rows.reduce((s: number, r: any) => s + r.amount, 0))}`}
        exportName="settled"
        toolbar={<TextField size="small" type="date" value={on} onChange={(e) => setOn(e.target.value)} />}
      />
    </Box>
  );
}

export function AgentTransfer() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const agents = useList('agents', '/ops/agents');
  const hist = useList('records', '/records/agent_transfer');
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ from_agent_id: '', to_agent_id: '', reason: '' });
  return (
    <Box>
      <PageHeader title="Agent transfer" crumbs={['Operation', 'Collection']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
        {(agents.data ?? []).map((a: any) => <StatCard key={a.id} label={`${a.name} (${a.branch})`} value={a.tickets} sub="tickets" />)}
      </Box>
      <DataTable
        title="Transfer history"
        columns={[
          { key: 'transfer_no', label: 'Transfer no' }, { key: 'from_agent', label: 'From' }, { key: 'to_agent', label: 'To' },
          { key: 'tickets', label: 'Tickets', align: 'right' }, { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) }, { key: 'reason', label: 'Reason' },
        ]}
        rows={hist.data ?? []}
        toolbar={
          can(user, 'operation', 'edit') ? (
            <Button variant="contained" color="secondary" size="small" onClick={() => setOpen(true)} data-tour="agent-transfer-btn">Transfer tickets</Button>
          ) : undefined
        }
      />
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Transfer all tickets of an agent</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '16px !important' }}>
          {(['from_agent_id', 'to_agent_id'] as const).map((k) => (
            <TextField key={k} select label={k === 'from_agent_id' ? 'From agent' : 'To agent'} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })}>
              {(agents.data ?? []).map((a: any) => <MenuItem key={a.id} value={a.id}>{a.name} ({a.tickets} tickets)</MenuItem>)}
            </TextField>
          ))}
          <TextField label="Reason" value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="secondary"
            disabled={!v.from_agent_id || !v.to_agent_id}
            onClick={async () => {
              const r = await act(() => post('/ops/collection/agent-transfer', v), (x: any) => `${x.moved} tickets transferred`);
              if (r) setOpen(false);
            }}
          >
            Transfer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
