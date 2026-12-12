import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  TextField,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'phone' | 'email' | 'checkbox' | 'pan' | 'ifsc';
  options?: (string | { value: string | number; label: string })[];
  required?: boolean;
  min?: number;
  max?: number;
  full?: boolean; // span both columns
  help?: string;
  disabled?: boolean;
  tour?: string;
}

/** Builds a Zod schema from simple field definitions (validation rules visible to trainees). */
export function schemaFor(fields: Field[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) {
    let s: z.ZodTypeAny;
    if (f.type === 'number') {
      let n = z.coerce.number({ invalid_type_error: `${f.label} must be a number` });
      if (f.min != null) n = n.min(f.min, `${f.label} must be at least ${f.min}`);
      if (f.max != null) n = n.max(f.max, `${f.label} must be at most ${f.max}`);
      s = f.required ? n : z.union([n, z.literal('')]).optional();
    } else if (f.type === 'checkbox') {
      s = z.boolean().optional();
    } else {
      let str = z.string().trim();
      if (f.type === 'phone') str = str.regex(/^$|^[6-9]\d{9}$/, 'Enter a 10-digit mobile number starting 6-9');
      if (f.type === 'email') str = str.regex(/^$|^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Enter a valid email');
      if (f.type === 'pan') str = str.regex(/^$|^[A-Z]{5}\d{4}[A-Z]$/, 'PAN format: ABCDE1234F');
      if (f.type === 'ifsc') str = str.regex(/^$|^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC format: ABCD0123456');
      s = f.required ? str.min(1, `${f.label} is required`) : str.optional().or(z.literal(''));
    }
    shape[f.name] = s;
  }
  return z.object(shape);
}

export function FieldInput({ f, control, errors }: { f: Field; control: any; errors: any }) {
  return (
    <Controller
      name={f.name}
      control={control}
      render={({ field }) =>
        f.type === 'checkbox' ? (
          <FormControlLabel control={<Checkbox checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />} label={f.label} />
        ) : (
          <TextField
            {...field}
            value={field.value ?? ''}
            label={f.label + (f.required ? ' *' : '')}
            type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
            select={f.type === 'select'}
            multiline={f.type === 'textarea'}
            minRows={f.type === 'textarea' ? 3 : undefined}
            fullWidth
            disabled={f.disabled}
            InputLabelProps={f.type === 'date' ? { shrink: true } : undefined}
            error={!!errors[f.name]}
            helperText={errors[f.name]?.message ?? f.help}
            inputProps={{ 'data-tour': f.tour, 'aria-label': f.label }}
          >
            {f.type === 'select' &&
              (f.options ?? []).map((o) => {
                const v = typeof o === 'string' ? o : o.value;
                const l = typeof o === 'string' ? o : o.label;
                return (
                  <MenuItem key={String(v)} value={v}>
                    {l}
                  </MenuItem>
                );
              })}
          </TextField>
        )
      }
    />
  );
}

interface Props {
  open: boolean;
  title: string;
  fields: Field[];
  initial?: Record<string, any>;
  onClose: () => void;
  onSubmit: (values: Record<string, any>) => Promise<void> | void;
  submitText?: string;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg';
}

export default function FormDialog({ open, title, fields, initial, onClose, onSubmit, submitText, maxWidth = 'sm' }: Props) {
  const { t } = useTranslation();
  const schema = useMemo(() => schemaFor(fields), [fields]);
  const defaults = useMemo(
    () => Object.fromEntries(fields.map((f) => [f.name, initial?.[f.name] ?? (f.type === 'checkbox' ? false : '')])),
    [fields, initial],
  );
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  useEffect(() => {
    if (open) reset(defaults);
  }, [open, defaults]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth={maxWidth} fullWidth>
      <form onSubmit={handleSubmit(async (v) => onSubmit(v))} noValidate>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, pt: 1 }}>
            {fields.map((f) => (
              <Box key={f.name} sx={{ gridColumn: f.full || f.type === 'textarea' ? '1 / -1' : undefined }}>
                <FieldInput f={f} control={control} errors={errors} />
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" color="secondary" disabled={isSubmitting}>
            {submitText ?? t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
