import { lazy, ReactNode } from 'react';
import { matchPath } from 'react-router-dom';
import { ALL_ROUTES, pathOnly } from './menu';
import Placeholder from './pages/Placeholder';
import { ENTITY_PAGES } from './pages/generic/entities';

const L = (f: () => Promise<any>, name = 'default') => lazy(() => f().then((m) => ({ default: m[name] })));

const HomeDashboard = L(() => import('./pages/HomeDashboard'));
const CrmDashboard = L(() => import('./pages/crm/CrmDashboards'), 'CrmDashboard');
const MyDashboard = L(() => import('./pages/crm/CrmDashboards'), 'MyDashboard');
const Campaigns = L(() => import('./pages/crm/Campaigns'), 'Campaigns');
const Allocation = L(() => import('./pages/crm/Allocation'), 'Allocation');
const DailySales = L(() => import('./pages/crm/Allocation'), 'DailySales');
const LeadList = L(() => import('./pages/crm/LeadList'));
const LeadPage = L(() => import('./pages/crm/LeadPage'));
const TrainerHome = L(() => import('./trainer/pages/TrainerHome'));
const LessonPage = L(() => import('./trainer/pages/Learning'), 'LessonPage');
const QuizPage = L(() => import('./trainer/pages/Learning'), 'QuizPage');
const RemedialPage = L(() => import('./trainer/pages/Learning'), 'RemedialPage');
const SupervisorView = L(() => import('./trainer/pages/Supervisor'), 'SupervisorView');
const TraineeDetail = L(() => import('./trainer/pages/Supervisor'), 'TraineeDetail');
const ContentAdmin = L(() => import('./trainer/pages/ContentAdmin'));
const RoleplayReview = L(() => import('./trainer/pages/RoleplayReview'));
const RecordsPage = L(() => import('./pages/generic/RecordsPage'));
const ops = (n: string) => L(() => import('./pages/ops/Creation'), n);
const mem = (n: string) => L(() => import('./pages/ops/Members'), n);
const rcp = (n: string) => L(() => import('./pages/ops/Receipts'), n);
const doc = (n: string) => L(() => import('./pages/ops/Documents'), n);
const rep = (n: string) => L(() => import('./pages/ops/OpsReports'), n);
const acc = (n: string) => L(() => import('./pages/accounts/Accounts'), n);
const adm = (n: string) => L(() => import('./pages/admin/Admin'), n);
const SchemePage = ops('SchemePage');
const GroupPage = ops('GroupPage');
const MemberList = mem('MemberList');
const MemberEntry = mem('MemberEntry');
const MemberView = mem('MemberView');
const ReceiptPage = rcp('ReceiptPage');
const DueList = rcp('DueList');
const UnsettleReport = rcp('UnsettleReport');
const SettleReport = rcp('SettleReport');
const AgentTransfer = rcp('AgentTransfer');
const AuctionPage = L(() => import('./pages/ops/Auction'), 'AuctionPage');
const MinuteFormPage = doc('MinuteFormPage');
const GuarantorPage = doc('GuarantorPage');
const GeneratePayable = doc('GeneratePayable');
const PaymentVoucherPage = doc('PaymentVoucherPage');
const PaidVoucherPage = doc('PaidVoucherPage');
const EnrollmentReport = rep('EnrollmentReport');
const GroupBusiness = rep('GroupBusiness');
const AgreementList = rep('AgreementList');
const VoucherPage = acc('VoucherPage');
const JournalPage = acc('JournalPage');
const PostingPage = acc('PostingPage');
const LedgerCreation = acc('LedgerCreation');
const LedgerStatement = acc('LedgerStatement');
const ProfitLoss = acc('ProfitLoss');
const BalanceSheet = acc('BalanceSheet');
const TrialBalance = acc('TrialBalance');
const DayBook = acc('DayBook');
const CashBook = acc('CashBook');
const SalesRegister = acc('SalesRegister');
const GstReport = acc('GstReport');
const BankReconciliation = acc('BankReconciliation');
const CompanyView = adm('CompanyView');
const BranchList = adm('BranchList');
const OrgHierarchy = adm('OrgHierarchy');
const EmployeeList = adm('EmployeeList');
const EmployeeStrength = adm('EmployeeStrength');
const LegalDashboard = adm('LegalDashboard');
const LegalProspectReport = adm('LegalProspectReport');
const SuitCaseWise = adm('SuitCaseWise');
const SubscriberWise = adm('SubscriberWise');

const CUSTOM = new Set(['/legal-prospect/legal-prospect-report']);
const recordScreens = Object.keys(ENTITY_PAGES)
  .filter((p) => !CUSTOM.has(p))
  .map((path) => ({ path, element: <RecordsPage /> }));

/** Screens that are built. Every other menu route falls back to the "Coming in Phase N" placeholder. */
export const SCREENS: { path: string; element: ReactNode }[] = [
  { path: '/dashboard', element: <HomeDashboard /> },
  { path: '/crm/dashboard', element: <CrmDashboard /> },
  { path: '/crm/my-dashboard', element: <MyDashboard /> },
  { path: '/crm/campaigns', element: <Campaigns /> },
  { path: '/crm/allocation', element: <Allocation /> },
  { path: '/crm/list/:status', element: <LeadList /> },
  { path: '/crm/lead/:id', element: <LeadPage /> },
  { path: '/crm/daily-sales-report', element: <DailySales /> },
  { path: '/trainer', element: <TrainerHome /> },
  { path: '/trainer/lesson/:id', element: <LessonPage /> },
  { path: '/trainer/quiz/:id', element: <QuizPage /> },
  { path: '/trainer/remedial/:topic', element: <RemedialPage /> },
  { path: '/trainer/supervisor', element: <SupervisorView /> },
  { path: '/trainer/supervisor/:uid', element: <TraineeDetail /> },
  { path: '/trainer/content', element: <ContentAdmin /> },
  { path: '/trainer/roleplay/:id', element: <RoleplayReview /> },
  // Phase 4 - operations
  { path: '/create/scheme', element: <SchemePage /> },
  { path: '/create/group', element: <GroupPage /> },
  { path: '/member-list', element: <MemberList /> },
  { path: '/member-entry', element: <MemberEntry /> },
  { path: '/member-entry/:id', element: <MemberEntry /> },
  { path: '/member-view/:id', element: <MemberView /> },
  { path: '/dashboard/directReciept', element: <ReceiptPage /> },
  { path: '/collection/duelist', element: <DueList /> },
  { path: '/collection/dailyunsettle', element: <UnsettleReport /> },
  { path: '/collection/dailycollectionreport', element: <SettleReport /> },
  { path: '/agent-transfer', element: <AgentTransfer /> },
  { path: '/enrollment', element: <EnrollmentReport /> },
  { path: '/group-bussiness', element: <GroupBusiness /> },
  { path: '/agreement-list', element: <AgreementList /> },
  // Phase 5 - auction, guarantor, payments
  { path: '/generatepayable', element: <GeneratePayable /> },
  { path: '/auction/auctioninformation/:tab', element: <AuctionPage /> },
  { path: '/minute-form', element: <MinuteFormPage /> },
  { path: '/document-dept-gaurantor', element: <GuarantorPage /> },
  { path: '/document-admin-list', element: <GuarantorPage /> },
  { path: '/document-super-admin-list', element: <GuarantorPage /> },
  { path: '/paymentinformation/:num', element: <PaymentVoucherPage /> },
  { path: '/paymentvoucher/:kind', element: <PaidVoucherPage /> },
  // Phase 6 - accounts
  { path: '/group-creation', element: <LedgerCreation /> },
  { path: '/fd-list', element: <VoucherPage /> },
  { path: '/deposite-list', element: <VoucherPage /> },
  { path: '/withdrawal-list', element: <VoucherPage /> },
  { path: '/general-payment-list', element: <VoucherPage /> },
  { path: '/petty-cash-list', element: <VoucherPage /> },
  { path: '/general-receipt-list', element: <VoucherPage /> },
  { path: '/contra-voucher-list', element: <VoucherPage /> },
  { path: '/expense-asset-list', element: <VoucherPage /> },
  { path: '/journal-voucher-list', element: <JournalPage /> },
  { path: '/posting', element: <PostingPage /> },
  { path: '/collection/banksummary', element: <BankReconciliation /> },
  { path: '/accountledger-view', element: <LedgerStatement /> },
  { path: '/cashledger-view', element: <LedgerStatement /> },
  { path: '/pettycashledger-view', element: <LedgerStatement /> },
  { path: '/chequeledger-view', element: <LedgerStatement /> },
  { path: '/bank-accountledger-view', element: <LedgerStatement /> },
  { path: '/gst-report', element: <GstReport /> },
  { path: '/p-l', element: <ProfitLoss /> },
  { path: '/balance-sheet', element: <BalanceSheet /> },
  { path: '/trail-balance', element: <TrialBalance /> },
  { path: '/day-book', element: <DayBook /> },
  { path: '/total-commission', element: <SalesRegister /> },
  { path: '/cash-book', element: <CashBook /> },
  // Phase 6 - HR, legal, settings
  { path: '/employee-list', element: <EmployeeList /> },
  { path: '/hr-report/strength', element: <EmployeeStrength /> },
  { path: '/legal-prospect/legal-dashboard', element: <LegalDashboard /> },
  { path: '/legal-prospect/legal-prospect-report', element: <LegalProspectReport /> },
  { path: '/legal-prospect/suite-case-wise-report', element: <SuitCaseWise /> },
  { path: '/legal-prospect/subscriber-suit-file-report', element: <SubscriberWise /> },
  { path: '/company-view', element: <CompanyView /> },
  { path: '/branch-list', element: <BranchList /> },
  { path: '/organization-hierarchy', element: <OrgHierarchy /> },
  ...recordScreens,
];

export function placeholderRoutes() {
  const paths = Array.from(new Set(ALL_ROUTES.filter((r) => r.path).map((r) => pathOnly(r.path!))));
  const isBuilt = (p: string) => SCREENS.some((s) => matchPath(s.path, p));
  return paths.filter((p) => !isBuilt(p)).map((p) => ({ path: p, element: <Placeholder /> }));
}
