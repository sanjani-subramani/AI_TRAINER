import { useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Tab, Tabs, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { get, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import FormDialog, { Field } from '../../components/FormDialog';
import { KeyValue, PageHeader, StatusChip } from '../../components/common';
import { fmtDate, inr } from '../../format';
import { can, useAuth } from '../../store/auth';
import { PromptDialog, useAct, useList } from './shared';

const SCHEME_FIELDS: Field[] = [
  { name: 'code', label: 'Scheme code', required: true, help: 'Format: lakhs x months, e.g. 2x20', tour: 'scheme-code' },
  { name: 'name', label: 'Scheme name' },
  { name: 'chit_value', label: 'Chit value (₹)', type: 'number', min: 10000, required: true, tour: 'scheme-value' },
  { name: 'duration_months', label: 'Duration (months)', type: 'number', min: 2, max: 120, required: true, tour: 'scheme-months' },
  { name: 'members_count', label: 'Number of members', type: 'number', min: 2, max: 200, required: true, help: 'Must equal the months' },
  { name: 'foreman_commission_pct', label: 'Foreman commission %', type: 'number', min: 0, max: 7 },
  { name: 'gst_pct', label: 'GST % on commission', type: 'number', min: 0, max: 28 },
  { name: 'min_bid_pct', label: 'Minimum bid %', type: 'number', min: 0, max: 50 },
  { name: 'max_bid_pct', label: 'Maximum bid %', type: 'number', min: 1, max: 50 },
];

export function SchemePage() {
  const loc = useLocation();
  const audit = new URLSearchParams(loc.search).get('PageFrom') === 'audit';
  const user = useAuth((s) => s.user);
  const q = useList('schemes', '/ops/schemes');
  const act = useAct();
  const [open, setOpen] = useState(false);
  const [reject, setReject] = useState<any>(null);
  const cols: Column<any>[] = [
    { key: 'code', label: 'Scheme code' },
    { key: 'name', label: 'Name' },
    { key: 'chit_value', label: 'Chit value', align: 'right', render: (r) => inr(r.chit_value) },
    { key: 'duration_months', label: 'Months', align: 'right' },
    { key: 'members_count', label: 'Members', align: 'right' },
    { key: 'installment', label: 'Installment', align: 'right', render: (r) => inr(r.installment) },
    { key: 'foreman_commission_pct', label: 'Commission %', align: 'right' },
    { key: 'bid', label: 'Bid range', value: (r) => `${r.min_bid_pct}% - ${r.max_bid_pct}%` },
    { key: 'groups', label: 'Groups', align: 'right' },
    { key: 'audit_status', label: 'Audit', render: (r) => <StatusChip value={r.audit_status} /> },
  ];
  if (audit && can(user, 'audit', 'edit'))
    cols.push({
      key: '_a',
      label: 'Audit action',
      render: (r) =>
        r.audit_status === 'pending' ? (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" variant="contained" color="success" onClick={() => act(() => post(`/ops/schemes/${r.id}/audit`, { decision: 'verified' }), 'Scheme verified')} data-tour="audit-verify">
              Verify
            </Button>
            <Button size="small" variant="outlined" color="error" onClick={() => setReject(r)}>
              Reject
            </Button>
          </Box>
        ) : (
          r.audit_note || '-'
        ),
    });
  return (
    <Box>
      <PageHeader title={audit ? 'Audit - Scheme' : 'Scheme'} />
      {audit && <Alert severity="info" sx={{ mb: 2 }}>Audit view: verify each new scheme's numbers (installment = chit value ÷ months, members = months, bid limits).</Alert>}
      <DataTable
        columns={cols}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="schemes"
        tour="scheme-table"
        toolbar={
          !audit && can(user, 'operation', 'create') ? (
            <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-tour="scheme-add">
              Create scheme
            </Button>
          ) : undefined
        }
      />
      <FormDialog
        open={open}
        title="Create scheme"
        fields={SCHEME_FIELDS}
        initial={{ foreman_commission_pct: 5, gst_pct: 18, min_bid_pct: 5, max_bid_pct: 40 }}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          const r = await act(() => post('/ops/schemes', v), (s: any) => `Scheme ${s.code} created - installment ${inr(s.installment)}`);
          if (r) setOpen(false);
        }}
      />
      <PromptDialog
        open={!!reject}
        title={`Reject scheme ${reject?.code ?? ''}`}
        label="Reason"
        onClose={() => setReject(null)}
        submitText="Reject"
        onSubmit={(note) => act(() => post(`/ops/schemes/${reject.id}/audit`, { decision: 'rejected', note }), 'Scheme rejected')}
      />
    </Box>
  );
}

export function GroupPage() {
  const user = useAuth((s) => s.user);
  const q = useList('groups', '/ops/groups');
  const schemes = useList('schemes', '/ops/schemes');
  const branches = useList('branches', '/branches');
  const act = useAct();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const fields: Field[] = [
    { name: 'scheme_id', label: 'Scheme', type: 'select', required: true, options: (schemes.data ?? []).map((s: any) => ({ value: s.id, label: `${s.code} - ${inr(s.chit_value)}` })), tour: 'group-scheme' },
    { name: 'branch_code', label: 'Branch', type: 'select', required: true, options: (branches.data ?? []).map((b: any) => ({ value: b.code, label: `${b.code} - ${b.name}` })) },
    { name: 'start_date', label: 'Start date', type: 'date', required: true },
    { name: 'auction_day', label: 'Auction day of month', type: 'number', min: 1, max: 28, required: true },
  ];
  const cols: Column<any>[] = [
    { key: 'code', label: 'Group code' },
    { key: 'scheme', label: 'Scheme' },
    { key: 'chit_value', label: 'Chit value', align: 'right', render: (r) => inr(r.chit_value) },
    { key: 'branch_code', label: 'Branch' },
    { key: 'start_date', label: 'Start date', render: (r) => fmtDate(r.start_date) },
    { key: 'auction_day', label: 'Auction day', align: 'right' },
    { key: 'current_month', label: 'Month', value: (r) => `${r.current_month}/${r.duration_months}` },
    { key: 'tickets', label: 'Enrolled', value: (r) => `${r.enrolled}/${r.tickets}` },
    { key: 'vacant', label: 'Vacant', align: 'right' },
    { key: 'pso_number', label: 'PSO no' },
    { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
  ];
  return (
    <Box>
      <PageHeader title="Group" />
      <DataTable
        columns={cols}
        rows={q.data ?? []}
        loading={q.isLoading}
        onRowClick={(r) => setDetail(r.id)}
        exportName="groups"
        tour="group-table"
        toolbar={
          can(user, 'operation', 'create') ? (
            <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-tour="group-add">
              Create group
            </Button>
          ) : undefined
        }
      />
      <FormDialog
        open={open}
        title="Create group"
        fields={fields}
        initial={{ start_date: dayjs().add(1, 'month').startOf('month').format('YYYY-MM-DD'), auction_day: 10 }}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          const r = await act(() => post('/ops/groups', { ...v, scheme_id: Number(v.scheme_id), auction_day: Number(v.auction_day) }), (g: any) => `Group ${g.code} created with ${g.tickets} vacant tickets`);
          if (r) setOpen(false);
        }}
      />
      {detail && <GroupDetail id={detail} onClose={() => setDetail(null)} />}
    </Box>
  );
}

function GroupDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const nav = useNavigate();
  const act = useAct();
  const q = useQuery({ queryKey: ['group', id], queryFn: () => get(`/ops/groups/${id}`) });
  const [tab, setTab] = useState(0);
  const [pso, setPso] = useState(false);
  const g = q.data;
  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Group {g?.code}</DialogTitle>
      <DialogContent dividers>
        {g && (
          <>
            <KeyValue
              cols={4}
              items={[
                ['Scheme', g.scheme], ['Chit value', inr(g.chit_value)], ['Installment', inr(g.installment)], ['Branch', g.branch_code],
                ['Start date', fmtDate(g.start_date)], ['Auction day', g.auction_day], ['Month', `${g.current_month} / ${g.duration_months}`], ['Status', <StatusChip key="s" value={g.status} />],
              ]}
            />
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mt: 2 }}>
              <Tab label={`Tickets (${g.tickets})`} />
              <Tab label={`Auctions (${g.auctions.length})`} />
            </Tabs>
            {tab === 0 && (
              <DataTable
                dense
                rowKey={(r) => r.id}
                columns={[
                  { key: 'ticket_no', label: 'Ticket', align: 'right' },
                  { key: 'member', label: 'Member', render: (r) => r.member || <Typography variant="body2" color="text.secondary">Vacant</Typography> },
                  { key: 'member_code', label: 'Code' },
                  { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
                  { key: 'prized_month', label: 'Prized month' },
                  { key: 'prize_amount', label: 'Prize', align: 'right', render: (r) => (r.prize_amount ? inr(r.prize_amount) : '-') },
                  { key: 'outstanding', label: 'Due today', align: 'right', render: (r) => inr(r.outstanding) },
                ]}
                rows={g.tickets_list}
                onRowClick={(r) => r.member_id && nav(`/member-view/${r.member_id}`)}
              />
            )}
            {tab === 1 && (
              <DataTable
                dense
                columns={[
                  { key: 'month_no', label: 'Month', align: 'right' },
                  { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
                  { key: 'kind', label: 'Kind' },
                  { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
                  { key: 'winning_bid', label: 'Winning bid', align: 'right', render: (r) => (r.winning_bid != null ? inr(r.winning_bid) : '-') },
                  { key: 'dividend', label: 'Dividend / member', align: 'right', render: (r) => inr(r.dividend, 2) },
                ]}
                rows={g.auctions}
              />
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        {g?.status === 'forming' && (
          <Button variant="contained" color="secondary" onClick={() => setPso(true)} data-tour="group-commence">
            Commence group
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
      <PromptDialog
        open={pso}
        title="Commence group"
        label="Registrar (PSO) order number"
        help="All tickets must be enrolled first"
        onClose={() => setPso(false)}
        onSubmit={(v) => act(() => post(`/ops/groups/${id}/commence`, { pso_number: v }), 'Group started - month 1 is the foreman auction')}
      />
    </Dialog>
  );
}

