import { useEffect, useState } from 'react';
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
  MenuItem,
  Step,
  StepLabel,
  Stepper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { errMsg, get, patch, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import { KeyValue, PageHeader, Section, StatusChip } from '../../components/common';
import { fmtDate, inr, titleCase } from '../../format';
import { notify } from '../../store/ui';
import { can, useAuth } from '../../store/auth';
import { MODE_LABEL, useAct, useList } from './shared';

export function MemberList() {
  const nav = useNavigate();
  const user = useAuth((s) => s.user);
  const q = useList('members', '/ops/members');
  const cols: Column<any>[] = [
    { key: 'code', label: 'Member code' },
    { key: 'name', label: 'Name' },
    { key: 'member_type', label: 'Type', render: (r) => titleCase(r.member_type) },
    { key: 'phone', label: 'Phone' },
    { key: 'city', label: 'City' },
    { key: 'branch_code', label: 'Branch' },
    { key: 'chits', label: 'Chits', align: 'right' },
    { key: 'kyc_status', label: 'KYC', render: (r) => <StatusChip value={r.kyc_status} /> },
    { key: 'created_at', label: 'Joined', render: (r) => fmtDate(r.created_at) },
  ];
  return (
    <Box>
      <PageHeader title="Member list" />
      <DataTable
        columns={cols}
        rows={q.data ?? []}
        loading={q.isLoading}
        onRowClick={(r) => nav(`/member-view/${r.id}`)}
        exportName="members"
        tour="member-table"
        toolbar={
          can(user, 'operation', 'create') ? (
            <Button variant="contained" color="secondary" size="small" startIcon={<PersonAddAlt1OutlinedIcon />} onClick={() => nav('/member-entry')} data-tour="member-add">
              Add member
            </Button>
          ) : undefined
        }
      />
    </Box>
  );
}

const EMPTY = {
  member_type: 'individual', company_type: '', name: '', joint_name: '', phone: '', email: '', dob: '', gender: '', address: '', city: '', pincode: '',
  aadhaar: '', pan: '', occupation: 'Employee', employer: '', monthly_income: '', nominee_name: '', nominee_relation: '', nominee_phone: '', branch_code: 'YPR',
};
const STEPS = ['Member type', 'Personal details', 'KYC', 'Occupation', 'Nominee'];

/** Member entry: individual / joint / company, KYC, occupation and nominee. ?fromLead=<id> pre-fills from a converted CRM lead. */
export function MemberEntry() {
  const nav = useNavigate();
  const { id } = useParams();
  const [sp] = useSearchParams();
  const fromLead = sp.get('fromLead');
  const [v, setV] = useState<Record<string, any>>(EMPTY);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const branches = useList('branches', '/branches');
  useEffect(() => {
    if (id) get(`/ops/members/${id}`).then((m) => setV({ ...EMPTY, ...Object.fromEntries(Object.entries(m).map(([k, x]) => [k, x ?? ''])) }));
    else if (fromLead)
      get(`/crm/leads/${fromLead}`).then(({ lead }) =>
        setV((o) => ({ ...o, name: lead.name, phone: lead.phone, email: lead.email ?? '', address: lead.address ?? '', city: lead.city ?? '', branch_code: lead.branch_code || 'YPR' })),
      );
  }, [id, fromLead]);
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });
  const T = (k: string, label: string, extra: any = {}) => (
    <TextField label={label} value={v[k] ?? ''} onChange={set(k)} fullWidth inputProps={{ 'aria-label': label, 'data-tour': `member-${k}` }} {...extra} />
  );
  const check = (s: number): string => {
    if (s === 0 && v.member_type === 'company' && !v.company_type) return 'Choose the company type';
    if (s === 1) {
      if (!v.name.trim()) return 'Name is required';
      if (!/^[6-9]\d{9}$/.test(v.phone)) return 'Phone must be a 10-digit mobile number starting 6-9';
      if (v.member_type === 'joint' && !v.joint_name.trim()) return 'Joint member name is required';
      if (v.pincode && !/^\d{6}$/.test(v.pincode)) return 'Pincode must be 6 digits';
    }
    if (s === 2) {
      if (v.pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(v.pan.toUpperCase())) return 'PAN format: ABCDE1234F';
      if (v.aadhaar && !/^(\d{12}|X{4}-X{4}-\d{4})$/.test(v.aadhaar.replace(/\s/g, ''))) return 'Aadhaar must be 12 digits';
    }
    if (s === 4 && v.member_type !== 'company' && !v.nominee_name.trim()) return 'Nominee name is required';
    return '';
  };
  const next = () => {
    const e = check(step);
    setErr(e);
    if (!e) setStep(step + 1);
  };
  const save = async () => {
    for (let s = 0; s < STEPS.length; s++) {
      const e = check(s);
      if (e) {
        setStep(s);
        return setErr(e);
      }
    }
    const body = { ...v, monthly_income: Number(v.monthly_income || 0), dob: v.dob || null, company_type: v.company_type || null, joint_name: v.joint_name || null,
      pan: (v.pan || '').toUpperCase(), lead_id: fromLead ? Number(fromLead) : v.lead_id || null };
    try {
      const r = id ? await patch(`/ops/members/${id}`, body) : await post('/ops/members', body);
      notify(`Member ${r.code} saved${r.kyc_status === 'verified' ? ' - KYC complete' : ' - KYC pending'}`);
      nav(`/member-view/${r.id}`);
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Box>
      <PageHeader title={id ? 'Edit member' : 'Member entry'} crumbs={['Operation', 'Member']} />
      {fromLead && <Alert severity="info" sx={{ mb: 2 }}>Pre-filled from CRM lead #{fromLead}. Complete KYC and nominee, then enrol the member in a group.</Alert>}
      <Card>
        <CardContent>
          <Stepper activeStep={step} alternativeLabel sx={{ mb: 3 }}>
            {STEPS.map((s, i) => (
              <Step key={s} onClick={() => i < step && setStep(i)} sx={{ cursor: i < step ? 'pointer' : 'default' }}>
                <StepLabel>{s}</StepLabel>
              </Step>
            ))}
          </Stepper>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 2, minHeight: 160 }}>
            {step === 0 && (
              <>
                <Box sx={{ gridColumn: '1 / -1' }}>
                  <ToggleButtonGroup exclusive color="secondary" value={v.member_type} onChange={(_, x) => x && setV({ ...v, member_type: x })} data-tour="member-type">
                    <ToggleButton value="individual">Individual</ToggleButton>
                    <ToggleButton value="joint">Joint</ToggleButton>
                    <ToggleButton value="company">Company</ToggleButton>
                  </ToggleButtonGroup>
                </Box>
                {v.member_type === 'company' &&
                  T('company_type', 'Company type *', {
                    select: true,
                    children: ['proprietorship', 'partnership', 'others'].map((x) => (
                      <MenuItem key={x} value={x}>
                        {titleCase(x)}
                      </MenuItem>
                    )),
                  })}
                {T('branch_code', 'Branch', {
                  select: true,
                  children: (branches.data ?? []).map((b: any) => (
                    <MenuItem key={b.code} value={b.code}>
                      {b.code} - {b.name}
                    </MenuItem>
                  )),
                })}
              </>
            )}
            {step === 1 && (
              <>
                {T('name', v.member_type === 'company' ? 'Company name *' : 'Full name *')}
                {v.member_type === 'joint' && T('joint_name', 'Joint member name *')}
                {T('phone', 'Mobile *')}
                {T('email', 'Email')}
                {v.member_type !== 'company' && T('dob', 'Date of birth', { type: 'date', InputLabelProps: { shrink: true } })}
                {v.member_type !== 'company' &&
                  T('gender', 'Gender', { select: true, children: ['Male', 'Female', 'Other'].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>) })}
                {T('address', 'Address')}
                {T('city', 'City')}
                {T('pincode', 'Pincode')}
              </>
            )}
            {step === 2 && (
              <>
                {T('aadhaar', 'Aadhaar number', { helperText: 'Training: type any 12 digits. Stored masked (XXXX-XXXX-1234).' })}
                {T('pan', 'PAN', { helperText: 'Format ABCDE1234F' })}
                <Alert severity="info" sx={{ gridColumn: '1 / -1' }}>KYC becomes "verified" only when both Aadhaar and PAN are given. A member must be KYC verified before enrolment.</Alert>
              </>
            )}
            {step === 3 && (
              <>
                {T('occupation', 'Occupation', { select: true, children: ['Employee', 'Business', 'Other'].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>) })}
                {T('employer', v.occupation === 'Business' ? 'Business name' : 'Employer')}
                {T('monthly_income', 'Monthly income (₹)', { type: 'number' })}
              </>
            )}
            {step === 4 && (
              <>
                {T('nominee_name', v.member_type === 'company' ? 'Nominee / authorised person' : 'Nominee name *')}
                {T('nominee_relation', 'Relation', { select: true, children: ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Partner', 'Other'].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>) })}
                {T('nominee_phone', 'Nominee phone')}
              </>
            )}
          </Box>
          {err && <Alert severity="error" sx={{ mt: 2 }}>{err}</Alert>}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
            <Button variant="outlined" onClick={() => (step ? setStep(step - 1) : nav(-1))}>
              {step ? 'Back' : 'Cancel'}
            </Button>
            {step < STEPS.length - 1 ? (
              <Button variant="contained" color="secondary" onClick={next} data-tour="member-next">
                Next
              </Button>
            ) : (
              <Button variant="contained" color="secondary" onClick={save} data-tour="member-save">
                Save member
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export function MemberView() {
  const { id } = useParams();
  const nav = useNavigate();
  const user = useAuth((s) => s.user);
  const q = useQuery({ queryKey: ['member', id], queryFn: () => get(`/ops/members/${id}`) });
  const [enrol, setEnrol] = useState(false);
  const m = q.data;
  if (q.isError) return <Alert severity="warning">Member not found in your practice data.</Alert>;
  if (!m) return null;
  return (
    <Box>
      <PageHeader
        title={`${m.name} (${m.code})`}
        crumbs={['Operation', 'Member']}
        actions={
          can(user, 'operation', 'create') && (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" onClick={() => nav(`/member-entry/${m.id}`)}>Edit</Button>
              <Button variant="contained" color="secondary" onClick={() => setEnrol(true)} data-tour="member-enrol">
                Enrol in group
              </Button>
            </Box>
          )
        }
      />
      <Section title="Member details">
        <KeyValue
          cols={4}
          items={[
            ['Type', titleCase(m.member_type) + (m.company_type ? ` (${titleCase(m.company_type)})` : '')], ['Phone', m.phone], ['Email', m.email || '-'], ['Branch', m.branch_code],
            ['Joint member', m.joint_name || '-'], ['Date of birth', fmtDate(m.dob)], ['Address', `${m.address}, ${m.city} ${m.pincode}`], ['KYC', <StatusChip key="k" value={m.kyc_status} />],
            ['Aadhaar', m.aadhaar || '-'], ['PAN', m.pan || '-'], ['Occupation', `${m.occupation}${m.employer ? ' - ' + m.employer : ''}`], ['Monthly income', inr(m.monthly_income)],
            ['Nominee', m.nominee_name || '-'], ['Relation', m.nominee_relation || '-'], ['Nominee phone', m.nominee_phone || '-'], ['From lead', m.lead_id ? `#${m.lead_id}` : '-'],
          ]}
        />
      </Section>
      <Section title={`View all chits (${m.chits_list.length})`} tour="member-chits">
        <DataTable
          dense
          rowKey={(r) => r.enrollment_id}
          columns={[
            { key: 'group', label: 'Group' },
            { key: 'ticket_no', label: 'Ticket', align: 'right' },
            { key: 'scheme', label: 'Scheme' },
            { key: 'chit_value', label: 'Chit value', align: 'right', render: (r) => inr(r.chit_value) },
            { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
            { key: 'paid', label: 'Paid', align: 'right', render: (r) => inr(r.paid) },
            { key: 'outstanding', label: 'Due today', align: 'right', render: (r) => inr(r.outstanding) },
            { key: 'prize_amount', label: 'Prize', align: 'right', render: (r) => (r.prize_amount ? `${inr(r.prize_amount)} (M${r.prized_month})` : '-') },
            { key: 'agreement_status', label: 'Agreement', render: (r) => <StatusChip value={r.agreement_status} /> },
          ]}
          rows={m.chits_list}
        />
      </Section>
      <Section title="Recent receipts">
        <DataTable
          dense
          columns={[
            { key: 'receipt_no', label: 'Receipt no' },
            { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => inr(r.amount) },
            { key: 'mode', label: 'Mode', render: (r) => MODE_LABEL[r.mode] ?? r.mode },
            { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
          ]}
          rows={m.receipts}
        />
      </Section>
      {enrol && <EnrolDialog member={m} onClose={() => setEnrol(false)} />}
    </Box>
  );
}

function EnrolDialog({ member, onClose }: { member: any; onClose: () => void }) {
  const act = useAct();
  const groups = useList('groups', '/ops/groups');
  const agents = useList('agents', '/ops/agents');
  const [g, setG] = useState<any>('');
  const [agent, setAgent] = useState<any>('');
  const open = (groups.data ?? []).filter((x: any) => x.vacant > 0 && x.status !== 'closed');
  const sel = open.find((x: any) => x.id === g);
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Enrol {member.name} in a group</DialogTitle>
      <DialogContent>
        {member.kyc_status !== 'verified' && <Alert severity="warning" sx={{ mb: 2 }}>KYC is pending - add Aadhaar and PAN first (Edit).</Alert>}
        <Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
          <TextField select label="Group with vacant tickets" value={g} onChange={(e) => setG(e.target.value)} inputProps={{ 'data-tour': 'enrol-group' }}>
            {open.map((x: any) => (
              <MenuItem key={x.id} value={x.id}>
                {x.code} - {x.scheme} - {inr(x.chit_value)} - {x.vacant} vacant ({x.status})
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="Collection agent" value={agent} onChange={(e) => setAgent(e.target.value)}>
            {(agents.data ?? []).map((a: any) => (
              <MenuItem key={a.id} value={a.id}>
                {a.name} ({a.branch})
              </MenuItem>
            ))}
          </TextField>
          {sel && (
            <Typography variant="body2" color="text.secondary">
              Monthly installment {inr(sel.installment)} for {sel.duration_months} months. Dues are created from month {Math.max(1, sel.current_month)}.
            </Typography>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color="secondary"
          disabled={!g}
          data-tour="enrol-save"
          onClick={async () => {
            const r = await act(() => post(`/ops/members/${member.id}/enrol`, { group_id: g, agent_id: agent || null }), (x: any) => `Enrolled in ${x.group}, ticket ${x.ticket_no}`);
            if (r) onClose();
          }}
        >
          Enrol
        </Button>
      </DialogActions>
    </Dialog>
  );
}
