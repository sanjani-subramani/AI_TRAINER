import { ReactNode, useMemo, useState } from 'react';
import { Box, Button, IconButton, Tooltip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { del, errMsg, get, patch, post } from '../../api/client';
import DataTable, { Column } from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import { ConfirmDialog, PageHeader, SimulatedNote, StatusChip } from '../../components/common';
import { fmtDate, inr } from '../../format';
import { notify } from '../../store/ui';
import { can, useAuth } from '../../store/auth';
import { ENTITY_PAGES, EntityConfig } from './entities';

export function RecordsTable({ cfg, extraActions }: { cfg: EntityConfig; extraActions?: (row: any) => ReactNode }) {
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const q = useQuery({ queryKey: ['records', cfg.entity], queryFn: () => get<any[]>(`/records/${cfg.entity}`) });
  const [dlg, setDlg] = useState<{ row?: any } | null>(null);
  const [delRow, setDelRow] = useState<any>(null);
  const canCreate = can(user, cfg.module, 'create');
  const canEdit = can(user, cfg.module, 'edit');
  const canDelete = can(user, cfg.module, 'delete');

  const columns: Column<any>[] = useMemo(() => {
    const cols: Column<any>[] = cfg.columns.map((c) => ({
      key: c.key,
      label: c.label,
      align: c.money ? 'right' : undefined,
      value: (r: any) => (c.money ? Number(r[c.key] ?? 0) : r[c.key]),
      render: c.money ? (r: any) => inr(Number(r[c.key] ?? 0)) : c.date ? (r: any) => fmtDate(r[c.key]) : c.status ? (r: any) => <StatusChip value={r[c.key]} /> : undefined,
    }));
    if ((cfg.editable && cfg.fields && canEdit) || (cfg.deletable && canDelete) || extraActions)
      cols.push({
        key: '_actions',
        label: 'Action',
        render: (r: any) => (
          <Box sx={{ display: 'flex', gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
            {cfg.editable && cfg.fields && canEdit && (
              <Tooltip title="Edit">
                <IconButton size="small" onClick={() => setDlg({ row: r })} aria-label="edit row">
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {cfg.deletable && canDelete && (
              <Tooltip title="Delete">
                <IconButton size="small" color="error" onClick={() => setDelRow(r)} aria-label="delete row">
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {extraActions?.(r)}
          </Box>
        ),
      });
    return cols;
  }, [cfg, canEdit, canDelete, extraActions]);

  const save = async (v: Record<string, any>) => {
    try {
      if (dlg?.row) await patch(`/records/${cfg.entity}/${dlg.row.id}`, v);
      else await post(`/records/${cfg.entity}`, v);
      notify(dlg?.row ? 'Saved' : `${cfg.title}: added`);
      qc.invalidateQueries({ queryKey: ['records', cfg.entity] });
      setDlg(null);
    } catch (e) {
      notify(errMsg(e), 'error');
    }
  };

  return (
    <>
      {cfg.note && (
        <Box sx={{ mb: 1.5 }}>
          <SimulatedNote>{cfg.note}</SimulatedNote>
        </Box>
      )}
      <DataTable
        columns={columns}
        rows={q.data ?? []}
        loading={q.isLoading}
        exportName={cfg.entity}
        tour={`records-${cfg.entity}`}
        toolbar={
          cfg.addLabel && cfg.fields && canCreate ? (
            <Button variant="contained" color="secondary" size="small" startIcon={<AddIcon />} onClick={() => setDlg({})} data-tour="records-add">
              {cfg.addLabel}
            </Button>
          ) : undefined
        }
      />
      {cfg.fields && (
        <FormDialog
          open={!!dlg}
          title={dlg?.row ? `Edit - ${cfg.title}` : cfg.addLabel ?? cfg.title}
          fields={cfg.fields}
          initial={dlg?.row}
          onClose={() => setDlg(null)}
          onSubmit={save}
        />
      )}
      <ConfirmDialog
        open={!!delRow}
        danger
        onClose={() => setDelRow(null)}
        title="Delete this row?"
        body="This action cannot be undone."
        onConfirm={async () => {
          try {
            await del(`/records/${cfg.entity}/${delRow.id}`);
            notify('Deleted');
            qc.invalidateQueries({ queryKey: ['records', cfg.entity] });
          } catch (e) {
            notify(errMsg(e), 'error');
          }
        }}
      />
    </>
  );
}

/** Any route listed in ENTITY_PAGES renders through this page. */
export default function RecordsPage() {
  const loc = useLocation();
  const cfg = ENTITY_PAGES[loc.pathname];
  if (!cfg) return null;
  return (
    <Box>
      <PageHeader title={cfg.title} />
      <RecordsTable key={cfg.entity + loc.pathname} cfg={cfg} />
    </Box>
  );
}
