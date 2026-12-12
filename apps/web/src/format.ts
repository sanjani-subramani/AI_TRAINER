import dayjs from 'dayjs';

/** Dates are shown as in the CRM: DD-MM-YYYY (lists) and DD/MM/YYYY (forms / receipts). */
export const fmtDate = (d?: string | Date | null) => (d ? dayjs(d).format('DD-MM-YYYY') : '-');
export const fmtDateSlash = (d?: string | Date | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '-');
export const fmtDateTime = (d?: string | Date | null) => (d ? dayjs(d).format('DD-MM-YYYY hh:mm A') : '-');
export const isoDate = (d: Date | string = new Date()) => dayjs(d).format('YYYY-MM-DD');

/** Indian number format: 12,34,567.00 */
export const inr = (n?: number | null, decimals = 0) =>
  n == null || Number.isNaN(n)
    ? '-'
    : '₹' +
      Number(n).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const num = (n?: number | null) => (n == null ? '-' : Number(n).toLocaleString('en-IN'));

export const duration = (sec = 0) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const pad = (x: number) => String(x).padStart(2, '0');
  return h ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

export const titleCase = (s?: string | null) =>
  (s ?? '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
}
