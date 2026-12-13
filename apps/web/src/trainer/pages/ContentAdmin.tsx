import { useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, MenuItem, TextField } from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errMsg, get, post } from '../../api/client';
import DataTable from '../../components/DataTable';
import { ConfirmDialog, PageHeader } from '../../components/common';
import { fmtDateTime } from '../../format';
import { notify } from '../../store/ui';
import Markdown from '../Markdown';

export default function ContentAdmin() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['content'], queryFn: () => get('/trainer/content') });
  const [kind, setKind] = useState('all');
  const [view, setView] = useState<{ path: string; text: string } | null>(null);
  const [confirm, setConfirm] = useState<any>(null);
  const [lang, setLang] = useState('en');
  const fileRef = useRef<HTMLInputElement>(null);
  const rows = (list.data ?? []).filter((r: any) => kind === 'all' || r.kind === kind);
  const setStatus = async (row: any, status: string) => {
    await post(`/trainer/content/${row.id}/status`, { status });
    notify(status === 'approved' ? `Approved: ${row.title}` : `Moved back to draft: ${row.title}`);
    qc.invalidateQueries({ queryKey: ['content'] });
  };
  const upload = async (f: File) => {
    const fd = new FormData();
    fd.append('file', f);
    fd.append('lang', lang);
    try {
      const r = await api.post('/trainer/content/upload', fd);
      notify(`Uploaded as draft: ${r.data.path}`);
      qc.invalidateQueries({ queryKey: ['content'] });
    } catch (e) {
      notify(errMsg(e), 'error');
    }
  };
  const open = async (row: any) => {
    const r = await get('/trainer/content/raw', { path: row.path });
    setView(r);
  };
  return (
    <Box>
      <PageHeader
        title="Training content"
        crumbs={['AI Trainer', 'Content']}
        actions={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField select size="small" value={lang} onChange={(e) => setLang(e.target.value)} label="Language">
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="ta">Tamil</MenuItem>
              <MenuItem value="hi">Hindi</MenuItem>
              <MenuItem value="kn">Kannada</MenuItem>
            </TextField>
            <Button variant="contained" color="secondary" startIcon={<UploadFileIcon />} onClick={() => fileRef.current?.click()}>
              Upload lesson (.md)
            </Button>
            <input ref={fileRef} type="file" accept=".md" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} data-testid="content-upload" />
          </Box>
        }
      />
      <Alert severity="info" sx={{ mb: 2 }}>
        Every item starts as <b>Draft</b>. Trainees see a "Draft content" label until Kodachadri's manager and the supervisor approve it here.
        Scheme numbers come only from <code>content/facts/schemes.json</code> — the AI never makes up numbers.
      </Alert>
      <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
        {['all', 'lesson', 'quiz', 'tasks', 'tour', 'persona', 'scenario', 'facts'].map((k) => (
          <Chip key={k} label={k} color={kind === k ? 'secondary' : 'default'} onClick={() => setKind(k)} />
        ))}
      </Box>
      <DataTable
        rows={rows}
        loading={list.isLoading}
        exportName="training-content"
        columns={[
          { key: 'title', label: 'Title' },
          { key: 'kind', label: 'Type' },
          { key: 'lang', label: 'Lang' },
          { key: 'path', label: 'File' },
          { key: 'status', label: 'Status', render: (r: any) => <Chip size="small" color={r.status === 'approved' ? 'success' : 'warning'} label={r.status} /> },
          { key: 'approved_by', label: 'Approved by' },
          { key: 'updated_at', label: 'Updated', render: (r: any) => fmtDateTime(r.updated_at) },
          {
            key: 'actions',
            label: '',
            render: (r: any) => (
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Button size="small" onClick={() => open(r)}>View</Button>
                {r.status === 'draft' ? (
                  <Button size="small" color="success" onClick={() => setConfirm(r)} data-testid={`approve-${r.id}`}>Approve</Button>
                ) : (
                  <Button size="small" color="warning" onClick={() => setStatus(r, 'draft')}>Back to draft</Button>
                )}
              </Box>
            ),
          },
        ]}
      />
      <Dialog open={!!view} onClose={() => setView(null)} fullWidth maxWidth="md">
        <DialogTitle>{view?.path}</DialogTitle>
        <DialogContent>
          {view?.path.endsWith('.md') ? (
            <Markdown text={view.text.replace(/^---[\s\S]*?---\n/, '')} />
          ) : (
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{view?.text}</pre>
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!confirm}
        title="Approve this content?"
        body={`"${confirm?.title}" will be shown to trainees without the Draft label. Only approve after Kodachadri's manager has checked it.`}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          await setStatus(confirm, 'approved');
          setConfirm(null);
        }}
      />
    </Box>
  );
}
