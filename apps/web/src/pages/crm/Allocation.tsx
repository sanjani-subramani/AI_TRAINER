import { useState } from 'react';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { get } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import { PageHeader } from '../../components/common';
import { duration } from '../../format';
import { AllocateDialog, MoveDialog } from './AllocationDialogs';
import { can, useAuth } from '../../store/auth';

export function Allocation() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const { data, isFetching } = useQuery({ queryKey: ['crm-employees', {}], queryFn: () => get('/crm/employees') });
  const camps = useQuery({ queryKey: ['campaigns'], queryFn: () => get('/crm/campaigns') });
  const [camp, setCamp] = useState<any>(null);
  const [moveFor, setMoveFor] = useState<number[] | null>(null);
  const rows = (data ?? []).filter((e: any) => ['Telecaller', 'DSR executive'].includes(e.designation) || e.is_self);

  const moveAll = async (empId: number) => {
    const r = await get('/crm/leads', { allocated_to: empId, status: 'active', size: 500 });
    setMoveFor(r.items.map((x: any) => x.id));
  };

  const cols: Column<any>[] = [
    { key: 'code', label: 'Emp ID' },
    { key: 'name', label: 'Employee' },
    { key: 'designation', label: 'Designation' },
    { key: 'branch_code', label: 'Branch' },
    { key: 'zone', label: 'Zone' },
    { key: 'route', label: 'Route' },
    { key: 'active', label: 'Active', align: 'right' },
    { key: 'in_progress', label: 'In progress', align: 'right' },
    { key: 'converted', label: 'Converted', align: 'right' },
    { key: 'void', label: 'Void', align: 'right' },
    { key: 'inactive', label: 'Inactive', align: 'right' },
    {
      key: 'act',
      label: '',
      render: (r) => (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" onClick={(e) => { e.stopPropagation(); nav(`/crm/list/active?mine=${r.is_self ? '1' : ''}`); }}>View</Button>
          {can(user, 'crm', 'edit') && r.active > 0 && (
            <Button size="small" variant="outlined" onClick={(e) => { e.stopPropagation(); moveAll(r.id); }}>Move</Button>
          )}
        </Box>
      ),
    },
  ];
  return (
    <Box>
      <PageHeader title="Allocation" crumbs={['CRM', 'Allocation']} />
      <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }} data-tour="allocation-campaign">
        <TextField select label="Allocate from campaign" value={camp?.id ?? ''} sx={{ minWidth: 300 }} onChange={(e) => setCamp((camps.data ?? []).find((c: any) => c.id === Number(e.target.value)))}>
          {(camps.data ?? []).filter((c: any) => c.unallocated > 0).map((c: any) => (
            <MenuItem key={c.id} value={c.id}>{c.name} ({c.unallocated} un-allocated)</MenuItem>
          ))}
        </TextField>
        <Button variant="contained" color="secondary" disabled={!camp || !can(user, 'crm', 'create')} onClick={() => setCamp({ ...camp, open: true })}>
          Allocate
        </Button>
      </Box>
      <DataTable title="Lead count per employee" columns={cols} rows={rows} loading={isFetching} exportName={`allocation-${dayjs().format('DDMMYYYY')}`} />
      <AllocateDialog open={!!camp?.open} campaign={camp} onClose={() => setCamp(null)} onDone={() => qc.invalidateQueries()} />
      <MoveDialog open={!!moveFor} leadIds={moveFor ?? []} onClose={() => setMoveFor(null)} onDone={() => qc.invalidateQueries()} />
    </Box>
  );
}

export function DailySales() {
  const [day, setDay] = useState(dayjs().format('YYYY-MM-DD'));
  const { data, isFetching } = useQuery({ queryKey: ['daily-sales', day], queryFn: () => get('/crm/daily-sales', { day }) });
  const cols: Column<any>[] = [
    { key: 'employee', label: 'Employee' },
    { key: 'branch', label: 'Branch' },
    { key: 'calls', label: 'Total calls', align: 'right' },
    { key: 'connected', label: 'Connected', align: 'right' },
    { key: 'not_connected', label: 'Not connected', align: 'right' },
    { key: 'in_progress', label: 'In progress', align: 'right' },
    { key: 'Hot', label: 'Hot', align: 'right' },
    { key: 'Warm', label: 'Warm', align: 'right' },
    { key: 'Cold', label: 'Cold', align: 'right' },
    { key: 'lost', label: 'Lost', align: 'right' },
    { key: 'converted', label: 'Converted', align: 'right' },
    { key: 'talk_time', label: 'Talk time', align: 'right', value: (r) => duration(r.talk_time) },
  ];
  return (
    <Box>
      <PageHeader title="Daily sales report" crumbs={['CRM', 'Daily sales report']} />
      <TextField type="date" label="Date" value={day} onChange={(e) => setDay(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ mb: 2 }} />
      <DataTable columns={cols} rows={data?.rows ?? []} loading={isFetching} rowKey={(r) => r.employee_id} exportName={`daily-sales-${day}`} emptyText="No calls disposed on this date. Dispose some leads and come back." />
    </Box>
  );
}
