import { useEffect, useState } from 'react';
import { Box, Button, FormControlLabel, MenuItem, Switch, TextField } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../../components/DataTable';
import { PageHeader, StatusChip } from '../../components/common';
import { get } from '../../api/client';
import { fmtDate, titleCase } from '../../format';
import { AllocateDialog, MoveDialog } from './AllocationDialogs';
import { can, useAuth } from '../../store/auth';

const TITLES: Record<string, string> = {
  unallocated: 'Un-allocated',
  active: 'Active',
  converted: 'Converted',
  void: 'Void',
  inactive: 'Inactive',
};

export default function LeadList() {
  const { status = 'active' } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<(string | number)[]>([]);
  const [allocOpen, setAllocOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const mine = sp.get('mine') === '1';
  const followup = sp.get('followup') === '1';
  const campaign = sp.get('campaign') ?? '';
  const tag = sp.get('tag') ?? '';
  const camps = useQuery({ queryKey: ['campaigns'], queryFn: () => get('/crm/campaigns') });

  useEffect(() => {
    setPage(0);
    setSelected([]);
  }, [status, mine, followup, campaign, tag]);

  const params = { status, page: page + 1, size, q: q || undefined, mine: mine || undefined, followup_due: followup || undefined, campaign_id: campaign || undefined, tag: tag || undefined, sort: followup ? 'followup' : 'code' };
  const { data, isFetching } = useQuery({ queryKey: ['leads', params], queryFn: () => get('/crm/leads', params) });

  const setParam = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n);
  };

  const cols: Column<any>[] = [
    { key: 'code', label: 'Lead ID' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Contact' },
    { key: 'campaign', label: 'Campaign' },
    { key: 'channel', label: 'Channel' },
    { key: 'product', label: 'Product' },
    { key: 'branch_code', label: 'Branch' },
    { key: 'allocated_name', label: 'Allocated to', value: (r) => r.allocated_name || '-' },
    { key: 'assigned_date', label: 'Assigned date', value: (r) => fmtDate(r.assigned_date) },
    { key: 'stage', label: 'Stage', value: (r) => (r.stage ? titleCase(r.stage) : 'New') },
    { key: 'tag', label: 'Tag', render: (r) => <StatusChip value={r.tag} />, value: (r) => r.tag },
    { key: 'next_followup_date', label: 'Next follow up', value: (r) => fmtDate(r.next_followup_date) },
    ...(status === 'active' ? [{ key: 'calls_remaining', label: 'Calls left' }] : []),
    ...(status === 'converted' ? [{ key: 'converted_scheme', label: 'Scheme' }] : []),
    { key: 'status', label: 'Status', render: (r: any) => <StatusChip value={r.status} />, value: (r: any) => r.status },
  ];

  const canAllocate = can(user, 'crm', 'create');

  return (
    <Box>
      <PageHeader
        title={`${TITLES[status] ?? status} list`}
        crumbs={['CRM', 'Lists', TITLES[status] ?? status]}
        actions={
          <>
            {status === 'unallocated' && canAllocate && (
              <Button variant="contained" color="secondary" disabled={!selected.length} onClick={() => setAllocOpen(true)} data-tour="list-allocate">
                Allocate ({selected.length})
              </Button>
            )}
            {['active', 'void', 'inactive'].includes(status) && canAllocate && (
              <Button variant="outlined" disabled={!selected.length} onClick={() => setMoveOpen(true)} data-tour="list-move">
                Move ({selected.length})
              </Button>
            )}
          </>
        }
      />
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField select label="Campaign" value={campaign} onChange={(e) => setParam('campaign', e.target.value)} sx={{ minWidth: 220 }}>
          <MenuItem value="">All campaigns</MenuItem>
          {(camps.data ?? []).map((c: any) => (
            <MenuItem key={c.id} value={String(c.id)}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>
        {status === 'active' && (
          <TextField select label="Tag" value={tag} onChange={(e) => setParam('tag', e.target.value)} sx={{ minWidth: 140 }}>
            <MenuItem value="">All</MenuItem>
            {['Hot', 'Warm', 'Cold', 'Other'].map((x) => (
              <MenuItem key={x} value={x}>{x}</MenuItem>
            ))}
          </TextField>
        )}
        {status !== 'unallocated' && (
          <FormControlLabel control={<Switch checked={mine} onChange={(e) => setParam('mine', e.target.checked ? '1' : '')} />} label="My leads only" data-tour="list-mine" />
        )}
        {status === 'active' && (
          <FormControlLabel control={<Switch checked={followup} onChange={(e) => setParam('followup', e.target.checked ? '1' : '')} />} label="Follow-ups due" />
        )}
      </Box>
      <DataTable
        tour="lead-table"
        columns={cols}
        rows={data?.items ?? []}
        loading={isFetching}
        total={data?.total ?? 0}
        page={page}
        pageSize={size}
        onPage={(p, s) => {
          setPage(p);
          setSize(s);
        }}
        search={q}
        onSearch={(v) => {
          setQ(v);
          setPage(0);
        }}
        selectable={status !== 'converted' && canAllocate}
        selected={selected}
        onSelect={setSelected}
        onRowClick={(r) => nav(`/crm/lead/${r.id}`)}
        exportName={`${status}-leads`}
      />
      <AllocateDialog
        open={allocOpen}
        leadIds={selected as number[]}
        onClose={() => setAllocOpen(false)}
        onDone={() => {
          setSelected([]);
          qc.invalidateQueries();
        }}
      />
      <MoveDialog
        open={moveOpen}
        leadIds={selected as number[]}
        onClose={() => setMoveOpen(false)}
        onDone={() => {
          setSelected([]);
          qc.invalidateQueries();
        }}
      />
    </Box>
  );
}
