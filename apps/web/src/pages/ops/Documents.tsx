import { useEffect, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { useLocation, useParams } from 'react-router-dom';
import { get, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import { PageHeader, StatusChip } from '../../components/common';
import { fmtDate, fmtDateTime, inr, titleCase } from '../../format';
import { can, useAuth } from '../../store/auth';
import { MODE_LABEL, PromptDialog, TicketPicker, useAct, useList } from './shared';

const prizedOnly = (r: any) => ['SB', 'ASB', 'Prized subscriber', 'APS'].includes(r.status);

// ------------------------------------------------------------------ minute form
export function MinuteFormPage() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('minutes', '/minute-forms');
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<any>(null);
  const [v, setV] = useState({ meeting_date: dayjs().format('YYYY-MM-DD'), attendees: '', decision: '' });
  return (
    <Box>
      <PageHeader title="Minute form" crumbs={['Operation', 'Guarantor details']} />
      <DataTable
        columns={[
          { key: 'member', label: 'Prized subscriber' }, { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
          { key: 'meeting_date', label: 'Meeting date', render: (r) => fmtDate(r.meeting_date) }, { key: 'attendees', label: 'Attendees' }, { key: 'decision', label: 'Decision' },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        toolbar={can(user, 'operation', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Add minute</Button> : undefined}
      />
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Minute of the auction meeting</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '16px !important' }}>
          <TicketPicker value={t} onChange={setT} label="Prized ticket" filter={prizedOnly} />
          <TextField type="date" label="Meeting date" value={v.meeting_date} onChange={(e) => setV({ ...v, meeting_date: e.target.value })} InputLabelProps={{ shrink: true }} />
          <TextField label="Attendees *" value={v.attendees} onChange={(e) => setV({ ...v, attendees: e.target.value })} />
          <TextField label="Decision *" multiline minRows={3} value={v.decision} onChange={(e) => setV({ ...v, decision: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" color="secondary" disabled={!t} onClick={async () => { if (await act(() => post('/minute-forms', { ...v, enrollment_id: t.enrollment_id }), 'Minute saved')) setOpen(false); }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// ------------------------------------------------------------------ guarantor (add / approve / secondary)
const STAGE_BY_PATH: Record<string, { stage: string; title: string }> = {
  '/document-dept-gaurantor': { stage: 'all', title: 'Add guarantor' },
  '/document-admin-list': { stage: 'approve', title: 'Approve guarantor' },
  '/document-super-admin-list': { stage: 'secondary', title: 'Secondary approval' },
};

export function GuarantorPage() {
  const loc = useLocation();
  const cfg = STAGE_BY_PATH[loc.pathname];
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('guarantors', '/guarantors', { stage: cfg.stage });
  const [open, setOpen] = useState(false);
  const [decide, setDecide] = useState<{ row: any; approve: boolean } | null>(null);
  const ticketParam = new URLSearchParams(loc.search).get('ticket');
  useEffect(() => {
    if (ticketParam && cfg.stage === 'all') setOpen(true);
  }, [ticketParam]);
  const cols: Column<any>[] = [
    { key: 'member', label: 'Prized subscriber' },
    { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
    { key: 'prize_amount', label: 'Prize', align: 'right', render: (r) => inr(r.prize_amount) },
    { key: 'name', label: 'Guarantor' },
    { key: 'phone', label: 'Phone' },
    { key: 'surety_type', label: 'Surety', render: (r) => titleCase(r.surety_type) },
    { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
    { key: 'approved_by', label: 'Approved by' },
    { key: 'remarks', label: 'Remarks' },
  ];
  if (cfg.stage !== 'all' && can(user, 'operation', 'edit'))
    cols.push({
      key: '_a', label: 'Action',
      render: (r) => (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" variant="contained" color="success" onClick={() => setDecide({ row: r, approve: true })} data-tour="guarantor-approve">Approve</Button>
          <Button size="small" variant="outlined" color="error" onClick={() => setDecide({ row: r, approve: false })}>Reject</Button>
        </Box>
      ),
    });
  const url = (r: any) => `/guarantors/${r.id}/${cfg.stage === 'approve' ? 'approve' : 'secondary'}`;
  return (
    <Box>
      <PageHeader title={cfg.title} crumbs={['Operation', 'Guarantor details']} />
      {cfg.stage === 'secondary' && <Alert severity="info" sx={{ mb: 2 }}>Secondary approval is the final check before the prize payable can be generated.</Alert>}
      <DataTable
        columns={cols}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName={`guarantor-${cfg.stage}`}
        tour="guarantor-table"
        toolbar={cfg.stage === 'all' && can(user, 'operation', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-tour="guarantor-add">Add guarantor</Button> : undefined}
      />
      {open && <AddGuarantor ticketId={ticketParam ? Number(ticketParam) : undefined} onClose={() => setOpen(false)} />}
      <PromptDialog
        open={!!decide}
        title={decide?.approve ? `Approve guarantor ${decide?.row.name}` : `Reject guarantor ${decide?.row.name}`}
        label="Remarks"
        required={!decide?.approve}
        submitText={decide?.approve ? 'Approve' : 'Reject'}
        onClose={() => setDecide(null)}
        onSubmit={(remarks) => act(() => post(url(decide!.row), { approve: decide!.approve, remarks }), decide!.approve ? 'Approved' : 'Rejected')}
      />
    </Box>
  );
}

function AddGuarantor({ ticketId, onClose }: { ticketId?: number; onClose: () => void }) {
  const act = useAct();
  const [t, setT] = useState<any>(null);
  const [v, setV] = useState({ name: '', phone: '', surety_type: 'personal', employer: '', monthly_income: '', asset: '' });
  useEffect(() => {
    if (ticketId) get<any[]>('/ops/enrollment-search', { eid: ticketId }).then((r) => r[0] && setT(r[0]));
  }, [ticketId]);
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add guarantor</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '16px !important' }}>
        <TicketPicker value={t} onChange={setT} label="Prized ticket (SB)" filter={prizedOnly} />
        <TextField label="Guarantor name *" value={v.name} onChange={set('name')} inputProps={{ 'data-tour': 'guarantor-name' }} />
        <TextField label="Guarantor mobile *" value={v.phone} onChange={set('phone')} helperText="Cannot be the member's own number" />
        <TextField select label="Surety type" value={v.surety_type} onChange={set('surety_type')}>
          {[['personal', 'Personal'], ['asset', 'Asset'], ['government', 'Government employee'], ['private', 'Private employee'], ['itr', 'ITR (income tax return)']].map(([k, l]) => (
            <MenuItem key={k} value={k}>{l}</MenuItem>
          ))}
        </TextField>
        {v.surety_type === 'asset' ? (
          <TextField label="Asset details" value={v.asset} onChange={set('asset')} />
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField label="Employer / business" value={v.employer} onChange={set('employer')} />
            <TextField label="Monthly income" type="number" value={v.monthly_income} onChange={set('monthly_income')} />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color="secondary"
          disabled={!t || !v.name || !v.phone}
          data-tour="guarantor-save"
          onClick={async () => {
            const details = v.surety_type === 'asset' ? { asset: v.asset } : { employer: v.employer, monthly_income: Number(v.monthly_income || 0) };
            if (await act(() => post('/guarantors', { enrollment_id: t.enrollment_id, name: v.name, phone: v.phone, surety_type: v.surety_type, details }), 'Guarantor added - waiting for approval')) onClose();
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ------------------------------------------------------------------ generate payable
export function GeneratePayable() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('payable', '/ops/payable');
  return (
    <Box>
      <PageHeader title="Generate payable" crumbs={['Operation', 'Creation']} />
      <Alert severity="info" sx={{ mb: 2 }}>Net payable = prize amount − dues still outstanding. A payable can be generated only after the guarantor's secondary approval.</Alert>
      <DataTable
        rowKey={(r) => r.enrollment_id}
        tour="payable-table"
        columns={[
          { key: 'member', label: 'Prized subscriber' },
          { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
          { key: 'prized_month', label: 'Month', align: 'right' },
          { key: 'prize_amount', label: 'Prize', align: 'right', render: (r) => inr(r.prize_amount) },
          { key: 'outstanding', label: 'Outstanding', align: 'right', render: (r) => inr(r.outstanding, 2) },
          { key: 'net_payable', label: 'Net payable', align: 'right', render: (r) => inr(r.net_payable, 2) },
          { key: 'guarantor', label: 'Guarantor', render: (r) => <StatusChip value={r.guarantor} /> },
          {
            key: '_a', label: 'Action',
            render: (r) => can(user, 'operation', 'create') ? (
              <Button size="small" variant="contained" color="secondary" disabled={!r.ready} onClick={() => act(() => post(`/ops/payable/${r.enrollment_id}/generate`, {}), (x: any) => `Voucher ${x.voucher_no} raised for ${inr(x.net_amount)}`)} data-tour="payable-generate">
                Generate
              </Button>
            ) : null,
          },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="payable"
      />
    </Box>
  );
}

// ------------------------------------------------------------------ payment vouchers + paid lists
const KIND_BY_NUM: Record<string, string> = { '1': 'SB', '3': 'REPAYMENT', '2': 'OTHER' };
const KIND_TITLE: Record<string, string> = { SB: 'SB & ASB', REPAYMENT: 'Repayment', OTHER: 'Other' };

export function PaymentVoucherPage() {
  const { num = '1' } = useParams();
  const kind = KIND_BY_NUM[num];
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('pv', '/payment-vouchers', { kind, status: 'open' });
  const [pay, setPay] = useState<any>(null);
  const [create, setCreate] = useState(false);
  return (
    <Box>
      <PageHeader title={`Payment voucher - ${KIND_TITLE[kind]}`} crumbs={['Operation', 'Payment voucher']} />
      <DataTable
        tour="pv-table"
        columns={[
          { key: 'voucher_no', label: 'Voucher no' },
          { key: 'payee', label: 'Payee' },
          { key: 'group', label: 'Group', value: (r) => (r.group ? `${r.group} / T${r.ticket_no}` : '-') },
          { key: 'purpose', label: 'Purpose' },
          { key: 'gross_amount', label: 'Gross', align: 'right', render: (r) => inr(r.gross_amount) },
          { key: 'deductions', label: 'Deductions', align: 'right', render: (r) => inr(r.deductions, 2) },
          { key: 'net_amount', label: 'Net', align: 'right', render: (r) => inr(r.net_amount, 2) },
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
          { key: 'created_at', label: 'Raised', render: (r) => fmtDate(r.created_at) },
          {
            key: '_a', label: 'Action',
            render: (r) => !can(user, 'operation', 'edit') ? null : r.status === 'pending' ? (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" variant="contained" color="success" onClick={() => act(() => post(`/payment-vouchers/${r.id}/approve`, { approve: true }), 'Voucher approved')} data-tour="pv-approve">Approve</Button>
                <Button size="small" color="error" onClick={() => act(() => post(`/payment-vouchers/${r.id}/approve`, { approve: false }), 'Voucher rejected')}>Reject</Button>
              </Box>
            ) : (
              <Button size="small" variant="contained" color="secondary" onClick={() => setPay(r)} data-tour="pv-pay">Pay</Button>
            ),
          },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName={`pv-${kind}`}
        toolbar={kind !== 'SB' && can(user, 'operation', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setCreate(true)}>New voucher</Button> : undefined}
      />
      <PromptDialog
        open={!!pay}
        title={`Pay ${pay?.voucher_no ?? ''} - ${inr(pay?.net_amount ?? 0, 2)} to ${pay?.payee ?? ''}`}
        label="UTR / cheque reference"
        help="Simulated: no money moves. Posts a payment voucher in accounts."
        submitText="Mark paid"
        onClose={() => setPay(null)}
        onSubmit={(reference) => act(() => post(`/payment-vouchers/${pay.id}/pay`, { reference, mode: 'neft_rtgs' }), 'Voucher paid')}
      />
      {create && <NewVoucher kind={kind} onClose={() => setCreate(false)} />}
    </Box>
  );
}

function NewVoucher({ kind, onClose }: { kind: string; onClose: () => void }) {
  const act = useAct();
  const [t, setT] = useState<any>(null);
  const [v, setV] = useState({ payee: '', purpose: kind === 'REPAYMENT' ? 'Excess amount refund' : '', gross_amount: '', deductions: '' });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>New {KIND_TITLE[kind]} voucher</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '16px !important' }}>
        {kind === 'REPAYMENT' && <TicketPicker value={t} onChange={(x) => { setT(x); if (x) setV({ ...v, payee: x.member }); }} />}
        <TextField label="Payee *" value={v.payee} onChange={set('payee')} />
        <TextField label="Purpose *" value={v.purpose} onChange={set('purpose')} />
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField label="Gross amount *" type="number" value={v.gross_amount} onChange={set('gross_amount')} />
          <TextField label="Deductions" type="number" value={v.deductions} onChange={set('deductions')} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color="secondary"
          disabled={!v.payee || !v.purpose || !v.gross_amount}
          onClick={async () => {
            const r = await act(() => post('/payment-vouchers', { kind, payee: v.payee, purpose: v.purpose, gross_amount: Number(v.gross_amount), deductions: Number(v.deductions || 0), enrollment_id: t?.enrollment_id ?? null }), (x: any) => `Voucher ${x.voucher_no} raised`);
            if (r) onClose();
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function PaidVoucherPage() {
  const { kind = 'SB' } = useParams();
  const q = useList('pv-paid', '/payment-vouchers', { kind, status: 'paid' });
  return (
    <Box>
      <PageHeader title={`Paid voucher list - ${KIND_TITLE[kind] ?? kind}`} crumbs={['Operation', 'Paid voucher list']} />
      <DataTable
        columns={[
          { key: 'voucher_no', label: 'Voucher no' },
          { key: 'payee', label: 'Payee' },
          { key: 'group', label: 'Group', value: (r) => (r.group ? `${r.group} / T${r.ticket_no}` : '-') },
          { key: 'purpose', label: 'Purpose' },
          { key: 'net_amount', label: 'Paid amount', align: 'right', render: (r) => inr(r.net_amount, 2) },
          { key: 'mode', label: 'Mode', render: (r) => MODE_LABEL[r.mode] ?? r.mode },
          { key: 'reference', label: 'Reference' },
          { key: 'paid_at', label: 'Paid on', render: (r) => fmtDateTime(r.paid_at) },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName={`paid-${kind}`}
      />
    </Box>
  );
}
