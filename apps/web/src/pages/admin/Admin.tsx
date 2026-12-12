import { useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { get, patch, post } from '../../api/client';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import { KeyValue, PageHeader, Section, StatCard, StatusChip } from '../../components/common';
import { fmtDate, inr } from '../../format';
import { can, useAuth } from '../../store/auth';
import { tokens } from '../../theme';
import { RecordsTable } from '../generic/RecordsPage';
import { ENTITY_PAGES } from '../generic/entities';
import { useAct, useList } from '../ops/shared';

// ------------------------------------------------------------------ settings
export function CompanyView() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('records', '/records/company');
  const [edit, setEdit] = useState(false);
  const c: any = (q.data ?? [])[0];
  if (!c) return null;
  const fields = ['name', 'short_name', 'cin', 'gstin', 'pan', 'registered_office', 'phone', 'email', 'website', 'foreman_commission_pct', 'gst_pct'];
  const label = (k: string) => k.replace(/_/g, ' ').replace(/\b\w/, (x) => x.toUpperCase()).replace('Cin', 'CIN').replace('Gstin', 'GSTIN').replace('Pan', 'PAN');
  return (
    <Box>
      <PageHeader title="Company view" actions={can(user, 'settings', 'edit') && <Button variant="outlined" onClick={() => setEdit(true)}>Edit</Button>} />
      <Alert severity="warning" sx={{ mb: 2 }}>Training copy: all registration numbers below are dummy values.</Alert>
      <Section title={c.name}>
        <KeyValue cols={3} items={fields.map((k) => [label(k), String(c[k] ?? '-')] as [string, string])} />
      </Section>
      <FormDialog
        open={edit}
        title="Edit company"
        fields={fields.map((k) => ({ name: k, label: label(k), type: k.endsWith('_pct') ? ('number' as const) : undefined }))}
        initial={c}
        onClose={() => setEdit(false)}
        onSubmit={async (v) => {
          if (await act(() => patch(`/records/company/${c.id}`, v), 'Saved')) setEdit(false);
        }}
      />
    </Box>
  );
}

export function BranchList() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('branches', '/branches');
  const [open, setOpen] = useState(false);
  return (
    <Box>
      <PageHeader title="Branch" />
      <DataTable
        columns={[
          { key: 'code', label: 'Code' }, { key: 'name', label: 'Branch' }, { key: 'state', label: 'State' }, { key: 'zone', label: 'Zone' },
          { key: 'subzone', label: 'Subzone' }, { key: 'routes', label: 'Routes', value: (r) => (r.routes ?? []).join(', ') }, { key: 'phone', label: 'Phone' },
          { key: 'active', label: 'Status', render: (r) => <StatusChip value={r.active ? 'active' : 'inactive'} /> },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="branches"
        toolbar={can(user, 'settings', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Add branch</Button> : undefined}
      />
      <FormDialog
        open={open}
        title="Add branch"
        fields={[
          { name: 'code', label: 'Branch code (3 letters)', required: true }, { name: 'name', label: 'Branch name', required: true },
          { name: 'zone', label: 'Zone', required: true, help: 'e.g. KA-Zone 1' }, { name: 'subzone', label: 'Subzone', required: true },
          { name: 'address', label: 'Address', full: true }, { name: 'phone', label: 'Phone' }, { name: 'routes', label: 'Routes (comma separated)' },
        ]}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          const body = { ...v, code: String(v.code).toUpperCase(), routes: String(v.routes || '').split(',').map((x) => x.trim()).filter(Boolean) };
          if (await act(() => post('/branches', body), 'Branch added')) setOpen(false);
        }}
      />
    </Box>
  );
}

export function OrgHierarchy() {
  const q = useQuery({ queryKey: ['org'], queryFn: () => get<Record<string, any>>('/org-hierarchy') });
  const node = (label: string, level: string, children: React.ReactNode, depth: number) => (
    <Box key={label} sx={{ ml: depth * 3, borderLeft: depth ? `2px solid ${tokens.border}` : 'none', pl: depth ? 2 : 0, my: 1 }}>
      <Chip size="small" label={level} sx={{ mr: 1, height: 20, fontSize: 11 }} />
      <Typography component="span" variant="subtitle2">{label}</Typography>
      {children}
    </Box>
  );
  const t = q.data ?? {};
  return (
    <Box>
      <PageHeader title="Organization hierarchy" />
      <Card>
        <CardContent data-tour="org-tree">
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <AccountTreeOutlinedIcon fontSize="small" /> Nation → State → Zone → Subzone → Branch → Route
          </Typography>
          {Object.entries(t).map(([nation, states]: any) =>
            node(nation, 'Nation', Object.entries(states).map(([state, zones]: any) =>
              node(state, 'State', Object.entries(zones).map(([zone, subs]: any) =>
                node(zone, 'Zone', Object.entries(subs).map(([sub, branches]: any) =>
                  node(sub, 'Subzone', branches.map((b: any) =>
                    node(`${b.code} - ${b.name}`, 'Branch', <Box sx={{ ml: 6 }}>{(b.routes ?? []).map((r: string) => <Chip key={r} size="small" variant="outlined" label={r} sx={{ mr: 0.5, mt: 0.5 }} />)}</Box>, 1)), 1)), 1)), 1)), 0),
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

// ------------------------------------------------------------------ HR
export function EmployeeList() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('employees', '/employees');
  const br = useList('branches', '/branches');
  const des = useList('records', '/records/designation');
  const dep = useList('records', '/records/department');
  const [open, setOpen] = useState(false);
  return (
    <Box>
      <PageHeader title="Employee creation" crumbs={['HR', 'Employee']} />
      <DataTable
        columns={[
          { key: 'code', label: 'Emp code' }, { key: 'name', label: 'Name', value: (r) => r.name + (r.is_self ? ' (you)' : '') }, { key: 'phone', label: 'Phone' },
          { key: 'designation', label: 'Designation' }, { key: 'department', label: 'Department' }, { key: 'branch_code', label: 'Branch' },
          { key: 'zone', label: 'Zone' }, { key: 'joined_on', label: 'Joined', render: (r) => fmtDate(r.joined_on) },
          {
            key: 'active', label: 'Status',
            render: (r) => can(user, 'hr', 'edit') && !r.is_self ? (
              <Button size="small" onClick={(e) => { e.stopPropagation(); act(() => patch(`/employees/${r.id}`, { active: !r.active }), r.active ? 'Marked inactive' : 'Marked active'); }}>
                <StatusChip value={r.active ? 'active' : 'inactive'} />
              </Button>
            ) : <StatusChip value={r.active ? 'active' : 'inactive'} />,
          },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="employees"
        toolbar={can(user, 'hr', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-tour="employee-add">Add employee</Button> : undefined}
      />
      <FormDialog
        open={open}
        title="Add employee"
        fields={[
          { name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Mobile', type: 'phone', required: true }, { name: 'email', label: 'Email', type: 'email' },
          { name: 'designation', label: 'Designation', type: 'select', required: true, options: (des.data ?? []).map((d: any) => d.name) },
          { name: 'department', label: 'Department', type: 'select', required: true, options: (dep.data ?? []).map((d: any) => d.name) },
          { name: 'branch_code', label: 'Branch', type: 'select', required: true, options: (br.data ?? []).map((b: any) => ({ value: b.code, label: `${b.code} - ${b.name}` })) },
          { name: 'joined_on', label: 'Joining date', type: 'date' },
        ]}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          if (await act(() => post('/employees', { ...v, joined_on: v.joined_on || null }), (e: any) => `Employee ${e.code} created`)) setOpen(false);
        }}
      />
    </Box>
  );
}

function CountChart({ title, data }: { title: string; data: { name: string; count: number }[] }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle1">{title}</Typography>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" fill={tokens.primary} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function EmployeeStrength() {
  const q = useQuery({ queryKey: ['hr-report'], queryFn: () => get('/hr/report') });
  const d: any = q.data;
  if (!d) return null;
  return (
    <Box>
      <PageHeader title="Employee strength" crumbs={['HR', 'Report']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2, mb: 2 }}>
        <StatCard label="Headcount" value={d.headcount} />
        <StatCard label="Active" value={d.active} color="#1E8E3E" />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 2 }}>
        <CountChart title="By branch" data={d.by_branch} />
        <CountChart title="By designation" data={d.by_designation} />
        <CountChart title="By department" data={d.by_department} />
      </Box>
    </Box>
  );
}

// ------------------------------------------------------------------ legal
const STAGES = ['Notice sent', 'Reply awaited', 'Suit filed', 'Hearing', 'Decree', 'Execution', 'Settled', 'Closed'];

export function LegalDashboard() {
  const q = useQuery({ queryKey: ['legal-dash'], queryFn: () => get('/legal/dashboard') });
  const d: any = q.data;
  if (!d) return null;
  return (
    <Box>
      <PageHeader title="Legal dashboard" crumbs={['Legal']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, mb: 2 }}>
        <StatCard label="Legal cases" value={d.cases} />
        <StatCard label="Suit-filed (SF) tickets" value={d.suit_files} color="#C62828" />
        <StatCard label="Overdue under legal" value={inr(d.overdue_amount)} color="#B45309" />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2 }}>
        <CountChart title="Cases by stage" data={d.by_stage.map((x: any) => ({ name: x.stage, count: x.count }))} />
        <Section title="Upcoming hearings">
          {d.upcoming_hearings.length === 0 && <Typography color="text.secondary">None</Typography>}
          {d.upcoming_hearings.map((h: any) => (
            <Box key={h.case_no} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
              <Typography variant="body2">{h.case_no} · {h.member}</Typography>
              <Typography variant="body2" color="text.secondary">{fmtDate(h.next_hearing)}</Typography>
            </Box>
          ))}
        </Section>
      </Box>
    </Box>
  );
}

export function LegalProspectReport() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const [row, setRow] = useState<any>(null);
  const [v, setV] = useState({ stage: '', court: '', next_hearing: '', note: '' });
  const cfg = ENTITY_PAGES['/legal-prospect/legal-prospect-report'];
  return (
    <Box>
      <PageHeader title="Legal prospect report" crumbs={['Legal', 'Legal prospect']} />
      <RecordsTable
        cfg={cfg}
        extraActions={(r) =>
          can(user, 'legal', 'edit') ? (
            <Button size="small" onClick={() => { setRow(r); setV({ stage: r.stage, court: r.court === '-' ? '' : r.court ?? '', next_hearing: r.next_hearing ?? '', note: '' }); }}>
              Move stage
            </Button>
          ) : null
        }
      />
      <Dialog open={!!row} onClose={() => setRow(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Case {row?.case_no} - {row?.member}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '16px !important' }}>
          <TextField select label="Stage" value={v.stage} onChange={(e) => setV({ ...v, stage: e.target.value })}>
            {STAGES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <TextField label="Court" value={v.court} onChange={(e) => setV({ ...v, court: e.target.value })} helperText="Required from 'Suit filed' onwards" />
          <TextField type="date" label="Next hearing" value={v.next_hearing} onChange={(e) => setV({ ...v, next_hearing: e.target.value })} InputLabelProps={{ shrink: true }} />
          <TextField label="Note" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRow(null)}>Cancel</Button>
          <Button variant="contained" color="secondary" onClick={async () => { if (await act(() => post(`/legal/prospects/${row.id}/stage`, v), `Case moved to ${v.stage}`)) setRow(null); }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function SuitCaseWise() {
  const q = useList('sf-case', '/legal/suit-case-wise');
  return (
    <Box>
      <PageHeader title="SF case-wise report" crumbs={['Legal', 'Legal prospect']} />
      <DataTable
        columns={[
          { key: 'case_no', label: 'Case no' }, { key: 'member', label: 'Member' }, { key: 'stage', label: 'Stage' }, { key: 'court', label: 'Court' },
          { key: 'overdue_amount', label: 'Claim', align: 'right', render: (r) => inr(Number(r.overdue_amount)) },
          { key: 'next_hearing', label: 'Next hearing', render: (r) => fmtDate(r.next_hearing) }, { key: 'advocate', label: 'Advocate' },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="sf-case-wise"
      />
    </Box>
  );
}

export function SubscriberWise() {
  const q = useList('sf-sub', '/legal/subscriber-wise');
  return (
    <Box>
      <PageHeader title="SF subscriber-wise report" crumbs={['Legal', 'Legal prospect']} />
      <DataTable
        rowKey={(r) => r.enrollment_id}
        columns={[
          { key: 'member', label: 'Subscriber' }, { key: 'member_code', label: 'Code' }, { key: 'phone', label: 'Phone' },
          { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
          { key: 'prize_amount', label: 'Prize taken', align: 'right', render: (r) => (r.prize_amount ? inr(r.prize_amount) : '-') },
          { key: 'outstanding', label: 'Outstanding', align: 'right', render: (r) => inr(r.outstanding, 2) },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="sf-subscriber-wise"
      />
    </Box>
  );
}
