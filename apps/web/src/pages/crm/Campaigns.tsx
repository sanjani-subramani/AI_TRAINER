import { useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { api, errMsg, get } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import { PageHeader } from '../../components/common';
import { fmtDate } from '../../format';
import { notify } from '../../store/ui';
import { can, useAuth } from '../../store/auth';
import { CHANNEL_COLORS } from './CrmDashboards';
import { AllocateDialog } from './AllocationDialogs';

const SAMPLE_CSV = 'name,phone,email,city,product\nSample Person,9876500001,sample1@example.com,Bengaluru,3x30\nSample Person Two,9876500002,,Mysuru,5x25\n';

export function AddCampaignDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const meta = useQuery({ queryKey: ['crm-meta'], queryFn: () => get('/crm/meta') });
  const [v, setV] = useState({ name: '', category: '', priority: 'Medium', created_date: dayjs().format('YYYY-MM-DD'), description: '', logo_color: '#072E77' });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const save = async () => {
    setErr('');
    if (!v.name.trim() || !v.category) return setErr('Campaign name and category are required');
    const fd = new FormData();
    Object.entries(v).forEach(([k, x]) => fd.append(k, x));
    fd.set('logo_color', CHANNEL_COLORS[v.category] ?? v.logo_color);
    if (file) fd.append('leads_file', file);
    try {
      const r = (await api.post('/crm/campaigns', fd)).data;
      notify(`Campaign ${r.code} created${r.leads_added ? ` with ${r.leads_added} leads` : ''}`);
      qc.invalidateQueries();
      setV({ ...v, name: '', description: '' });
      setFile(null);
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  const sample = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: 'text/csv' }));
    a.download = 'leads-template.csv';
    a.click();
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add new campaign</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField label="Campaign name *" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} sx={{ gridColumn: '1 / -1' }} inputProps={{ 'data-tour': 'campaign-name' }} />
          <TextField select label="Category *" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>
            {(meta.data?.channels ?? []).map((c: string) => (
              <MenuItem key={c} value={c}>{c}</MenuItem>
            ))}
          </TextField>
          <TextField select label="Priority" value={v.priority} onChange={(e) => setV({ ...v, priority: e.target.value })}>
            {['High', 'Medium', 'Low'].map((p) => (
              <MenuItem key={p} value={p}>{p}</MenuItem>
            ))}
          </TextField>
          <TextField type="date" label="Created date" value={v.created_date} onChange={(e) => setV({ ...v, created_date: e.target.value })} InputLabelProps={{ shrink: true }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2">Logo</Typography>
            <Avatar sx={{ bgcolor: CHANNEL_COLORS[v.category] ?? v.logo_color }}>{(v.category || v.name || '?')[0]}</Avatar>
          </Box>
          <TextField label="Description" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} multiline minRows={2} sx={{ gridColumn: '1 / -1' }} />
        </Box>
        <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, border: '2px dashed #E3E3E3', borderRadius: 2, p: 2, mt: 2, cursor: 'pointer' }} data-tour="campaign-upload">
          <CloudUploadOutlinedIcon color="secondary" />
          <Box>
            <Typography>{file ? file.name : 'Upload leads (CSV: name, phone, email, city, product)'}</Typography>
            <Typography variant="caption" color="text.secondary">Use fake practice data only.</Typography>
          </Box>
          <input hidden type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} data-testid="campaign-csv" />
        </Box>
        <Button size="small" onClick={sample} sx={{ mt: 1 }}>Download CSV template</Button>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="secondary" onClick={save} data-testid="campaign-save">Save</Button>
      </DialogActions>
    </Dialog>
  );
}

export function Campaigns() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const { data, isFetching } = useQuery({ queryKey: ['campaigns'], queryFn: () => get('/crm/campaigns') });
  const [open, setOpen] = useState(false);
  const [assign, setAssign] = useState<any>(null);
  const cols: Column<any>[] = [
    { key: 'code', label: 'ID' },
    {
      key: 'name',
      label: 'Campaign',
      render: (r) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ bgcolor: r.logo_color, width: 28, height: 28, fontSize: 13 }}>{r.category[0]}</Avatar>
          {r.name}
        </Box>
      ),
    },
    { key: 'category', label: 'Category' },
    { key: 'priority', label: 'Priority', render: (r) => <Chip size="small" label={r.priority} color={r.priority === 'High' ? 'error' : r.priority === 'Medium' ? 'warning' : 'default'} variant="outlined" /> },
    { key: 'created_date', label: 'Created date', value: (r) => fmtDate(r.created_date) },
    { key: 'total', label: 'Total', align: 'right' },
    { key: 'unallocated', label: 'Un-allocated', align: 'right' },
    { key: 'active', label: 'Active', align: 'right' },
    { key: 'Hot', label: 'Hot', align: 'right' },
    { key: 'Warm', label: 'Warm', align: 'right' },
    { key: 'Cold', label: 'Cold', align: 'right' },
    { key: 'converted', label: 'Converted', align: 'right' },
    {
      key: 'actions',
      label: '',
      render: (r) =>
        r.unallocated > 0 && can(user, 'crm', 'create') ? (
          <Button size="small" variant="outlined" color="secondary" onClick={(e) => { e.stopPropagation(); setAssign(r); }}>Assign</Button>
        ) : null,
    },
  ];
  const active = (data ?? []).filter((c: any) => c.active).slice(0, 6);
  return (
    <Box>
      <PageHeader
        title="Campaigns"
        crumbs={['CRM', 'Campaigns']}
        actions={can(user, 'crm', 'create') && <Button variant="contained" color="secondary" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-tour="campaign-add">Add new campaign</Button>}
      />
      <Typography variant="subtitle1" sx={{ mb: 1 }}>Active campaign list</Typography>
      <Grid container spacing={2} sx={{ mb: 2 }} data-tour="campaign-cards">
        {active.map((c: any) => (
          <Grid item xs={12} sm={6} lg={4} key={c.id}>
            <Card onClick={() => nav(`/crm/list/active?campaign=${c.id}`)} sx={{ cursor: 'pointer', '&:hover': { borderColor: 'secondary.main' } }}>
              <CardContent>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', mb: 1.5 }}>
                  <Avatar sx={{ bgcolor: c.logo_color }}>{c.category[0]}</Avatar>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{c.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{c.category} · {c.total} leads</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip size="small" label={`Hot ${c.Hot}`} sx={{ bgcolor: '#FDECEC', color: '#C62828' }} />
                  <Chip size="small" label={`Warm ${c.Warm}`} sx={{ bgcolor: '#FFF3E0', color: '#B45309' }} />
                  <Chip size="small" label={`Cold ${c.Cold}`} sx={{ bgcolor: '#E3F2FD', color: '#1565C0' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <DataTable columns={cols} rows={data ?? []} loading={isFetching} onRowClick={(r) => nav(`/crm/list/active?campaign=${r.id}`)} exportName="campaigns" />
      <AddCampaignDialog open={open} onClose={() => setOpen(false)} />
      <AllocateDialog open={!!assign} campaign={assign} onClose={() => setAssign(null)} onDone={() => qc.invalidateQueries()} />
    </Box>
  );
}
