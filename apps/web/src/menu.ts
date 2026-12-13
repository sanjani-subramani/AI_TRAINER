/**
 * Menu map of the live CRM (CLAUDE.md section 7), mirrored exactly - same labels and same hash routes.
 * `phase` = the roadmap phase in which the screen is built (used by the placeholder page).
 */
export interface MenuItem {
  label: string;
  path?: string; // hash route incl. query, e.g. /document-dept-gaurantor?pageFrom=navPage
  children?: MenuItem[];
  phase?: number;
  note?: string;
  perm?: string; // permission module needed to see this item
}

export interface Module {
  key: string; // permission module key in the backend
  label: string;
  icon: string; // MUI icon name (see layout/icons.tsx)
  items: MenuItem[];
}

export const MODULES: Module[] = [
  {
    key: 'operation',
    label: 'Operation',
    icon: 'operation',
    items: [
      { label: 'Dashboard', path: '/dashboard', phase: 0 },
      {
        label: 'Creation',
        children: [
          { label: 'Scheme', path: '/create/scheme', phase: 4 },
          { label: 'Group', path: '/create/group', phase: 4 },
          { label: 'Generate payable', path: '/generatepayable', phase: 5 },
          { label: 'Proxy Form', path: '/proxy-form-list', phase: 5 },
        ],
      },
      { label: 'Receipt', path: '/dashboard/directReciept', phase: 4 },
      {
        label: 'Auction',
        children: [
          { label: 'Post auction', path: '/auction/auctioninformation/1', phase: 5 },
          { label: 'Live auction', path: '/auction/auctioninformation/2', phase: 5 },
          { label: 'SB list', path: '/auction/auctioninformation/3', phase: 5 },
        ],
      },
      {
        label: 'Guarantor details',
        children: [
          { label: 'Minute form', path: '/minute-form', phase: 5 },
          { label: 'Add guarantor', path: '/document-dept-gaurantor?pageFrom=navPage', phase: 5 },
          { label: 'Approve guarantor', path: '/document-admin-list?pageFrom=navPage', phase: 5 },
          { label: 'Secondary approval', path: '/document-super-admin-list?pageFrom=navPage', phase: 5 },
        ],
      },
      {
        label: 'Payment voucher',
        children: [
          { label: 'SB & ASB', path: '/paymentinformation/1', phase: 5 },
          { label: 'Repayment', path: '/paymentinformation/3', phase: 5 },
          { label: 'Other', path: '/paymentinformation/2', phase: 5 },
        ],
      },
      {
        label: 'Paid voucher list',
        children: [
          { label: 'SB & ASB', path: '/paymentvoucher/SB', phase: 5 },
          { label: 'Repayment', path: '/paymentvoucher/REPAYMENT', phase: 5 },
          { label: 'Other', path: '/paymentvoucher/OTHER?subPage=CC', phase: 5 },
        ],
      },
      {
        label: 'Collection',
        children: [
          { label: 'Due list', path: '/collection/duelist', phase: 4 },
          { label: 'Unsettle report', path: '/collection/dailyunsettle', phase: 4 },
          { label: 'Settle report', path: '/collection/dailycollectionreport', phase: 4 },
          { label: 'Agent transfer', path: '/agent-transfer', phase: 4 },
          { label: 'Autopay', path: '/autopay', phase: 4 },
        ],
      },
      {
        label: 'Report',
        children: [
          { label: 'Enrollment', path: '/enrollment', phase: 4 },
          { label: 'Request information', path: '/requestInfo', phase: 4 },
          { label: 'Group business', path: '/group-bussiness', phase: 4 },
          { label: 'Agreement', path: '/agreement-list', phase: 4 },
          { label: 'Member list', path: '/member-list', phase: 4 },
          { label: 'Website enquiry report', path: '/chit-plan-enquiry', phase: 4 },
          { label: 'Processing list', path: '/Async-Processing-List', phase: 4 },
        ],
      },
    ],
  },
  {
    key: 'accounts',
    label: 'Accounts',
    icon: 'accounts',
    items: [
      {
        label: 'Creation',
        children: [
          { label: 'Add vendor', path: '/vendor-list', phase: 6 },
          { label: 'Bank', path: '/bank-list', phase: 6 },
          { label: 'Group & Ledger creation', path: '/group-creation', phase: 6 },
          { label: 'Charges', path: '/configured-charges', phase: 6 },
          { label: 'GST & TDS', path: '/gst-tds', phase: 6 },
        ],
      },
      {
        label: 'Transaction',
        children: [
          { label: 'Add FD', path: '/fd-list', phase: 6 },
          { label: 'Bank deposit', path: '/deposite-list', phase: 6 },
          { label: 'Bank withdrawal', path: '/withdrawal-list', phase: 6 },
          { label: 'General payment', path: '/general-payment-list', phase: 6 },
          { label: 'Petty cash payment', path: '/petty-cash-list', phase: 6 },
          { label: 'General receipt', path: '/general-receipt-list', phase: 6 },
          { label: 'Journal voucher', path: '/journal-voucher-list', phase: 6 },
          { label: 'Contra voucher', path: '/contra-voucher-list', phase: 6 },
          { label: 'Add expense/Asset', path: '/expense-asset-list', phase: 6, note: 'route unknown in live CRM (assumed)' },
          { label: 'CDR', path: '/cdr-list', phase: 6, note: 'route unknown in live CRM (assumed)' },
          { label: 'Bank reconciliation', path: '/collection/banksummary', phase: 6 },
          { label: 'Ledger view', path: '/accountledger-view', phase: 6 },
          { label: 'Posting', path: '/posting', phase: 6, note: 'route unknown in live CRM (assumed)' },
        ],
      },
      {
        label: 'Report',
        children: [
          { label: 'Cash in hand', path: '/cashledger-view', phase: 6 },
          { label: 'Petty cash', path: '/pettycashledger-view', phase: 6 },
          { label: 'Cheque in hand', path: '/chequeledger-view', phase: 6 },
          { label: 'Bank book', path: '/bank-accountledger-view', phase: 6 },
          { label: 'GST report', path: '/gst-report', phase: 6, note: 'route unknown in live CRM (assumed)' },
          { label: 'P & L', path: '/p-l', phase: 6 },
          { label: 'Balance sheet', path: '/balance-sheet', phase: 6 },
          { label: 'Trial balance', path: '/trail-balance', phase: 6 },
          { label: 'Day book', path: '/day-book', phase: 6 },
          { label: 'Sales register', path: '/total-commission', phase: 6 },
          { label: 'Cash book', path: '/cash-book', phase: 6 },
          { label: 'CDR', path: '/cdr-summary', phase: 6 },
        ],
      },
      {
        label: 'Paid list',
        children: [
          { label: 'Advisor paid list', path: '/advisor-paid-list', phase: 6 },
          { label: 'Vendor paid list', path: '/vendor-paid-list', phase: 6 },
        ],
      },
    ],
  },
  {
    key: 'hr',
    label: 'HR',
    icon: 'hr',
    items: [
      {
        label: 'Employee',
        children: [
          { label: 'Employee creation', path: '/employee-list', phase: 6 },
          { label: 'Advisor list', path: '/advisor-list', phase: 6 },
          { label: 'Employee camp list', path: '/em-list', phase: 6 },
        ],
      },
      { label: 'Incentive', path: '/incentives', phase: 6 },
      { label: 'Holiday', path: '/holiday-info', phase: 6 },
      { label: 'Designation', path: '/designation', phase: 6 },
      { label: 'Dynamic assign value', path: '/dynamic-assigned-value', phase: 6 },
      {
        label: 'Report',
        note: 'sub-items not yet seen in the live CRM (assumed)',
        children: [
          { label: 'Attendance report', path: '/hr-report/attendance', phase: 6 },
          { label: 'Employee strength', path: '/hr-report/strength', phase: 6 },
        ],
      },
    ],
  },
  {
    key: 'audit',
    label: 'Audit',
    icon: 'audit',
    items: [
      { label: 'Scheme', path: '/create/scheme?PageFrom=audit', phase: 6 },
      { label: 'SB list', path: '/auction/auctioninformation/3?PageFrom=audit', phase: 6 },
    ],
  },
  {
    key: 'legal',
    label: 'Legal',
    icon: 'legal',
    items: [
      { label: 'Dashboard', path: '/legal-prospect/legal-dashboard', phase: 6 },
      {
        label: 'Legal prospect',
        children: [
          { label: 'Legal prospect report', path: '/legal-prospect/legal-prospect-report', phase: 6 },
          { label: 'SF case-wise report', path: '/legal-prospect/suite-case-wise-report', phase: 6 },
          { label: 'SF subscriber-wise report', path: '/legal-prospect/subscriber-suit-file-report', phase: 6 },
        ],
      },
    ],
  },
  {
    key: 'crm',
    label: 'CRM',
    icon: 'crm',
    items: [
      { label: 'Dashboard', path: '/crm/dashboard', phase: 1 },
      { label: 'My dashboard', path: '/crm/my-dashboard', phase: 1 },
      { label: 'Campaigns', path: '/crm/campaigns', phase: 1 },
      { label: 'Allocation', path: '/crm/allocation', phase: 1 },
      {
        label: 'Lists',
        children: [
          { label: 'Un-allocated', path: '/crm/list/unallocated', phase: 1 },
          { label: 'Active', path: '/crm/list/active', phase: 1 },
          { label: 'Converted', path: '/crm/list/converted', phase: 1 },
          { label: 'Void', path: '/crm/list/void', phase: 1 },
          { label: 'Inactive', path: '/crm/list/inactive', phase: 1 },
        ],
      },
      { label: 'Daily sales report', path: '/crm/daily-sales-report', phase: 1 },
    ],
  },
];

/** Header gear menu. */
export const SETTINGS_MENU: MenuItem[] = [
  { label: 'Company view', path: '/company-view', phase: 6 },
  { label: 'Branch', path: '/branch-list', phase: 6 },
  { label: 'Department', path: '/department', phase: 6 },
  { label: 'Organization hierarchy', path: '/organization-hierarchy', phase: 6 },
  { label: 'Collection bucket', path: '/Collection-bucket', phase: 6 },
  { label: 'Document KYC', path: '/document-kyc', phase: 6 },
  { label: 'SMS configuration', path: '/sms-configuration', phase: 6 },
  { label: 'Roles & permission', path: '/roles-permission', phase: 6 },
];

/** AI Trainer pages (the layer on top of the clone; not part of the real CRM). */
export const TRAINER_MENU: MenuItem[] = [
  { label: 'My training', path: '/trainer', phase: 2 },
  { label: 'Supervisor view', path: '/trainer/supervisor', phase: 2, perm: 'trainer_supervise' },
  { label: 'Compliance Guard', path: '/trainer/compliance', phase: 7 },
  { label: 'Content admin', path: '/trainer/content', phase: 2, perm: 'trainer_admin' },
  { label: 'Call-to-Lesson', path: '/trainer/call-to-lesson', phase: 7, perm: 'trainer_admin' },
];

export function flatten(items: MenuItem[], trail: string[] = []): (MenuItem & { trail: string[] })[] {
  return items.flatMap((it) =>
    it.children ? flatten(it.children, [...trail, it.label]) : [{ ...it, trail: [...trail, it.label] }],
  );
}

export const ALL_ROUTES = [
  ...MODULES.flatMap((m) => flatten(m.items, [m.label]).map((i) => ({ ...i, module: m.key }))),
  ...flatten(SETTINGS_MENU, ['Settings']).map((i) => ({ ...i, module: 'settings' })),
  ...flatten(TRAINER_MENU, ['AI Trainer']).map((i) => ({ ...i, module: 'trainer' })),
];

export function pathOnly(p: string): string {
  return p.split('?')[0];
}

/** Which rail module owns a route (used to highlight the rail and open the side menu). */
export function moduleForPath(pathname: string, search: string): string {
  if (pathname.startsWith('/crm')) return 'crm';
  if (pathname.startsWith('/trainer')) return 'trainer';
  if (/PageFrom=audit/i.test(search)) return 'audit';
  const hit = ALL_ROUTES.find((r) => r.path && pathOnly(r.path) === pathname && r.module !== 'audit');
  return hit?.module ?? 'operation';
}

export function labelForPath(pathname: string, search = ''): string {
  const full = pathname + search;
  const exact = ALL_ROUTES.find((r) => r.path === full);
  const hit = exact ?? ALL_ROUTES.find((r) => r.path && pathOnly(r.path) === pathname);
  return hit ? hit.trail.slice(1).join(' / ') : '';
}
