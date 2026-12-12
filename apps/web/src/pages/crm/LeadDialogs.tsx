import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { useQueryClient } from '@tanstack/react-query';
import { api, errMsg, post } from '../../api/client';
import { notify } from '../../store/ui';
import { duration } from '../../format';

export function CommentDialog({ leadId, open, onClose }: { leadId: number; open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (open) {
      setText('');
      setErr('');
    }
  }, [open]);
  const save = async () => {
    try {
      await post(`/crm/leads/${leadId}/comment`, { text });
      notify('Comment added');
      qc.invalidateQueries({ queryKey: ['lead', leadId] });
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add comment</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <TextField autoFocus label="Comment" value={text} onChange={(e) => setText(e.target.value)} fullWidth multiline minRows={4} inputProps={{ 'aria-label': 'comment text' }} />
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="secondary" disabled={!text.trim()} onClick={save}>Save</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Add attachment (file) or Add Voice (record in the browser with MediaRecorder, or upload an audio file). */
export function AttachmentDialog({ leadId, kind, onClose }: { leadId: number; kind: 'attachment' | 'voice' | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const [blobUrl, setBlobUrl] = useState('');
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number>();

  useEffect(() => {
    if (kind) {
      setFile(null);
      setNote('');
      setErr('');
      setSecs(0);
      setBlobUrl('');
    }
    return () => window.clearInterval(timer.current);
  }, [kind]);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => chunks.current.push(e.data);
      r.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'audio/webm' });
        setFile(new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' }));
        setBlobUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      r.start();
      rec.current = r;
      setRecording(true);
      setSecs(0);
      timer.current = window.setInterval(() => setSecs((s) => s + 1), 1000);
    } catch {
      setErr('Microphone not available. You can upload an audio file instead.');
    }
  };
  const stopRec = () => {
    rec.current?.stop();
    setRecording(false);
    window.clearInterval(timer.current);
  };

  const save = async () => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('note', note);
    fd.append('kind', kind!);
    fd.append('duration_sec', String(secs));
    try {
      await api.post(`/crm/leads/${leadId}/attachment`, fd);
      notify(kind === 'voice' ? 'Voice note added' : 'Attachment added');
      qc.invalidateQueries({ queryKey: ['lead', leadId] });
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <Dialog open={!!kind} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{kind === 'voice' ? 'Add Voice' : 'Add attachment'}</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        {kind === 'voice' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            {!recording ? (
              <Button variant="contained" color="secondary" startIcon={<MicIcon />} onClick={startRec}>Record</Button>
            ) : (
              <Button variant="contained" color="error" startIcon={<StopIcon />} onClick={stopRec}>Stop</Button>
            )}
            <Typography>{duration(secs)}</Typography>
            {blobUrl && <audio controls src={blobUrl} />}
          </Box>
        )}
        <Box
          component="label"
          sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', border: '2px dashed #E3E3E3', borderRadius: 2, p: 3, cursor: 'pointer', mb: 2 }}
        >
          <CloudUploadOutlinedIcon color="secondary" sx={{ fontSize: 40 }} />
          <Typography>{file ? file.name : kind === 'voice' ? 'or upload an audio file' : 'Click to choose a file (PDF, image, document - max 15 MB)'}</Typography>
          <input
            hidden
            type="file"
            accept={kind === 'voice' ? 'audio/*' : '.pdf,.png,.jpg,.jpeg,.webp,.csv,.txt,.doc,.docx,.xlsx'}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            data-testid="attachment-input"
          />
        </Box>
        <TextField label="Note" value={note} onChange={(e) => setNote(e.target.value)} fullWidth />
        <Typography variant="caption" color="text.secondary">Files stay on this training server only.</Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="secondary" disabled={!file || recording} onClick={save}>Upload</Button>
      </DialogActions>
    </Dialog>
  );
}

const TEMPLATES: Record<string, string> = {
  whatsapp: 'Hello {name}, thank you for your interest in Kodachadri Chits. Sharing the details of the {product} scheme as discussed.',
  sms: 'Dear {name}, thanks for speaking with KCPL. Our executive will call you on the follow-up date. -KCPL',
  email: 'Dear {name},\n\nThank you for your interest in our chit schemes. Please find the scheme details attached.\n\nRegards,\nKCPL',
};

export function MessageDialog({ leadId, channel, onClose, name = 'Customer', product = '' }: { leadId: number; channel: 'whatsapp' | 'sms' | 'email' | null; onClose: () => void; name?: string; product?: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState('');
  useEffect(() => {
    if (channel) setText(TEMPLATES[channel].replace('{name}', name).replace('{product}', product || 'chit'));
  }, [channel]);
  const send = async () => {
    try {
      await post(`/crm/leads/${leadId}/message`, { channel, text });
      notify(`${channel?.toUpperCase()} logged (simulated - nothing was sent)`, 'info');
      qc.invalidateQueries({ queryKey: ['lead', leadId] });
      onClose();
    } catch (e) {
      notify(errMsg(e), 'error');
    }
  };
  return (
    <Dialog open={!!channel} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{channel === 'whatsapp' ? 'WhatsApp' : channel === 'sms' ? 'SMS' : 'Email'}</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>Training mode: the message is only saved in the activity log. Nothing is sent.</Alert>
        <TextField value={text} onChange={(e) => setText(e.target.value)} fullWidth multiline minRows={4} />
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="secondary" onClick={send} disabled={!text.trim()}>Send (simulated)</Button>
      </DialogActions>
    </Dialog>
  );
}
