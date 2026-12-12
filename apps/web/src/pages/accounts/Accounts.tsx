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
  IconButton,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import dayjs from 'dayjs';
import { useLocation } from 'react-router-dom';
import { errMsg, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import { PageHeader, StatCard, StatusChip } from '../../components/common';
import { fmtDate, inr, titleCase } from '../../format';
import { notify, useUi } from '../../store/ui';
import { can, useAuth } from '../../store/auth';
import { useAct, useList } from '../ops/shared';

type Ledger = { id: number; name: string; nature: string; group: string; balance: number; opening_balance: number };
const CASH_BANK = ['Cash-in-hand', 'Bank accounts'];

interface VCfg {
  kind: string;
  title: string;
  dr: string;
  cr: string;
  drGroups?: string[];
  crGroups?: string[];
  drFixed?: string;
  crFixed?: string;
  gst?: boolean;
  tds?: boolean;
  note?: string;
}
const VOUCHERS: Record<string, VCfg> = {
  '/fd-list': { kind: 'fd', title: 'Add FD', dr: 'FD ledger', cr: 'Paid from bank', drGroups: ['Investments'], crGroups: ['Bank accounts'] },
  '/deposite-list': { kind: 'deposit', title: 'Bank deposit', dr: 'Deposit into (bank)', cr: 'From (cash)', drGroups: ['Bank accounts'], crGroups: ['Cash-in-hand'] },
  '/withdrawal-list': { kind: 'withdrawal', title: 'Bank withdrawal', dr: 'Into (cash)', cr: 'From (bank)', drGroups: ['Cash-in-hand'], crGroups: ['Bank accounts'] },
  '/general-payment-list': { kind: 'general_payment', title: 'General payment', dr: 'Expense / party ledger', cr: 'Paid from', crGroups: CASH_BANK, gst: true, tds: true, note: 'Cash payments above ₹10,000 to one party are blocked (pay by bank).' },
  '/petty-cash-list': { kind: 'petty', title: 'Petty cash payment', dr: 'Expense ledger', cr: 'Paid from', crFixed: 'Petty cash', note: 'Petty cash limit ₹5,000 per voucher (ASSUMPTION).' },
  '/general-receipt-list': { kind: 'general_receipt', title: 'General receipt', dr: 'Received into', cr: 'Income / party ledger', drGroups: CASH_BANK, gst: true },
  '/contra-voucher-list': { kind: 'contra', title: 'Contra voucher', dr: 'To (cash/bank)', cr: 'From (cash/bank)', drGroups: CASH_BANK, crGroups: CASH_BANK, note: 'Contra = money moving between cash and bank accounts only.' },
  '/expense-asset-list': { kind: 'expense', title: 'Add expense / asset', dr: 'Expense or asset ledger', cr: 'Paid from', crGroups: CASH_BANK, gst: true, tds: true },
};

function useLedgers() {
  return useList<Ledger>('ledgers', '/accounts/ledgers');
}

const voucherCols = (): Column<any>[] => [
  { key: 'voucher_no', label: 'Voucher no' },
  { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
  { key: 'kind', label: 'Type', render: (r) => titleCase(r.kind) },
  { key: 'particulars', label: 'Particulars', value: (r) => r.lines.map((l: any) => `${l.debit ? 'Dr' : 'Cr'} ${l.ledger}`).join(' · ') },
  { key: 'narration', label: 'Narration' },
  { key: 'amount', label: 'Amount', align: 'right', render: (r) => inr(r.amount, 2) },
  { key: 'posted', label: 'Posted', render: (r) => <StatusChip value={r.posted ? 'completed' : 'pending'} label={r.posted ? 'Posted' : 'Not posted'} /> },
];

export function VoucherPage() {
  const loc = useLocation();
  const cfg = VOUCHERS[loc.pathname];
  const user = useAuth((s) => s.user);
  const q = useList('vouchers', '/accounts/vouchers', { kind: cfg.kind });
  const led = useLedgers();
  const [open, setOpen] = useState(false);
  const qp = (groups?: string[], fixed?: string) =>
    (led.data ?? []).filter((l) => (fixed ? l.name === fixed : !groups || groups.includes(l.group))).map((l) => ({ value: l.name, label: `${l.name} (${l.group})` }));
  return (
    <Box>
      <PageHeader title={cfg.title} crumbs={['Accounts', 'Transaction']} />
      {cfg.note && <Alert severity="info" sx={{ mb: 2 }}>{cfg.note}</Alert>}
      <DataTable
        columns={voucherCols()}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName={cfg.kind}
        tour="voucher-table"
        toolbar={can(user, 'accounts', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)} data-tour="voucher-add">Add</Button> : undefined}
      />
      <FormDialog
        open={open}
        title={cfg.title}
        fields={[
          { name: 'voucher_date', label: 'Date', type: 'date', required: true },
          { name: 'amount', label: 'Amount (₹)', type: 'number', min: 1, required: true, tour: 'voucher-amount' },
          { name: 'debit_ledger', label: `Dr - ${cfg.dr}`, type: 'select', required: true, options: qp(cfg.drGroups, cfg.drFixed), tour: 'voucher-dr' },
          { name: 'credit_ledger', label: `Cr - ${cfg.cr}`, type: 'select', required: true, options: qp(cfg.crGroups, cfg.crFixed), tour: 'voucher-cr' },
          ...(cfg.gst ? [{ name: 'gst_amount', label: 'GST amount', type: 'number' as const, min: 0 }] : []),
          ...(cfg.tds ? [{ name: 'tds_amount', label: 'TDS deducted', type: 'number' as const, min: 0 }] : []),
          { name: 'narration', label: 'Narration', type: 'textarea', required: true },
          { name: 'post_now', label: 'Post now (otherwise it waits in Posting)', type: 'checkbox' },
        ]}
        initial={{ voucher_date: dayjs().format('YYYY-MM-DD'), credit_ledger: cfg.crFixed ?? '', post_now: true }}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          try {
            const r = await post('/accounts/vouchers', { ...v, kind: cfg.kind, amount: Number(v.amount), gst_amount: Number(v.gst_amount || 0), tds_amount: Number(v.tds_amount || 0) });
            notify(`${r.voucher_no} saved${r.posted ? ' and posted' : ' (not posted)'}`);
            q.refetch();
            led.refetch();
            setOpen(false);
          } catch (e) {
            notify(errMsg(e), 'error');
          }
        }}
      />
    </Box>
  );
}

export function JournalPage() {
  const user = useAuth((s) => s.user);
  const q = useList('vouchers', '/accounts/vouchers', { kind: 'journal' });
  const led = useLedgers();
  const act = useAct();
  const [open, setOpen] = useState(false);
  const blank = { ledger: '', debit: '', credit: '' };
  const [lines, setLines] = useState([{ ...blank }, { ...blank }]);
  const [head, setHead] = useState({ voucher_date: dayjs().format('YYYY-MM-DD'), narration: '' });
  const dr = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const cr = lines.reduce((s, l) => s + Number(l.credit || 0), 0);
  const upd = (i: number, k: string, val: string) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: val } : l)));
  return (
    <Box>
      <PageHeader title="Journal voucher" crumbs={['Accounts', 'Transaction']} />
      <DataTable
        columns={voucherCols()}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="journal"
        toolbar={can(user, 'accounts', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Add journal</Button> : undefined}
      />
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Journal voucher</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <TextField type="date" label="Date" value={head.voucher_date} onChange={(e) => setHead({ ...head, voucher_date: e.target.value })} InputLabelProps={{ shrink: true }} />
            <TextField fullWidth label="Narration" value={head.narration} onChange={(e) => setHead({ ...head, narration: e.target.value })} />
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Ledger</TableCell><TableCell align="right">Debit</TableCell><TableCell align="right">Credit</TableCell><TableCell /></TableRow>
            </TableHead>
            <TableBody>
              {lines.map((l, i) => (
                <TableRow key={i}>
                  <TableCell sx={{ width: '50%' }}>
                    <TextField select fullWidth size="small" value={l.ledger} onChange={(e) => upd(i, 'ledger', e.target.value)}>
                      {(led.data ?? []).map((x) => <MenuItem key={x.id} value={x.name}>{x.name} ({x.group})</MenuItem>)}
                    </TextField>
                  </TableCell>
                  <TableCell><TextField size="small" type="number" value={l.debit} disabled={!!l.credit} onChange={(e) => upd(i, 'debit', e.target.value)} /></TableCell>
                  <TableCell><TextField size="small" type="number" value={l.credit} disabled={!!l.debit} onChange={(e) => upd(i, 'credit', e.target.value)} /></TableCell>
                  <TableCell><IconButton size="small" disabled={lines.length <= 2} onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label="remove line"><DeleteOutlineIcon fontSize="small" /></IconButton></TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell><Button size="small" startIcon={<AddIcon />} onClick={() => setLines([...lines, { ...blank }])}>Add line</Button></TableCell>
                <TableCell align="right"><b>{inr(dr, 2)}</b></TableCell>
                <TableCell align="right"><b>{inr(cr, 2)}</b></TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
          {Math.abs(dr - cr) > 0.009 && <Alert severity="warning" sx={{ mt: 1 }}>Debit and credit must be equal (difference {inr(Math.abs(dr - cr), 2)}).</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="secondary"
            disabled={Math.abs(dr - cr) > 0.009 || dr === 0}
            onClick={async () => {
              const r = await act(() => post('/accounts/vouchers', { kind: 'journal', ...head, lines: lines.filter((l) => l.ledger).map((l) => ({ ledger: l.ledger, debit: Number(l.debit || 0), credit: Number(l.credit || 0) })) }), (x: any) => `${x.voucher_no} posted`);
              if (r) {
                setOpen(false);
                setLines([{ ...blank }, { ...blank }]);
              }
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function PostingPage() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const q = useList('unposted', '/accounts/vouchers', { posted: false });
  const [sel, setSel] = useState<(string | number)[]>([]);
  return (
    <Box>
      <PageHeader title="Posting" crumbs={['Accounts', 'Transaction']} />
      <Alert severity="info" sx={{ mb: 2 }}>Vouchers saved without posting do not appear in ledgers and reports until they are posted here.</Alert>
      <DataTable
        selectable
        selected={sel}
        onSelect={setSel}
        columns={voucherCols()}
        rows={q.data ?? []}
        loading={q.isLoading}
        toolbar={can(user, 'accounts', 'edit') ? (
          <Button variant="contained" color="secondary" size="small" disabled={!sel.length} onClick={async () => { if (await act(() => post('/accounts/vouchers/post', sel), (x: any) => `${x.posted} vouchers posted`)) setSel([]); }}>
            Post selected
          </Button>
        ) : undefined}
      />
    </Box>
  );
}

export function LedgerCreation() {
  const user = useAuth((s) => s.user);
  const q = useLedgers();
  const act = useAct();
  const [open, setOpen] = useState(false);
  const groups = Array.from(new Set((q.data ?? []).map((l) => l.group)));
  return (
    <Box>
      <PageHeader title="Group & Ledger creation" crumbs={['Accounts', 'Creation']} />
      <DataTable
        columns={[
          { key: 'name', label: 'Ledger' }, { key: 'group', label: 'Group' }, { key: 'nature', label: 'Nature' },
          { key: 'opening_balance', label: 'Opening', align: 'right', render: (r) => drcr(r.opening_balance) },
          { key: 'balance', label: 'Current balance', align: 'right', render: (r) => drcr(r.balance) },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="ledgers"
        toolbar={can(user, 'accounts', 'create') ? <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Create ledger</Button> : undefined}
      />
      <FormDialog
        open={open}
        title="Create ledger"
        fields={[
          { name: 'name', label: 'Ledger name', required: true },
          { name: 'nature', label: 'Nature', type: 'select', required: true, options: ['Assets', 'Liabilities', 'Income', 'Expenses', 'Equity'] },
          { name: 'group', label: 'Group (existing or new)', required: true, help: `Existing: ${groups.join(', ')}` },
          { name: 'opening_balance', label: 'Opening balance (+ debit / − credit)', type: 'number' },
        ]}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          if (await act(() => post('/accounts/ledgers', { ...v, opening_balance: Number(v.opening_balance || 0) }), 'Ledger created')) setOpen(false);
        }}
      />
    </Box>
  );
}

export const drcr = (v: number) => (Math.abs(v) < 0.005 ? inr(0) : `${inr(Math.abs(v), 2)} ${v > 0 ? 'Dr' : 'Cr'}`);

// ------------------------------------------------------------------ ledger view + books
const BOOKS: Record<string, { title: string; ledger?: string; bank?: boolean }> = {
  '/accountledger-view': { title: 'Ledger view' },
  '/cashledger-view': { title: 'Cash in hand', ledger: 'Cash in hand' },
  '/pettycashledger-view': { title: 'Petty cash', ledger: 'Petty cash' },
  '/chequeledger-view': { title: 'Cheque in hand', ledger: 'Cheque in hand' },
  '/bank-accountledger-view': { title: 'Bank book', bank: true },
};

export function LedgerStatement() {
  const loc = useLocation();
  const cfg = BOOKS[loc.pathname];
  const fy = useUi((s) => s.fy);
  const led = useLedgers();
  const [ledger, setLedger] = useState(cfg.ledger ?? (cfg.bank ? 'SBI current account' : 'Cash in hand'));
  const q = useList<any>('statement', '/accounts/statement', { ledger, fy });
  const s: any = q.data;
  const options = (led.data ?? []).filter((l) => (cfg.bank ? l.group === 'Bank accounts' : true));
  return (
    <Box key={loc.pathname}>
      <PageHeader title={cfg.title} crumbs={['Accounts']} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
        <StatCard label={`Opening (FY ${fy})`} value={s ? drcr(s.opening) : '-'} />
        <StatCard label="Total debit" value={s ? inr(s.total_debit, 2) : '-'} />
        <StatCard label="Total credit" value={s ? inr(s.total_credit, 2) : '-'} />
        <StatCard label="Closing" value={s ? drcr(s.closing) : '-'} color="#072E77" />
      </Box>
      <DataTable
        rowKey={(r) => `${r.voucher_id}-${r.debit}-${r.credit}`}
        columns={[
          { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
          { key: 'voucher_no', label: 'Voucher no' },
          { key: 'kind', label: 'Type', render: (r) => titleCase(r.kind) },
          { key: 'particulars', label: 'Particulars' },
          { key: 'narration', label: 'Narration' },
          { key: 'debit', label: 'Debit', align: 'right', render: (r) => (r.debit ? inr(r.debit, 2) : '') },
          { key: 'credit', label: 'Credit', align: 'right', render: (r) => (r.credit ? inr(r.credit, 2) : '') },
          { key: 'balance', label: 'Balance', align: 'right', render: (r) => drcr(r.balance) },
        ]}
        rows={s?.rows ?? []}
        loading={q.isLoading}
        exportName={`ledger-${ledger}`}
        toolbar={
          !cfg.ledger ? (
            <TextField select size="small" label="Ledger" value={ledger} onChange={(e) => setLedger(e.target.value)} sx={{ minWidth: 240 }}>
              {options.map((l) => <MenuItem key={l.id} value={l.name}>{l.name}</MenuItem>)}
            </TextField>
          ) : undefined
        }
      />
    </Box>
  );
}

// ------------------------------------------------------------------ financial reports
function Statement2({ left, right, lt, rt, ltot, rtot }: { left: any[]; right: any[]; lt: string; rt: string; ltot: number; rtot: number }) {
  const side = (title: string, rows: any[], total: number) => (
    <Card sx={{ flex: 1 }}>
      <CardContent>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>{title}</Typography>
        <Table size="small">
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={i}>
                <TableCell>{r.ledger ?? r.group}</TableCell>
                <TableCell align="right">{inr(r.amount, 2)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell><b>Total</b></TableCell>
              <TableCell align="right"><b>{inr(total, 2)}</b></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
  return (
    <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
      {side(lt, left, ltot)}
      {side(rt, right, rtot)}
    </Box>
  );
}

export function ProfitLoss() {
  const fy = useUi((s) => s.fy);
  const q = useList<any>('pl', '/accounts/p-l', { fy });
  const d: any = q.data;
  return (
    <Box>
      <PageHeader title={`P & L - FY ${fy}`} crumbs={['Accounts', 'Report']} />
      {d && (
        <>
          <Alert severity={d.net_profit >= 0 ? 'success' : 'warning'} sx={{ mb: 2 }}>
            Net {d.net_profit >= 0 ? 'profit' : 'loss'}: <b>{inr(Math.abs(d.net_profit), 2)}</b>
          </Alert>
          <Statement2 lt="Expenses" rt="Income" left={d.expenses} right={d.income} ltot={d.total_expenses} rtot={d.total_income} />
        </>
      )}
    </Box>
  );
}

export function BalanceSheet() {
  const fy = useUi((s) => s.fy);
  const q = useList<any>('bs', '/accounts/balance-sheet', { fy });
  const d: any = q.data;
  return (
    <Box>
      <PageHeader title={`Balance sheet - as on 31-03-${Number(fy.split('-')[0]) + 1}`} crumbs={['Accounts', 'Report']} />
      {d && (
        <>
          <Alert severity={d.balanced ? 'success' : 'error'} sx={{ mb: 2 }}>{d.balanced ? 'Balance sheet tallies.' : 'Balance sheet does not tally!'}</Alert>
          <Statement2 lt="Liabilities & capital" rt="Assets" left={d.liabilities} right={d.assets} ltot={d.total_liabilities} rtot={d.total_assets} />
        </>
      )}
    </Box>
  );
}

export function TrialBalance() {
  const fy = useUi((s) => s.fy);
  const q = useList<any>('tb', '/accounts/trial-balance', { fy });
  const d: any = q.data;
  return (
    <Box>
      <PageHeader title={`Trial balance - FY ${fy}`} crumbs={['Accounts', 'Report']} />
      {d && <Alert severity={d.balanced ? 'success' : 'error'} sx={{ mb: 2 }}>Total debit {inr(d.total_debit, 2)} · total credit {inr(d.total_credit, 2)} {d.balanced ? '- tallies' : '- does NOT tally'}</Alert>}
      <DataTable
        rowKey={(r) => r.ledger}
        columns={[
          { key: 'ledger', label: 'Ledger' }, { key: 'group', label: 'Group' }, { key: 'nature', label: 'Nature' },
          { key: 'debit', label: 'Debit', align: 'right', render: (r) => (r.debit ? inr(r.debit, 2) : '') },
          { key: 'credit', label: 'Credit', align: 'right', render: (r) => (r.credit ? inr(r.credit, 2) : '') },
        ]}
        rows={d?.rows ?? []}
        loading={q.isLoading}
        exportName="trial-balance"
      />
    </Box>
  );
}

export function DayBook() {
  const [on, setOn] = useState(dayjs().format('YYYY-MM-DD'));
  const q = useList('daybook', '/accounts/day-book', { on });
  return (
    <Box>
      <PageHeader title="Day book" crumbs={['Accounts', 'Report']} />
      <DataTable columns={voucherCols()} rows={q.data ?? []} loading={q.isLoading} exportName="day-book" toolbar={<TextField size="small" type="date" value={on} onChange={(e) => setOn(e.target.value)} />} />
    </Box>
  );
}

export function CashBook() {
  const q = useList<any>('cashbook', '/accounts/cash-book');
  const d: any = q.data;
  const cols: Column<any>[] = [
    { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) }, { key: 'voucher_no', label: 'Voucher' }, { key: 'particulars', label: 'Particulars' },
    { key: 'amt', label: 'Amount', align: 'right', render: (r) => inr(r.debit || r.credit, 2) },
  ];
  return (
    <Box>
      <PageHeader title="Cash book" crumbs={['Accounts', 'Report']} />
      {d && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, mb: 2 }}>
          <StatCard label="Opening cash" value={drcr(d.opening)} />
          <StatCard label="Receipts / payments" value={`${inr(d.total_debit)} / ${inr(d.total_credit)}`} />
          <StatCard label="Closing cash" value={drcr(d.closing)} color="#072E77" />
        </Box>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <DataTable dense title="Receipts (Dr)" rowKey={(r) => r.voucher_id + 'd'} columns={cols} rows={d?.receipts ?? []} exportName="cash-receipts" />
        <DataTable dense title="Payments (Cr)" rowKey={(r) => r.voucher_id + 'c'} columns={cols} rows={d?.payments ?? []} exportName="cash-payments" />
      </Box>
    </Box>
  );
}

export function SalesRegister() {
  const q = useList<any>('sales', '/accounts/sales-register');
  const d: any = q.data;
  return (
    <Box>
      <PageHeader title="Sales register (foreman commission)" crumbs={['Accounts', 'Report']} />
      {d && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2, mb: 2 }}>
          <StatCard label="Commission earned" value={inr(d.total_commission)} />
          <StatCard label="GST on commission" value={inr(d.total_gst)} />
        </Box>
      )}
      <DataTable
        rowKey={(r) => r.group + r.month_no}
        columns={[
          { key: 'date', label: 'Auction date', render: (r) => fmtDate(r.date) }, { key: 'group', label: 'Group' }, { key: 'month_no', label: 'Month', align: 'right' },
          { key: 'commission', label: 'Commission', align: 'right', render: (r) => inr(r.commission, 2) },
          { key: 'gst', label: 'GST', align: 'right', render: (r) => inr(r.gst, 2) }, { key: 'total', label: 'Total', align: 'right', render: (r) => inr(r.total, 2) },
        ]}
        rows={d?.rows ?? []}
        loading={q.isLoading}
        exportName="sales-register"
      />
    </Box>
  );
}

export function GstReport() {
  const fy = useUi((s) => s.fy);
  const q = useList('gst', '/accounts/gst-report', { fy });
  return (
    <Box>
      <PageHeader title={`GST report - FY ${fy}`} crumbs={['Accounts', 'Report']} />
      <DataTable
        rowKey={(r) => r.month}
        columns={[
          { key: 'month', label: 'Month', render: (r) => dayjs(r.month + '-01').format('MMM YYYY') },
          { key: 'output_gst', label: 'Output GST', align: 'right', render: (r) => inr(r.output_gst, 2) },
          { key: 'input_gst', label: 'Input credit', align: 'right', render: (r) => inr(r.input_gst, 2) },
          { key: 'net_payable', label: 'Net GST payable', align: 'right', render: (r) => inr(r.net_payable, 2) },
          { key: 'tds', label: 'TDS deducted', align: 'right', render: (r) => inr(r.tds, 2) },
        ]}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName="gst"
      />
    </Box>
  );
}

export function BankReconciliation() {
  const user = useAuth((s) => s.user);
  const act = useAct();
  const led = useLedgers();
  const [ledger, setLedger] = useState('SBI current account');
  const q = useList<any>('bankreco', '/accounts/bank-reconciliation', { ledger });
  const d: any = q.data;
  const [sel, setSel] = useState<(string | number)[]>([]);
  return (
    <Box>
      <PageHeader title="Bank reconciliation" crumbs={['Accounts', 'Transaction']} />
      {d && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
          <StatCard label="Balance as per books" value={drcr(d.book_balance)} />
          <StatCard label="Deposits not yet credited" value={inr(d.not_credited, 2)} sub="less" />
          <StatCard label="Payments not yet debited" value={inr(d.not_debited, 2)} sub="add" />
          <StatCard label="Balance as per bank" value={drcr(d.bank_balance)} color="#072E77" />
        </Box>
      )}
      <Alert severity="info" sx={{ mb: 2 }}>Simulated bank statement: entries older than 30 days are treated as cleared. Tick entries that appear in the bank statement and mark them cleared.</Alert>
      <DataTable
        selectable
        selected={sel}
        onSelect={setSel}
        title="Uncleared entries"
        rowKey={(r) => r.voucher_id}
        columns={[
          { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) }, { key: 'voucher_no', label: 'Voucher' }, { key: 'particulars', label: 'Particulars' },
          { key: 'debit', label: 'Deposit', align: 'right', render: (r) => (r.debit ? inr(r.debit, 2) : '') },
          { key: 'credit', label: 'Withdrawal', align: 'right', render: (r) => (r.credit ? inr(r.credit, 2) : '') },
        ]}
        rows={d?.uncleared ?? []}
        loading={q.isLoading}
        toolbar={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField select size="small" value={ledger} onChange={(e) => setLedger(e.target.value)} sx={{ minWidth: 220 }}>
              {(led.data ?? []).filter((l) => l.group === 'Bank accounts').map((l) => <MenuItem key={l.id} value={l.name}>{l.name}</MenuItem>)}
            </TextField>
            {can(user, 'accounts', 'edit') && (
              <Button variant="contained" color="secondary" size="small" disabled={!sel.length} onClick={async () => { if (await act(() => post('/accounts/bank-reconciliation/clear', { voucher_ids: sel }), 'Marked cleared')) setSel([]); }}>
                Mark cleared
              </Button>
            )}
          </Box>
        }
      />
    </Box>
  );
}

