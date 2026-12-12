import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ChatOutlinedIcon from '@mui/icons-material/ChatOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import MicNoneIcon from '@mui/icons-material/MicNone';
import CallIcon from '@mui/icons-material/Call';
import PhoneDisabledIcon from '@mui/icons-material/PhoneDisabled';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { api, errMsg, get, patch } from '../../api/client';
import { KeyValue, PageHeader, Section, StatusChip } from '../../components/common';
import FormDialog from '../../components/FormDialog';
import { duration, fmtDate, fmtDateTime, titleCase } from '../../format';
import { notify } from '../../store/ui';
import { tokens } from '../../theme';
import { useDialer } from './dialerStore';
import { AttachmentDialog, CommentDialog } from './LeadDialogs';

const KIND_COLOR: Record<string, string> = {
  call: tokens.success,
  disposition: tokens.primary,
  comment: tokens.link,
  attachment: '#8E44AD',
  voice: '#8E44AD',
  allocation: tokens.secondary,
  status: '#999',
  whatsapp: '#25D366',
  sms: '#555',
  email: '#555',
};

function AudioPlayer({ actId }: { actId: number }) {
  const [url, setUrl] = useState('');
  const load = async () => {
    const r = await api.get(`/crm/activities/${actId}/file`, { responseType: 'blob' });
    setUrl(URL.createObjectURL(r.data));
  };
  return url ? <audio controls src={url} style={{ height: 32 }} /> : <Button size="small" onClick={load}>Play</Button>;
}

function FileLink({ actId, name }: { actId: number; name: string }) {
  const open = async () => {
    const r = await api.get(`/crm/activities/${actId}/file`, { responseType: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(r.data);
    a.download = name;
    a.click();
  };
  return (
    <Button size="small" startIcon={<AttachFileIcon />} onClick={open}>
      {name}
    </Button>
  );
}

export default function LeadPage() {
  const { id } = useParams();
  const leadId = Number(id);
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['lead', leadId], queryFn: () => get(`/crm/leads/${leadId}`) });
  const { setLead, openDispose, calling } = useDialer();
  const [tab, setTab] = useState(0);
  const [comment, setComment] = useState(false);
  const [attach, setAttach] = useState<'attachment' | 'voice' | null>(null);
  const [edit, setEdit] = useState(false);
  const lead = data?.lead;

  useEffect(() => {
    if (lead && !calling) setLead({ id: lead.id, code: lead.code, name: lead.name, phone: lead.phone, status: lead.status, calls_remaining: lead.calls_remaining });
  }, [lead?.id, lead?.status, lead?.calls_remaining]);

  if (isLoading) return <Typography>Loading…</Typography>;
  if (error || !lead) return <Alert severity="error">Lead not found</Alert>;
  const acts: any[] = data.activities;
  const comms = acts.filter((a) => ['call', 'disposition', 'whatsapp', 'sms', 'email', 'voice'].includes(a.kind));

  const saveEdit = async (v: Record<string, any>) => {
    try {
      await patch(`/crm/leads/${leadId}`, v);
      notify('Lead details updated');
      qc.invalidateQueries({ queryKey: ['lead', leadId] });
      setEdit(false);
    } catch (e) {
      notify(errMsg(e), 'error');
    }
  };

  return (
    <Box>
      <PageHeader
        title={`Report - ${lead.code}`}
        crumbs={['CRM', 'Lists', titleCase(lead.status), lead.code]}
        actions={
          <>
            <Button startIcon={<ArrowBackIcon />} onClick={() => nav(-1)}>Back</Button>
            {lead.status === 'active' && (
              <Button variant="contained" color="secondary" startIcon={<AssignmentTurnedInOutlinedIcon />} onClick={() => openDispose(true)} data-tour="lead-dispose">
                Dispose lead
              </Button>
            )}
            {lead.status === 'converted' && (
              <Button variant="contained" startIcon={<PersonAddAlt1OutlinedIcon />} onClick={() => nav(`/member-entry?fromLead=${lead.id}`)} data-tour="lead-enrol">
                Create member
              </Button>
            )}
          </>
        }
      />
      <Grid container spacing={2}>
        <Grid item xs={12} lg={5}>
          <Section
            title="Member details"
            tour="lead-details"
            actions={
              <Tooltip title="Edit">
                <IconButton size="small" onClick={() => setEdit(true)} aria-label="edit lead"><EditOutlinedIcon fontSize="small" /></IconButton>
              </Tooltip>
            }
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <Avatar sx={{ bgcolor: tokens.primary, width: 48, height: 48 }}>{lead.name[0]}</Avatar>
              <Box>
                <Typography variant="h6">{lead.name}</Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <StatusChip value={lead.status} />
                  {lead.tag && <StatusChip value={lead.tag} />}
                  {lead.status === 'active' && (
                    <Chip size="small" variant="outlined" label={`${lead.calls_remaining} call remaining`} />
                  )}
                </Box>
              </Box>
            </Box>
            <KeyValue
              cols={2}
              items={[
                ['Contact', lead.phone],
                ['Alternate contact', lead.alt_phone || '-'],
                ['Email', lead.email],
                ['Address', `${lead.address}, ${lead.city}`],
                ['Product', lead.product],
                ['Initiator', lead.initiator],
                ['Wings / Department', lead.wing],
                ['Branch', lead.branch_code],
                ['Campaign', `${lead.campaign} (${lead.channel})`],
                ['Allocated person', lead.allocated_name || 'Un-allocated'],
                ['Assigned date', fmtDate(lead.assigned_date)],
                ['Stage', lead.stage ? titleCase(lead.stage) : 'New'],
                ['Next follow-up date', fmtDate(lead.next_followup_date)],
                ['Converted scheme', lead.converted_scheme ?? '-'],
                ['Remarks', lead.remarks || '-'],
              ]}
            />
          </Section>
        </Grid>
        <Grid item xs={12} lg={7}>
          <Card data-tour="lead-activity">
            <Box sx={{ display: 'flex', alignItems: 'center', borderBottom: `1px solid ${tokens.border}`, pr: 1, flexWrap: 'wrap' }}>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} textColor="secondary" indicatorColor="secondary" sx={{ mr: 'auto' }}>
                <Tab label="Activity logs" />
                <Tab label="Communication history" />
              </Tabs>
              <Button size="small" startIcon={<ChatOutlinedIcon />} onClick={() => setComment(true)} data-tour="lead-add-comment">Add comment</Button>
              <Button size="small" startIcon={<AttachFileIcon />} onClick={() => setAttach('attachment')} data-tour="lead-add-attachment">Add attachment</Button>
              <Button size="small" startIcon={<MicNoneIcon />} onClick={() => setAttach('voice')} data-tour="lead-add-voice">Add Voice</Button>
            </Box>
            <CardContent sx={{ maxHeight: 560, overflow: 'auto' }}>
              <List dense>
                {(tab === 0 ? acts : comms).map((a) => (
                  <ListItem key={a.id} alignItems="flex-start" divider>
                    <ListItemAvatar sx={{ minWidth: 40 }}>
                      {a.kind === 'call' ? (
                        <CallIcon sx={{ color: KIND_COLOR.call }} />
                      ) : a.kind === 'disposition' && a.data?.connected === false ? (
                        <PhoneDisabledIcon sx={{ color: tokens.error }} />
                      ) : (
                        <FiberManualRecordIcon sx={{ color: KIND_COLOR[a.kind] ?? '#999', fontSize: 14, mt: 0.5, ml: 0.5 }} />
                      )}
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.text}</Typography>
                          {a.duration_sec > 0 && <Chip size="small" label={duration(a.duration_sec)} />}
                        </Box>
                      }
                      secondary={
                        <>
                          {titleCase(a.kind)} · {a.created_by} · {fmtDateTime(a.created_at)}
                          {a.kind === 'voice' && a.has_file && <Box sx={{ mt: 0.5 }}><AudioPlayer actId={a.id} /></Box>}
                          {a.kind === 'attachment' && a.has_file && <Box><FileLink actId={a.id} name={a.file_name} /></Box>}
                          {a.kind === 'call' && !a.has_file && (
                            <Typography variant="caption" display="block" color="text.secondary">
                              Call recording: not available in training (calls are simulated)
                            </Typography>
                          )}
                        </>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <CommentDialog leadId={leadId} open={comment} onClose={() => setComment(false)} />
      <AttachmentDialog leadId={leadId} kind={attach} onClose={() => setAttach(null)} />
      <FormDialog
        open={edit}
        title="Edit member details"
        onClose={() => setEdit(false)}
        onSubmit={saveEdit}
        initial={lead}
        fields={[
          { name: 'name', label: 'Name', required: true },
          { name: 'phone', label: 'Contact', type: 'phone', required: true },
          { name: 'alt_phone', label: 'Alternate contact', type: 'phone' },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'address', label: 'Address', full: true },
          { name: 'city', label: 'City' },
          { name: 'product', label: 'Product', type: 'select', options: ['3x30', '4x40', '5x25', '6x40', '9x60', '25x50'] },
          { name: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
      />
    </Box>
  );
}
