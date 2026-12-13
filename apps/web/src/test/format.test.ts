import { duration, fmtDate, fmtDateSlash, inr, titleCase } from '../format';
import { can } from '../store/auth';

describe('formatting like the CRM', () => {
  it('uses DD-MM-YYYY and DD/MM/YYYY', () => {
    expect(fmtDate('2026-04-01')).toBe('01-04-2026');
    expect(fmtDateSlash('2026-04-01')).toBe('01/04/2026');
    expect(fmtDate(null)).toBe('-');
  });
  it('uses Indian digit grouping for rupees', () => {
    expect(inr(1234567)).toBe('₹12,34,567');
    expect(inr(10000.5, 2)).toBe('₹10,000.50');
    expect(inr(undefined)).toBe('-');
  });
  it('formats call timers', () => {
    expect(duration(65)).toBe('01:05');
    expect(duration(3725)).toBe('01:02:05');
  });
  it('title-cases status codes', () => {
    expect(titleCase('in_progress')).toBe('In Progress');
  });
});

describe('permissions', () => {
  const user = { permissions: { crm: ['view', 'edit'] } } as any;
  it('checks module + action', () => {
    expect(can(user, 'crm')).toBe(true);
    expect(can(user, 'crm', 'edit')).toBe(true);
    expect(can(user, 'crm', 'delete')).toBe(false);
    expect(can(user, 'accounts')).toBe(false);
    expect(can(null, 'crm')).toBe(false);
  });
});
