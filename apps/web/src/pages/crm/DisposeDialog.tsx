import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ReplayIcon from '@mui/icons-material/Replay';
import PhoneDisabledIcon from '@mui/icons-material/PhoneDisabled';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import ChatOutlinedIcon from '@mui/icons-material/ChatOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import GraphicEqIcon from '@mui/icons-material/GraphicEq';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { errMsg, get, post } from '../../api/client';
import { notify } from '../../store/ui';
import { duration } from '../../format';
import { tokens } from '../../theme';
import { useDialer } from './dialerStore';
import { AttachmentDialog, MessageDialog } from './LeadDialogs';

type Connected = 'redial' | 'no' | 'yes' | '';
type Stage = 'in_progress' | 'lost' | 'converted' | '';

/**
 * "Dispose lead" - implemented exactly as CLAUDE.md section 7:
 * 1. Was call connected? Redial / Not connected / Yes connect (+ time elapsed)
 * 2. Not connected -> 10 reasons, "N call remaining", 3 failures -> Void
 * 3. Connected -> Stage In progress (Hot/Warm/Cold/Other + next follow-up) / Lost (reason + move to other campaign) / Converted (product)
 * 4. Action areas: Comments, Attachment, Call recording, WhatsApp, SMS, Email
 */
export default function DisposeDialog({ onDone }: { onDone?: (res: any) => void }) {
  const qc = useQueryClient();
  const { lead, disposeOpen, openDispose, lastDuration } = useDialer();
  const meta = useQuery({ queryKey: ['crm-meta'], queryFn: () => get('/crm/meta') });
  const camps = useQuery({ queryKey: ['campaigns'], queryFn: () => get('/crm/campaigns'), enabled: disposeOpen });
  const [connected, setConnected] = useState<Connected>('');
  const [reason, setReason] = useState('');
  const [stage, setStage] = useState<Stage>('');
  const [tag, setTag] = useState('');
  const [followup, setFollowup] = useState('');
  const [moveCampaign, setMoveCampaign] = useState<string>('');
  const [moveYes, setMoveYes] = useState<'yes' | 'no' | ''>('');
  const [scheme, setScheme] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attach, setAttach] = useState<'attachment' | 'voice' | null>(null);
  const [msg, setMsg] = useState<'whatsapp' | 'sms' | 'email' | null>(null);

  useEffect(() => {
    if (disposeOpen) {
      setConnected('');
      setReason('');
      setStage('');
      setTag('');
      setFollowup('');
      setMoveCampaign('');
      setMoveYes('');
      setScheme('');
      setComment('');
      setError('');
    }
  }, [disposeOpen]);

  if (!lead) return null;
  const m = meta.data;
  const remaining = lead.calls_remaining;

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const body: any = { connected, duration_sec: lastDuration, comment };
      if (connected === 'no') body.reason = reason;
      if (connected === 'yes') {
        body.stage = stage;
        if (stage === 'in_progress') Object.assign(body, { tag, next_followup_date: followup });
        if (stage === 'lost') Object.assign(body, { tag, move_campaign_id: moveYes === 'yes' ? Number(moveCampaign) : null });
        if (stage === 'converted') body.scheme = scheme;
      }
      const res = await post(`/crm/leads/${lead.id}/dispose`, body);
      const text =
        res.result === 'not_connected'
          ? res.status === 'void'
            ? 'Lead moved to Void after 3 failed attempts'
            : `Disposed as not connected. ${res.calls_remaining} call remaining`
          : res.result === 'redial'
            ? 'Redial - call the lead again'
            : `Lead disposed: ${res.result.replace('_', ' ')}`;
      notify(text, res.status === 'void' ? 'warning' : 'success');
      openDispose(false);
      qc.invalidateQueries();
      onDone?.(res);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const canSubmit =
    connected === 'redial' ||
    (connected === 'no' && reason) ||
    (connected === 'yes' &&
      ((stage === 'in_progress' && tag && followup) ||
        (stage === 'lost' && tag && (moveYes === 'no' || (moveYes === 'yes' && moveCampaign))) ||
        (stage === 'converted' && scheme)));

  const choice = (value: Connected, label: string, icon: JSX.Element, color: string) => (
    <Button
      variant={connected === value ? 'contained' : 'outlined'}
      onClick={() => {
        setConnected(value);
        setStage('');
        setTag('');
      }}
      startIcon={icon}
      data-tour={`dispose-${value}`}
      sx={{
        flex: 1,
        py: 1.25,
        borderColor: color,
        color: connected === value ? '#fff' : color,
        bgcolor: connected === value ? color : 'transparent',
        '&:hover': { bgcolor: connected === value ? color : color + '14', borderColor: color },
      }}
    >
      {label}
    </Button>
  );

  const tagChips = (tags: string[]) => (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }} data-tour="dispose-tags">
      {tags.map((tg) => (
        <Chip
          key={tg}
          label={tg}
          clickable
          onClick={() => setTag(tg)}
          color={tag === tg ? 'secondary' : 'default'}
          variant={tag === tg ? 'filled' : 'outlined'}
        />
      ))}
    </Box>
  );

  return (
    <Dialog open={disposeOpen} onClose={() => openDispose(false)} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{ mr: 'auto' }}>
          Dispose lead
          <Typography variant="caption" display="block" color="text.secondary">
            {lead.code} · {lead.name} · {lead.phone}
          </Typography>
        </Box>
        <Chip size="small" label={`Time elapsed ${duration(lastDuration)}`} />
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>
          Was call connected?
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          {choice('redial', 'Redial', <ReplayIcon />, tokens.primary)}
          {choice('no', 'Not connected', <PhoneDisabledIcon />, tokens.error)}
          {choice('yes', 'Yes connect', <PhoneInTalkIcon />, tokens.success)}
        </Box>

        {connected === 'no' && (
          <Box data-tour="dispose-reasons">
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle1" sx={{ mr: 'auto' }}>
                Reason
              </Typography>
              <Chip
                size="small"
                color={remaining <= 1 ? 'error' : 'warning'}
                label={`${remaining} call remaining`}
                data-testid="calls-remaining"
              />
            </Box>
            {remaining <= 1 && (
              <Alert severity="warning" sx={{ mb: 1 }}>
                This is the last attempt. If not connected, the lead moves to Void.
              </Alert>
            )}
            <RadioGroup value={reason} onChange={(e) => setReason(e.target.value)}>
              {(m?.not_connected_reasons ?? []).map((r: string) => (
                <FormControlLabel key={r} value={r} control={<Radio size="small" />} label={r} />
              ))}
            </RadioGroup>
          </Box>
        )}

        {connected === 'yes' && (
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
              Stage
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }} data-tour="dispose-stage">
              {[
                ['in_progress', 'In progress'],
                ['lost', 'Lost'],
                ['converted', 'Converted'],
              ].map(([v, l]) => (
                <Chip
                  key={v}
                  label={l}
                  clickable
                  color={stage === v ? 'primary' : 'default'}
                  variant={stage === v ? 'filled' : 'outlined'}
                  onClick={() => {
                    setStage(v as Stage);
                    setTag('');
                  }}
                />
              ))}
            </Box>
            {stage === 'in_progress' && (
              <>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                  Tag
                </Typography>
                {tagChips(m?.in_progress_tags ?? [])}
                <Typography variant="body2" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>
                  Next action
                </Typography>
                <TextField
                  type="date"
                  label="Next follow up date *"
                  value={followup}
                  onChange={(e) => setFollowup(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: dayjs().format('YYYY-MM-DD'), 'data-tour': 'dispose-followup', 'aria-label': 'Next follow up date' }}
                />
              </>
            )}
            {stage === 'lost' && (
              <>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                  Tag
                </Typography>
                {tagChips(m?.lost_tags ?? [])}
                <Typography variant="body2" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>
                  Next action: Move lead to other campaigns?
                </Typography>
                <RadioGroup row value={moveYes} onChange={(e) => setMoveYes(e.target.value as any)}>
                  <FormControlLabel value="yes" control={<Radio size="small" />} label="Yes" />
                  <FormControlLabel value="no" control={<Radio size="small" />} label="No" />
                </RadioGroup>
                {moveYes === 'yes' && (
                  <TextField select label="Campaign" value={moveCampaign} onChange={(e) => setMoveCampaign(e.target.value)} sx={{ minWidth: 280 }}>
                    {(camps.data ?? []).map((c: any) => (
                      <MenuItem key={c.id} value={String(c.id)}>
                        {c.name} ({c.category})
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </>
            )}
            {stage === 'converted' && (
              <TextField
                select
                label="Select product *"
                value={scheme}
                onChange={(e) => setScheme(e.target.value)}
                sx={{ minWidth: 240 }}
                helperText="Scheme code the customer agreed to join"
                inputProps={{ 'data-tour': 'dispose-product' }}
              >
                {(m?.schemes ?? []).map((s: string) => (
                  <MenuItem key={s} value={s}>
                    {s}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
        )}

        <Divider sx={{ my: 2 }} />
        <TextField label="Comments" value={comment} onChange={(e) => setComment(e.target.value)} fullWidth multiline minRows={2} />
        <Box sx={{ display: 'flex', gap: 0.5, mt: 1 }} data-tour="dispose-actions">
          <Tooltip title="Comments are saved with the disposition">
            <IconButton size="small"><ChatOutlinedIcon /></IconButton>
          </Tooltip>
          <Tooltip title="Attachment">
            <IconButton size="small" onClick={() => setAttach('attachment')} aria-label="add attachment"><AttachFileIcon /></IconButton>
          </Tooltip>
          <Tooltip title="Call recording (voice note)">
            <IconButton size="small" onClick={() => setAttach('voice')} aria-label="add call recording"><GraphicEqIcon /></IconButton>
          </Tooltip>
          <Tooltip title="WhatsApp (simulated)">
            <IconButton size="small" onClick={() => setMsg('whatsapp')} aria-label="whatsapp"><WhatsAppIcon sx={{ color: '#25D366' }} /></IconButton>
          </Tooltip>
          <Tooltip title="SMS (simulated)">
            <IconButton size="small" onClick={() => setMsg('sms')} aria-label="sms"><SmsOutlinedIcon /></IconButton>
          </Tooltip>
          <Tooltip title="Email (simulated)">
            <IconButton size="small" onClick={() => setMsg('email')} aria-label="email"><EmailOutlinedIcon /></IconButton>
          </Tooltip>
        </Box>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={() => openDispose(false)}>
          Cancel
        </Button>
        <Button variant="contained" color="secondary" disabled={!canSubmit || busy} onClick={submit} data-testid="dispose-submit" data-tour="dispose-submit">
          Submit
        </Button>
      </DialogActions>
      <AttachmentDialog leadId={lead.id} kind={attach} onClose={() => setAttach(null)} />
      <MessageDialog leadId={lead.id} channel={msg} onClose={() => setMsg(null)} />
    </Dialog>
  );
}
