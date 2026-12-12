import { ReactNode, useMemo, useState } from 'react';
import {
  Box,
  Checkbox,
  IconButton,
  InputAdornment,
  LinearProgress,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  Button,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { useTranslation } from 'react-i18next';
import { downloadCsv } from '../format';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  value?: (row: T) => string | number | null | undefined; // for sort / search / export
  align?: 'left' | 'right' | 'center';
  width?: number | string;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  rowKey?: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  selected?: (string | number)[];
  onSelect?: (keys: (string | number)[]) => void;
  toolbar?: ReactNode;
  title?: ReactNode;
  // server-side paging (if total is given)
  total?: number;
  page?: number; // 0-based
  pageSize?: number;
  onPage?: (page: number, size: number) => void;
  search?: string;
  onSearch?: (q: string) => void;
  exportName?: string;
  dense?: boolean;
  tour?: string;
  emptyText?: string;
}

export default function DataTable<T extends Record<string, any>>(props: Props<T>) {
  const { t } = useTranslation();
  const { columns, rows, loading, rowKey = (r: T) => r.id, selectable, selected = [], onSelect } = props;
  const serverSide = props.total != null;
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [menu, setMenu] = useState<{ el: HTMLElement; key: string } | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);

  const val = (c: Column<T>, r: T) => (c.value ? c.value(r) : r[c.key]);
  const visible = columns.filter((c) => !hidden.includes(c.key));

  const processed = useMemo(() => {
    let out = rows;
    if (!serverSide && q.trim()) {
      const s = q.trim().toLowerCase();
      out = out.filter((r) => columns.some((c) => String(val(c, r) ?? '').toLowerCase().includes(s)));
    }
    if (sort) {
      const c = columns.find((x) => x.key === sort.key);
      if (c)
        out = [...out].sort((a, b) => {
          const va = val(c, a) ?? '';
          const vb = val(c, b) ?? '';
          return (typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
        });
    }
    return out;
  }, [rows, q, sort, columns, serverSide]);

  const shown = serverSide ? processed : processed.slice(page * size, page * size + size);
  const allKeys = shown.map(rowKey);
  const allChecked = allKeys.length > 0 && allKeys.every((k) => selected.includes(k));

  const exportCsv = () =>
    downloadCsv(
      `${props.exportName ?? 'report'}.csv`,
      processed.map((r) => Object.fromEntries(visible.map((c) => [c.label, val(c, r)]))),
    );

  return (
    <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }} data-tour={props.tour}>
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', p: 1.5, flexWrap: 'wrap' }}>
        {props.title && (
          <Typography variant="subtitle1" sx={{ mr: 'auto' }}>
            {props.title}
          </Typography>
        )}
        <TextField
          placeholder={t('common.search')}
          value={props.onSearch ? (props.search ?? '') : q}
          onChange={(e) => {
            if (props.onSearch) props.onSearch(e.target.value);
            else {
              setQ(e.target.value);
              setPage(0);
            }
          }}
          sx={{ width: 260, ml: props.title ? 0 : 'auto', order: props.title ? 0 : 1 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          inputProps={{ 'aria-label': 'search table' }}
        />
        <Box sx={{ display: 'flex', gap: 1, order: 2 }}>
          {props.toolbar}
          <Tooltip title={t('common.export')}>
            <Button variant="outlined" size="small" onClick={exportCsv} startIcon={<FileDownloadOutlinedIcon />}>
              {t('common.export')}
            </Button>
          </Tooltip>
        </Box>
      </Box>
      {loading && <LinearProgress color="secondary" />}
      <TableContainer sx={{ maxHeight: 'calc(100vh - 290px)' }}>
        <Table stickyHeader size={props.dense ? 'small' : 'medium'}>
          <TableHead>
            <TableRow>
              {selectable && (
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={allChecked}
                    indeterminate={!allChecked && allKeys.some((k) => selected.includes(k))}
                    onChange={() =>
                      onSelect?.(
                        allChecked
                          ? selected.filter((k) => !allKeys.includes(k))
                          : Array.from(new Set([...selected, ...allKeys])),
                      )
                    }
                    inputProps={{ 'aria-label': 'select all rows' }}
                  />
                </TableCell>
              )}
              {visible.map((c) => (
                <TableCell key={c.key} align={c.align} sx={{ width: c.width }}>
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                    {c.label}
                    {sort?.key === c.key &&
                      (sort.dir === 1 ? <ArrowUpwardIcon sx={{ fontSize: 14 }} /> : <ArrowDownwardIcon sx={{ fontSize: 14 }} />)}
                    <IconButton
                      size="small"
                      sx={{ p: 0.25, opacity: 0.5 }}
                      onClick={(e) => setMenu({ el: e.currentTarget, key: c.key })}
                      aria-label={`column menu ${c.label}`}
                    >
                      <MoreVertIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map((r) => {
              const k = rowKey(r);
              return (
                <TableRow
                  key={k}
                  hover
                  onClick={props.onRowClick ? () => props.onRowClick!(r) : undefined}
                  sx={{ cursor: props.onRowClick ? 'pointer' : 'default' }}
                  selected={selected.includes(k)}
                >
                  {selectable && (
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        size="small"
                        checked={selected.includes(k)}
                        onChange={() =>
                          onSelect?.(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k])
                        }
                        inputProps={{ 'aria-label': `select row ${k}` }}
                      />
                    </TableCell>
                  )}
                  {visible.map((c) => (
                    <TableCell key={c.key} align={c.align}>
                      {c.render ? c.render(r) : (val(c, r) ?? '-')}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
            {!loading && shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={visible.length + (selectable ? 1 : 0)} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                  {props.emptyText ?? t('common.noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={serverSide ? props.total! : processed.length}
        page={serverSide ? (props.page ?? 0) : page}
        rowsPerPage={serverSide ? (props.pageSize ?? 25) : size}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onPageChange={(_, p) => (serverSide ? props.onPage?.(p, props.pageSize ?? 25) : setPage(p))}
        onRowsPerPageChange={(e) => {
          const s = Number(e.target.value);
          if (serverSide) props.onPage?.(0, s);
          else {
            setSize(s);
            setPage(0);
          }
        }}
      />
      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem
          onClick={() => {
            setSort({ key: menu!.key, dir: 1 });
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArrowUpwardIcon fontSize="small" />
          </ListItemIcon>
          Sort ascending
        </MenuItem>
        <MenuItem
          onClick={() => {
            setSort({ key: menu!.key, dir: -1 });
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArrowDownwardIcon fontSize="small" />
          </ListItemIcon>
          Sort descending
        </MenuItem>
        <MenuItem
          onClick={() => {
            setHidden([...hidden, menu!.key]);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <VisibilityOffIcon fontSize="small" />
          </ListItemIcon>
          Hide column
        </MenuItem>
        {hidden.length > 0 && (
          <MenuItem
            onClick={() => {
              setHidden([]);
              setMenu(null);
            }}
          >
            Show all columns
          </MenuItem>
        )}
      </Menu>
    </Paper>
  );
}
