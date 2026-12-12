import { useState } from 'react';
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
  TextField,
  Typography,
} from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { get, patch, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import { ConfirmDialog, KeyValue, PageHeader, StatusChip } from '../../components/common';
import { fmtDate, fmtDateTime, inr } from '../../format';
import { can, useAuth } from '../../store/auth';
import { PromptDialog, useAct, useList } from './shared';

const TITLES: Record<string, string> = { '1': 'Post auction', '2': 'Live auction', '3': 'SB list' };

/** #/auction/auctioninformation/1|2|3 */
export function AuctionPage() {
  const { tab = '1' } = useParams();
  const loc = useLocation();
  const nav = useNavigate();
  const audit = new URLSearchParams(loc.search).get('PageFrom') === 'audit';
  const q = useList('auctions', '/auctions', { tab });
  const [detail, setDetail] = useState<number | null>(null);
  const user = useAuth((s) => s.user);
  const act = useAct();
  const [cancel, setCancel] = useState<any>(null);

  let cols: Column<any>[];
  if (tab === '3') {
    cols = [
      { key: 'member', label: 'Member' },
      { key: 'phone', label: 'Phone' },
      { key: 'group', label: 'Group', value: (r) => `${r.group} / T${r.ticket_no}` },
      { key: 'prized_month', label: 'Prized month', align: 'right' },
      { key: 'prize_amount', label: 'Prize amount', align: 'right', render: (r) => inr(r.prize_amount) },
      { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      { key: 'guarantor_status', label: 'Guarantor', render: (r) => <StatusChip value={r.guarantor_status} /> },
      { key: 'payable_released', label: 'Payable', render: (r) => (r.payable_released ? 'Released' : 'Not yet') },
    ];
  } else {
    cols = [
      { key: 'group', label: 'Group' },
      { key: 'scheme', label: 'Scheme' },
      { key: 'month_no', label: 'Month', align: 'right' },
      { key: 'auction_date', label: 'Auction date', render: (r) => fmtDate(r.auction_date) },
      { key: 'kind', label: 'Type', render: (r) => (r.kind === 're_auction' ? 'Re-auction' : r.kind === 'foreman' ? 'Foreman' : 'Normal') },
      { key: 'min_bid', label: 'Min bid', align: 'right', render: (r) => inr(r.min_bid) },
      ...(tab === '1'
        ? ([
            { key: 'winning_bid', label: 'Winning bid', align: 'right', render: (r: any) => (r.winning_bid != null ? inr(r.winning_bid) : '-') },
            { key: 'winner', label: 'Prized subscriber', value: (r: any) => (r.winner ? `${r.winner} (T${r.winner_ticket})` : r.kind === 'foreman' ? 'Foreman (company)' : '-') },
            { key: 'dividend_per_member', label: 'Dividend', align: 'right', render: (r: any) => inr(r.dividend_per_member, 2) },
            { key: 'prize_amount', label: 'Prize amount', align: 'right', render: (r: any) => inr(r.prize_amount) },
          ] as Column<any>[])
        : []),
      { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
    ];
    if (tab === '1' && can(user, 'operation', 'edit') && !audit)
      cols.push({
        key: '_a', label: 'Action',
        render: (r) => r.status === 'completed' && r.kind !== 'foreman' ? (
          <Button size="small" color="error" onClick={(e) => { e.stopPropagation(); setCancel(r); }}>Bid cancel</Button>
        ) : null,
      });
  }
  return (
    <Box>
      <PageHeader title={(audit ? 'Audit - ' : '') + TITLES[tab]} crumbs={['Operation', 'Auction']} />
      {tab === '2' && <Alert severity="info" sx={{ mb: 2 }}>Click an auction to set the minimum bid, start it, take bids from non-prized (NPS) members and close it. Training: auctions can be run before their calendar date.</Alert>}
      {tab === '3' && <Alert severity="info" sx={{ mb: 2 }}>SB = prized subscriber whose prize money is not yet paid. Next steps: minute form → guarantor → approval → secondary approval → Generate payable → payment voucher.</Alert>}
      <DataTable
        columns={cols}
        rows={q.data ?? []}
        loading={q.isLoading}
        rowKey={(r) => r.id ?? r.enrollment_id}
        onRowClick={tab === '3' ? (r) => nav('/document-dept-gaurantor?pageFrom=navPage&ticket=' + r.enrollment_id) : (r) => setDetail(r.id)}
        exportName={`auction-${tab}`}
        tour={`auction-table-${tab}`}
      />
      {detail && <AuctionDialog id={detail} onClose={() => setDetail(null)} />}
      <PromptDialog
        open={!!cancel}
        title={`Bid cancel after allocation - ${cancel?.group} month ${cancel?.month_no}`}
        label="Reason"
        help="The winner goes back to NPS and a re-auction is scheduled."
        submitText="Cancel bid"
        onClose={() => setCancel(null)}
        onSubmit={(reason) => act(() => post(`/auctions/${cancel.id}/cancel`, { reason }), 'Auction cancelled - re-auction scheduled')}
      />
    </Box>
  );
}

function AuctionDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useQuery({ queryKey: ['auction', id], queryFn: () => get(`/auctions/${id}`), refetchInterval: 4000 });
  const [bid, setBid] = useState({ enrollment_id: '' as any, amount: '' });
  const [minBid, setMinBid] = useState(false);
  const [closing, setClosing] = useState(false);
  const a = q.data;
  const canEdit = can(user, 'operation', 'edit');
  if (!a) return null;
  const top = a.bids.find((b: any) => b.status === 'active');
  const preview = top
    ? (() => {
        const commission = (a.chit_value * a.commission_pct) / 100;
        return { prize: a.chit_value - top.amount, dividend: Math.max(0, top.amount - commission) / a.members_count };
      })()
    : null;
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <GavelIcon color="secondary" /> {a.group} · month {a.month_no} <StatusChip value={a.status} />
      </DialogTitle>
      <DialogContent dividers>
        <KeyValue
          cols={4}
          items={[
            ['Chit value', inr(a.chit_value)], ['Auction date', fmtDate(a.auction_date)], ['Minimum bid', inr(a.min_bid)], ['Maximum bid', inr(a.max_bid)],
            ...(a.status === 'completed'
              ? ([
                  ['Winning bid', inr(a.winning_bid)], ['Prized subscriber', a.winner ? `${a.winner} (T${a.winner_ticket})` : 'Foreman'],
                  ['Commission + GST', `${inr(a.foreman_commission)} + ${inr(a.gst_on_commission)}`], ['Dividend / member', inr(a.dividend_per_member, 2)],
                  ['Prize amount', inr(a.prize_amount)],
                ] as [string, any][])
              : []),
            ...(a.cancel_reason ? ([['Cancel reason', a.cancel_reason]] as [string, any][]) : []),
          ]}
        />
        {a.status === 'live' && canEdit && (
          <Card variant="outlined" sx={{ mt: 2 }}>
            <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }} data-tour="live-bid">
              <Typography variant="subtitle2">Place bid</Typography>
              <TextField select size="small" label="Bidder (NPS ticket)" value={bid.enrollment_id} onChange={(e) => setBid({ ...bid, enrollment_id: e.target.value })} sx={{ minWidth: 260 }}>
                {a.eligible.map((e: any) => <MenuItem key={e.enrollment_id} value={e.enrollment_id}>T{e.ticket_no} - {e.member}</MenuItem>)}
              </TextField>
              <TextField size="small" type="number" label="Bid amount (discount ₹)" value={bid.amount} onChange={(e) => setBid({ ...bid, amount: e.target.value })} helperText={top ? `Must be above ${inr(top.amount)}` : `At least ${inr(a.min_bid)}`} inputProps={{ 'data-tour': 'bid-amount' }} />
              <Button
                variant="contained"
                color="secondary"
                disabled={!bid.enrollment_id || !bid.amount}
                data-tour="bid-submit"
                onClick={async () => {
                  const r = await act(() => post(`/auctions/${id}/bids`, { enrollment_id: bid.enrollment_id, amount: Number(bid.amount) }), 'Bid accepted');
                  if (r) setBid({ enrollment_id: '', amount: '' });
                }}
              >
                Bid
              </Button>
            </CardContent>
          </Card>
        )}
        {preview && a.status === 'live' && (
          <Alert severity="info" sx={{ mt: 2 }}>
            If closed now: winner gets {inr(preview.prize)} (chit value − bid). Dividend ≈ {inr(preview.dividend, 2)} per member (bid − foreman commission, shared by all members).
          </Alert>
        )}
        <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Bids ({a.bids.length})</Typography>
        <DataTable
          dense
          columns={[
            { key: 'ticket_no', label: 'Ticket', align: 'right' },
            { key: 'member', label: 'Member' },
            { key: 'amount', label: 'Bid', align: 'right', render: (r) => inr(r.amount) },
            { key: 'created_at', label: 'Time', render: (r) => fmtDateTime(r.created_at) },
            { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
            {
              key: '_a', label: '',
              render: (r) => a.status === 'live' && r.status === 'active' && canEdit ? (
                <Button size="small" color="error" onClick={() => act(() => post(`/auctions/${id}/bids/${r.id}/cancel`, {}), 'Bid cancelled')}>Cancel bid</Button>
              ) : null,
            },
          ]}
          rows={a.bids}
        />
      </DialogContent>
      <DialogActions>
        {a.status === 'scheduled' && canEdit && (
          <>
            <Button onClick={() => setMinBid(true)} data-tour="min-bid-btn">Set minimum bid</Button>
            <Button variant="contained" color="secondary" onClick={() => act(() => post(`/auctions/${id}/start`, {}), 'Auction is live')} data-tour="auction-start">
              Start auction
            </Button>
          </>
        )}
        {a.status === 'live' && canEdit && (
          <Button variant="contained" color="secondary" onClick={() => setClosing(true)} data-tour="auction-close">
            Close auction
          </Button>
        )}
        <Button onClick={onClose}>Close window</Button>
      </DialogActions>
      <PromptDialog
        open={minBid}
        title="Minimum bid"
        label={`Amount (${inr(a.min_bid_floor)} – ${inr(a.max_bid)})`}
        onClose={() => setMinBid(false)}
        onSubmit={(v) => act(() => patch(`/auctions/${id}/min-bid`, { min_bid: Number(v) }), 'Minimum bid updated')}
      />
      <ConfirmDialog
        open={closing}
        onClose={() => setClosing(false)}
        title="Close the auction?"
        body={top ? `Highest bid ${inr(top.amount)} by T${top.ticket_no} ${top.member} wins. This action cannot be undone.` : 'There are no bids yet.'}
        onConfirm={() => act(() => post(`/auctions/${id}/close`, {}), (r: any) => `Auction closed. Prize ${inr(r.prize)}, dividend ${inr(r.dividend, 2)} per member`)}
      />
    </Dialog>
  );
}
