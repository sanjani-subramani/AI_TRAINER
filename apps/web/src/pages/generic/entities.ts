import type { Field } from '../../components/FormDialog';

/** One config per simple master screen. `entity` matches the backend /api/records/<entity>. */
export interface EntityConfig {
  entity: string;
  title: string;
  module: string; // permission module
  addLabel?: string; // omit = no Add button (system-generated rows)
  columns: { key: string; label: string; money?: boolean; date?: boolean; status?: boolean }[];
  fields?: Field[];
  note?: string;
  editable?: boolean;
  deletable?: boolean;
}

const STATUS: Field = { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] };
const BRANCHES = ['YPR', 'SGR', 'SMG', 'RMN', 'DSH', 'RNR'];

export const ENTITY_PAGES: Record<string, EntityConfig> = {
  // ---------------------------------------------------------------- settings
  '/department': {
    entity: 'department', title: 'Department', module: 'settings', addLabel: 'Add department', editable: true,
    columns: [{ key: 'name', label: 'Department (wing)' }, { key: 'head', label: 'Head' }, { key: 'status', label: 'Status', status: true }],
    fields: [{ name: 'name', label: 'Department name', required: true }, { name: 'head', label: 'Head of department' }, STATUS],
  },
  '/Collection-bucket': {
    entity: 'collection_bucket', title: 'Collection bucket', module: 'settings', addLabel: 'Add bucket', editable: true,
    columns: [{ key: 'name', label: 'Bucket' }, { key: 'from_days', label: 'From (days overdue)' }, { key: 'to_days', label: 'To (days)' }, { key: 'action', label: 'Action' }],
    fields: [
      { name: 'name', label: 'Bucket name', required: true }, { name: 'action', label: 'Action', type: 'select', options: ['Reminder call', 'Field visit', 'Legal notice'] },
      { name: 'from_days', label: 'From days', type: 'number', required: true, min: 0 }, { name: 'to_days', label: 'To days', type: 'number', required: true, min: 0 },
    ],
  },
  '/document-kyc': {
    entity: 'document_kyc', title: 'Document KYC', module: 'settings', addLabel: 'Add document', editable: true,
    columns: [{ key: 'document', label: 'Document' }, { key: 'mandatory', label: 'Mandatory' }, { key: 'applies_to', label: 'Applies to' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'document', label: 'Document name', required: true }, { name: 'mandatory', label: 'Mandatory', type: 'select', options: ['Yes', 'No'], required: true },
      { name: 'applies_to', label: 'Applies to', type: 'select', options: ['Individual', 'Joint', 'Company', 'All'] }, STATUS,
    ],
  },
  '/sms-configuration': {
    entity: 'sms_configuration', title: 'SMS configuration', module: 'settings', addLabel: 'Add template', editable: true,
    note: 'Simulated: no SMS is ever sent from the training copy.',
    columns: [{ key: 'event', label: 'Event' }, { key: 'template', label: 'Template' }, { key: 'sender_id', label: 'Sender ID' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'event', label: 'Event', required: true }, { name: 'sender_id', label: 'Sender ID' },
      { name: 'template', label: 'Template ({name}, {amount}, {date} ...)', type: 'textarea', required: true }, STATUS,
    ],
  },
  '/roles-permission': {
    entity: 'roles_permission', title: 'Roles & permission', module: 'settings',
    note: 'Training logins use fixed roles (see README). This screen shows how the CRM groups rights per role.',
    columns: [{ key: 'role', label: 'Role' }, { key: 'permissions', label: 'Permissions' }, { key: 'users', label: 'Users' }, { key: 'status', label: 'Status', status: true }],
  },
  // ---------------------------------------------------------------- operation
  '/proxy-form-list': {
    entity: 'proxy_form', title: 'Proxy form', module: 'operation', addLabel: 'Add proxy', editable: true,
    columns: [{ key: 'proxy_no', label: 'Proxy no' }, { key: 'member', label: 'Member' }, { key: 'member_code', label: 'Member code' }, { key: 'proxy_name', label: 'Proxy name' },
      { key: 'relation', label: 'Relation' }, { key: 'auction_date', label: 'Auction date', date: true }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'member', label: 'Member name', required: true }, { name: 'member_code', label: 'Member code' },
      { name: 'proxy_name', label: 'Proxy (person bidding for the member)', required: true }, { name: 'relation', label: 'Relation', type: 'select', options: ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Friend', 'Other'] },
      { name: 'auction_date', label: 'Auction date', type: 'date', required: true }, { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Rejected'] },
    ],
  },
  '/requestInfo': {
    entity: 'request_info', title: 'Request information', module: 'operation', addLabel: 'New request', editable: true,
    columns: [{ key: 'request_no', label: 'Request no' }, { key: 'member', label: 'Member' }, { key: 'member_code', label: 'Code' }, { key: 'request_type', label: 'Request' },
      { key: 'requested_on', label: 'Requested on', date: true }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'member', label: 'Member name', required: true }, { name: 'member_code', label: 'Member code' },
      { name: 'request_type', label: 'Request type', type: 'select', required: true, options: ['Address change', 'Phone change', 'Nominee change', 'Account statement', 'Ticket transfer', 'Other'] },
      { name: 'requested_on', label: 'Requested on', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'In progress', 'Closed'] },
    ],
  },
  '/chit-plan-enquiry': {
    entity: 'website_enquiry', title: 'Website enquiry report', module: 'operation', editable: true,
    columns: [{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email' }, { key: 'plan', label: 'Plan' }, { key: 'city', label: 'City' },
      { key: 'enquired_on', label: 'Enquired on', date: true }, { key: 'status', label: 'Status', status: true }],
    fields: [{ name: 'status', label: 'Status', type: 'select', options: ['New', 'Called', 'Converted', 'Not interested'] }],
  },
  '/Async-Processing-List': {
    entity: 'processing_list', title: 'Processing list', module: 'operation', note: 'Background jobs (simulated).',
    columns: [{ key: 'job', label: 'Job' }, { key: 'started', label: 'Started', date: true }, { key: 'records', label: 'Records' }, { key: 'status', label: 'Status', status: true }],
  },
  '/autopay': {
    entity: 'autopay', title: 'Autopay', module: 'operation', addLabel: 'Register mandate', editable: true,
    note: 'Simulated NACH / autopay mandates - no bank is contacted.',
    columns: [{ key: 'member', label: 'Member' }, { key: 'member_code', label: 'Code' }, { key: 'mandate_ref', label: 'Mandate ref' }, { key: 'bank', label: 'Bank' },
      { key: 'debit_day', label: 'Debit day' }, { key: 'amount', label: 'Amount', money: true }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'member', label: 'Member name', required: true }, { name: 'member_code', label: 'Member code' },
      { name: 'mandate_ref', label: 'Mandate reference' }, { name: 'bank', label: 'Bank', required: true },
      { name: 'debit_day', label: 'Debit day (1-28)', type: 'number', min: 1, max: 28, required: true }, { name: 'amount', label: 'Amount', type: 'number', min: 1, required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused', 'Cancelled'] },
    ],
  },
  // ---------------------------------------------------------------- accounts masters
  '/vendor-list': {
    entity: 'vendor', title: 'Vendor', module: 'accounts', addLabel: 'Add vendor', editable: true, deletable: true,
    columns: [{ key: 'vendor_code', label: 'Code' }, { key: 'name', label: 'Vendor' }, { key: 'category', label: 'Category' }, { key: 'gstin', label: 'GSTIN' },
      { key: 'phone', label: 'Phone' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'name', label: 'Vendor name', required: true }, { name: 'category', label: 'Category', type: 'select', required: true, options: ['Printing', 'Stationery', 'IT services', 'Courier', 'Rent', 'Electricity', 'Advertising', 'Other'] },
      { name: 'gstin', label: 'GSTIN' }, { name: 'pan', label: 'PAN', type: 'pan' }, { name: 'phone', label: 'Phone', required: true }, { name: 'email', label: 'Email', type: 'email' }, STATUS,
    ],
  },
  '/bank-list': {
    entity: 'bank', title: 'Bank', module: 'accounts', addLabel: 'Add bank', editable: true,
    columns: [{ key: 'bank_name', label: 'Bank' }, { key: 'branch', label: 'Branch' }, { key: 'account_no', label: 'Account no' }, { key: 'ifsc', label: 'IFSC' },
      { key: 'account_type', label: 'Type' }, { key: 'ledger', label: 'Ledger' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'bank_name', label: 'Bank name', required: true }, { name: 'branch', label: 'Branch', required: true },
      { name: 'account_no', label: 'Account number', required: true, help: 'Use dummy numbers only' }, { name: 'ifsc', label: 'IFSC', type: 'ifsc', required: true },
      { name: 'account_type', label: 'Account type', type: 'select', options: ['Current', 'Savings', 'OD'] }, { name: 'ledger', label: 'Linked ledger' }, STATUS,
    ],
  },
  '/configured-charges': {
    entity: 'charges', title: 'Charges', module: 'accounts', addLabel: 'Add charge', editable: true,
    columns: [{ key: 'name', label: 'Charge' }, { key: 'amount', label: 'Amount', money: true }, { key: 'type', label: 'Type' }, { key: 'gst_applicable', label: 'GST' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'name', label: 'Charge name', required: true }, { name: 'amount', label: 'Amount', type: 'number', min: 0, required: true },
      { name: 'type', label: 'Type', type: 'select', options: ['One time', 'Per month', 'Per cheque'] }, { name: 'gst_applicable', label: 'GST applicable', type: 'select', options: ['Yes', 'No'] }, STATUS,
    ],
  },
  '/gst-tds': {
    entity: 'gst_tds', title: 'GST & TDS', module: 'accounts', addLabel: 'Add rate', editable: true,
    columns: [{ key: 'name', label: 'Name' }, { key: 'kind', label: 'Kind' }, { key: 'rate_pct', label: 'Rate %' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'name', label: 'Name', required: true }, { name: 'kind', label: 'Kind', type: 'select', options: ['GST', 'TDS'], required: true },
      { name: 'rate_pct', label: 'Rate %', type: 'number', min: 0, max: 100, required: true }, STATUS,
    ],
  },
  '/cdr-list': {
    entity: 'cdr', title: 'CDR (cheque deposit register)', module: 'accounts', addLabel: 'Add cheque', editable: true,
    columns: [{ key: 'cheque_no', label: 'Cheque no' }, { key: 'member', label: 'Member' }, { key: 'bank', label: 'Bank' }, { key: 'amount', label: 'Amount', money: true },
      { key: 'deposited_on', label: 'Deposited on', date: true }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'cheque_no', label: 'Cheque no', required: true }, { name: 'member', label: 'Member', required: true }, { name: 'bank', label: 'Drawee bank', required: true },
      { name: 'amount', label: 'Amount', type: 'number', min: 1, required: true }, { name: 'deposited_on', label: 'Deposited on', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: ['In hand', 'Deposited', 'Cleared', 'Bounced'] },
    ],
  },
  '/cdr-summary': {
    entity: 'cdr', title: 'CDR summary', module: 'accounts',
    columns: [{ key: 'cheque_no', label: 'Cheque no' }, { key: 'member', label: 'Member' }, { key: 'bank', label: 'Bank' }, { key: 'amount', label: 'Amount', money: true },
      { key: 'deposited_on', label: 'Deposited on', date: true }, { key: 'status', label: 'Status', status: true }],
  },
  '/advisor-paid-list': {
    entity: 'advisor_paid', title: 'Advisor paid list', module: 'accounts',
    columns: [{ key: 'advisor', label: 'Advisor' }, { key: 'period', label: 'Period' }, { key: 'business', label: 'Business', money: true }, { key: 'commission', label: 'Commission', money: true },
      { key: 'paid_on', label: 'Paid on', date: true }, { key: 'mode', label: 'Mode' }],
  },
  '/vendor-paid-list': {
    entity: 'vendor_paid', title: 'Vendor paid list', module: 'accounts',
    columns: [{ key: 'vendor', label: 'Vendor' }, { key: 'bill_no', label: 'Bill no' }, { key: 'amount', label: 'Amount', money: true }, { key: 'paid_on', label: 'Paid on', date: true }, { key: 'mode', label: 'Mode' }],
  },
  // ---------------------------------------------------------------- HR
  '/advisor-list': {
    entity: 'advisor', title: 'Advisor list', module: 'hr', addLabel: 'Add advisor', editable: true,
    columns: [{ key: 'advisor_code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'branch', label: 'Branch' },
      { key: 'commission_pct', label: 'Commission %' }, { key: 'status', label: 'Status', status: true }],
    fields: [
      { name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone', type: 'phone', required: true },
      { name: 'branch', label: 'Branch', type: 'select', options: BRANCHES, required: true }, { name: 'commission_pct', label: 'Commission %', type: 'number', min: 0, max: 5 }, STATUS,
    ],
  },
  '/em-list': {
    entity: 'employee_camp', title: 'Employee camp list', module: 'hr', addLabel: 'Add camp', editable: true,
    columns: [{ key: 'camp_name', label: 'Camp' }, { key: 'location', label: 'Location' }, { key: 'date', label: 'Date', date: true }, { key: 'staff', label: 'Staff' }, { key: 'leads', label: 'Leads' }],
    fields: [
      { name: 'camp_name', label: 'Camp name', required: true }, { name: 'location', label: 'Location', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'staff', label: 'Staff count', type: 'number', min: 1 }, { name: 'leads', label: 'Leads collected', type: 'number', min: 0 },
    ],
  },
  '/incentives': {
    entity: 'incentive', title: 'Incentive', module: 'hr', addLabel: 'Add incentive', editable: true,
    columns: [{ key: 'employee', label: 'Employee' }, { key: 'designation', label: 'Designation' }, { key: 'month', label: 'Month' }, { key: 'target', label: 'Target' },
      { key: 'achieved', label: 'Achieved' }, { key: 'amount', label: 'Incentive', money: true }],
    fields: [
      { name: 'employee', label: 'Employee', required: true }, { name: 'designation', label: 'Designation' }, { name: 'month', label: 'Month (e.g. Dec 2026)', required: true },
      { name: 'target', label: 'Target', type: 'number', min: 0, required: true }, { name: 'achieved', label: 'Achieved', type: 'number', min: 0 }, { name: 'amount', label: 'Incentive amount', type: 'number', min: 0 },
    ],
  },
  '/holiday-info': {
    entity: 'holiday', title: 'Holiday', module: 'hr', addLabel: 'Add holiday', editable: true, deletable: true,
    columns: [{ key: 'date', label: 'Date', date: true }, { key: 'name', label: 'Holiday' }, { key: 'type', label: 'Type' }, { key: 'branches', label: 'Branches' }],
    fields: [
      { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'name', label: 'Holiday name', required: true },
      { name: 'type', label: 'Type', type: 'select', options: ['Public', 'Restricted', 'Branch'] }, { name: 'branches', label: 'Branches', help: 'All, or codes like YPR, SGR' },
    ],
  },
  '/designation': {
    entity: 'designation', title: 'Designation', module: 'hr', addLabel: 'Add designation', editable: true,
    columns: [{ key: 'name', label: 'Designation' }, { key: 'level', label: 'Level' }, { key: 'status', label: 'Status', status: true }],
    fields: [{ name: 'name', label: 'Designation', required: true }, { name: 'level', label: 'Level', type: 'number', min: 1, max: 10 }, STATUS],
  },
  '/dynamic-assigned-value': {
    entity: 'dynamic_value', title: 'Dynamic assign value', module: 'hr', addLabel: 'Add value', editable: true,
    note: 'Business rule values the clone uses. Values here are training defaults (ASSUMPTION - confirm with the manager).',
    columns: [{ key: 'key', label: 'Setting' }, { key: 'value', label: 'Value' }, { key: 'description', label: 'Description' }],
    fields: [{ name: 'key', label: 'Setting', required: true }, { name: 'value', label: 'Value', required: true }, { name: 'description', label: 'Description', full: true }],
  },
  '/hr-report/attendance': {
    entity: 'attendance', title: 'Attendance report', module: 'hr',
    columns: [{ key: 'employee', label: 'Employee' }, { key: 'date', label: 'Date', date: true }, { key: 'status', label: 'Status', status: true }],
  },
  // ---------------------------------------------------------------- legal
  '/legal-prospect/legal-prospect-report': {
    entity: 'legal_prospect', title: 'Legal prospect report', module: 'legal', addLabel: 'Add legal prospect', editable: true,
    columns: [{ key: 'case_no', label: 'Case no' }, { key: 'member', label: 'Member' }, { key: 'member_code', label: 'Code' }, { key: 'overdue_amount', label: 'Overdue', money: true },
      { key: 'overdue_months', label: 'Months' }, { key: 'stage', label: 'Stage' }, { key: 'court', label: 'Court' }, { key: 'next_hearing', label: 'Next hearing', date: true }, { key: 'advocate', label: 'Advocate' }],
    fields: [
      { name: 'member', label: 'Member name', required: true }, { name: 'member_code', label: 'Member code' },
      { name: 'overdue_amount', label: 'Overdue amount', type: 'number', min: 1, required: true }, { name: 'overdue_months', label: 'Overdue months', type: 'number', min: 1 },
      { name: 'advocate', label: 'Advocate' }, { name: 'next_hearing', label: 'Next date', type: 'date' },
    ],
  },
};
