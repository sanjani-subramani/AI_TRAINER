import { useState } from 'react';
import { Box, MenuItem, TextField } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { patch } from '../../api/client';
import DataTable from '../../components/DataTable';
import { PageHeader, StatCard, StatusChip } from '../../components/common';
import { fmtDate, inr } from '../../format';
import { can, useAuth } from '../../store/auth';
import { useAct, useList } from './shared';

export function EnrollmentReport() {
  const nav = useNavigate();
  const [from, setFrom] = useState('');
  const q = useList('enrol-report', '/ops/reports/enrollment', from ? { date_from: from } : undefined);
  const rows = q.data ?? [];
  return (
    <Box>
      <PageHeader title="Enrollment" crumbs={['Operation', 'Report']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, mb: 2 }}>
        <StatCard label="Enrolments" value={rows.length} />
        <StatCard label="Business (chit value)" value={inr(rows.reduce((s: number, r: any) => s + r.chit_value, 0))} />
        <StatCard label="Agreements to sign" value={rows.filter((r: any) => r.status === 'NPS').length} sub="non-prized tickets" />
      </Box>
      <DataTable
        rowKey={(r) => r.enrollment_id}
        columns={[
          { key: 'enrolled_date', label: 'Enrolled on', render: (r) => fmtDate(r.enrolled_date) },
          { key: 'member', label: 'Member' }, { key: 'member_code', label: 'Code' }, { key: 'group', label: 'Group' },
          { key: 'scheme', label: 'Scheme' }, { key: 'ticket_no', label: 'Ticket', align: 'right' }, { key: 'branch', label: 'Branch' },
          { key: 'chit_value', label: 'Chit value', align: 'right', render: (r) => inr(r.chit_value) },
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        ]}
        rows={rows}
        loading={q.isLoading}
        exportName="enrollment"
        onRowClick={(r) => nav(`/member-view/${r.member_id}`)}
        toolbar={<TextField size="small" type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />}
      />
    </Box>
  );
}

export function GroupBusiness() {
  const q = useList('group-business', '/ops/reports/group-business');
  const rows = q.data ?? [];
  return (
    <Box>
      <PageHeader title="Group business" crumbs={['Operation', 'Report']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, mb: 2 }}>
        <StatCard label="Business (enrolled chit value)" value={inr(rows.reduce((s: number, r: any) => s + r.business_value, 0))} />
        <StatCard label="Collected" value={inr(rows.reduce((s: number, r: any) => s + r.collected, 0))} color="#1E8E3E" />
        <StatCard label="Outstanding" value={inr(rows.reduce((s: number, r: any) => s + r.outstanding, 0))} color="#C62828" />
      </Box>
      <DataTable
        columns={[
          { key: 'code', label: 'Group' }, { key: 'scheme', label: 'Scheme' }, { key: 'branch_code', label: 'Branch' },
          { key: 'enrolled', label: 'Enrolled', value: (r) => `${r.enrolled}/${r.tickets}` },
          { key: 'business_value', label: 'Business', align: 'right', render: (r) => inr(r.business_value) },
          { key: 'collected', label: 'Collected', align: 'right', render: (r) => inr(r.collected) },
          { key: 'outstanding', label: 'Outstanding', align: 'right', render: (r) => inr(r.outstanding) },
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        ]}
        rows={rows}
        loading={q.isLoading}
        exportName="group-business"
      />
    </Box>
  );
}

export function AgreementList() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const [status, setStatus] = useState('pending');
  const q = useList('agreements', '/ops/agreements', { status });
  return (
    <Box>
      <PageHeader title="Agreement" crumbs={['Operation', 'Report']} />
      <DataTable
        rowKey={(r) => r.enrollment_id}
        tour="agreement-table"
        columns={[
          { key: 'member', label: 'Member' }, { key: 'member_code', label: 'Code' }, { key: 'group', label: 'Group' },
          { key: 'ticket_no', label: 'Ticket', align: 'right' }, { key: 'enrolled_date', label: 'Enrolled', render: (r) => fmtDate(r.enrolled_date) },
          { key: 'status', label: 'Ticket status', render: (r) => <StatusChip value={r.status} /> },
          {
            key: 'agreement_status', label: 'Agreement',
            render: (r) => can(user, 'operation', 'edit') ? (
              <TextField select size="small" value={r.agreement_status} onChange={(e) => act(() => patch(`/ops/agreements/${r.enrollment_id}`, { agreement_status: e.target.value }), 'Agreement updated')} sx={{ width: 130 }}>
                {['pending', 'signed', 'revise'].map((x) => <MenuItem key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</MenuItem>)}
              </TextField>
            ) : <StatusChip value={r.agreement_status} />,
          },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="agreements"
        toolbar={
          <TextField select size="small" label="Agreement" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ width: 140 }}>
            <MenuItem value="">All</MenuItem>
            {['pending', 'signed', 'revise'].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
          </TextField>
        }
      />
    </Box>
  );
}
