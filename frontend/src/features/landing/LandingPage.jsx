import { Link } from 'react-router-dom';
import {
  ArrowRight, BarChart3, Briefcase, Check, CheckSquare, ChevronDown, FileSpreadsheet, GitBranch,
  Shield, ShieldCheck, Sparkles, Target, TrendingUp, Users, Zap, Download, Upload, Bell, Search, Building2,
} from 'lucide-react';
import { Button } from '../../components/ui/index.jsx';
import { IMAGES } from '../../config/images.js';
import LiveStats from './LiveStats.jsx';
import InquiryForm from '../../components/public/InquiryForm.jsx';

/* ---------- Widgets (Tailwind only) ---------- */

function Widget({ className = '', children }) {
  return <div className={`rounded-2xl border border-border bg-surface/90 p-4 shadow-sm backdrop-blur ${className}`}>{children}</div>;
}

function Kpi({ label, value, delta, tone = 'up' }) {
  return (
    <Widget>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${tone === 'up' ? 'text-primary' : 'text-aurora-red'}`}>
        <TrendingUp className={`h-3 w-3 ${tone === 'down' ? 'rotate-180' : ''}`} aria-hidden="true" />{delta}
      </p>
    </Widget>
  );
}

const BARS = [38, 52, 44, 67, 58, 81, 74, 96];
function MiniChart() {
  return (
    <Widget>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Booked revenue</p>
        <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">Last 8 months</span>
      </div>
      <div className="mt-6 flex h-36 items-end gap-2" role="img" aria-label="Illustrative bar chart of rising monthly revenue">
        {BARS.map((h, i) => (
          <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary/40 to-primary" style={{ height: `${h}%` }} />
        ))}
      </div>
    </Widget>
  );
}

const STAGES = [
  { name: 'Qualification', value: '₹1.2L', pct: 35 },
  { name: 'Proposal', value: '₹2.8L', pct: 60 },
  { name: 'Negotiation', value: '₹3.6L', pct: 82 },
  { name: 'Won', value: '₹4.1L', pct: 100 },
];
function PipelineWidget() {
  return (
    <Widget>
      <p className="text-sm font-semibold">Pipeline by stage</p>
      <ul className="mt-4 space-y-3">
        {STAGES.map((s) => (
          <li key={s.name}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-muted">{s.name}</span>
              <span className="font-medium tabular-nums">{s.value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-primary" style={{ width: `${s.pct}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

function TasksWidget() {
  const items = [
    { t: 'Send revised proposal', s: 'Due today', done: false },
    { t: 'Follow up with Karan Joshi', s: 'Overdue', done: false, late: true },
    { t: 'Demo for procurement', s: 'Completed', done: true },
  ];
  return (
    <Widget>
      <p className="text-sm font-semibold">Today’s tasks</p>
      <ul className="mt-3 space-y-2.5">
        {items.map((i) => (
          <li key={i.t} className="flex items-center gap-3 text-sm">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${i.done ? 'border-primary bg-primary text-ink' : 'border-border'}`}>
              {i.done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </span>
            <span className={`min-w-0 flex-1 truncate ${i.done ? 'text-muted line-through' : ''}`}>{i.t}</span>
            <span className={`text-[11px] font-medium ${i.late ? 'text-aurora-red' : 'text-muted'}`}>{i.s}</span>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

function LeadScoreWidget() {
  const rows = [
    { name: 'Vikram Singh', src: 'Website', score: 92 },
    { name: 'Ananya Iyer', src: 'Referral', score: 78 },
    { name: 'Karan Joshi', src: 'Cold call', score: 64 },
  ];
  return (
    <Widget>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Priority leads</p>
        <Search className="h-4 w-4 text-muted" aria-hidden="true" />
      </div>
      <ul className="mt-4 divide-y divide-border">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">{r.name.split(' ').map((p) => p[0]).join('')}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{r.name}</p>
              <p className="text-xs text-muted">{r.src}</p>
            </div>
            <span className="rounded-md bg-primary/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">{r.score}</span>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

function CsvPreviewWidget() {
  const rows = [
    ['Rahul Sharma', 'Acme Tech', 'HIGH', '✓'],
    ['Priya Menon', 'Zenith Retail', 'MEDIUM', '✓'],
    ['Sara Thomas', '—', 'MEDIUM', '✓'],
    ['(blank)', '—', 'LOW', '✕ First name required'],
  ];
  return (
    <Widget className="p-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="text-sm font-semibold">leads-import.csv</p>
        <span className="text-xs text-muted">3 imported · 1 rejected</span>
      </div>
      <table className="min-w-full text-left text-xs">
        <thead className="bg-bg/60 text-muted">
          <tr><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Company</th><th className="px-4 py-2 font-medium">Priority</th><th className="px-4 py-2 font-medium">Result</th></tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.join('|')}>
              {r.map((c, i) => <td key={i} className={`px-4 py-2.5 ${i === 3 && c.startsWith('✕') ? 'text-aurora-red' : i === 3 ? 'text-primary' : ''}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Widget>
  );
}

/* ---------- Content ---------- */

const MODULES = [
  {
    id: 'leads', image: IMAGES.landingLeads, alt: 'A notebook and pen on a desk, representing new leads',
    eyebrow: 'Leads', title: 'Never lose track of a prospect again.',
    text: 'Capture every enquiry from your website, referrals, events and cold calls. Set a priority, a source and a follow-up date, and see the full history on one page.',
    points: ['Search by name, email or company in one box', 'Filter by status, source, priority and owner', 'Import a spreadsheet with row-by-row checks', 'Convert qualified leads into customers in one step'],
    widget: <LeadScoreWidget />,
  },
  {
    id: 'pipeline', image: IMAGES.landingPipeline, alt: 'Sticky notes arranged on a wall, representing a sales pipeline', reverse: true,
    eyebrow: 'Deals and pipeline', title: 'See every deal move, stage by stage.',
    text: 'A kanban board shows the value in each stage at a glance. Drag a card to the next stage or use the stage menu. Losing a deal asks for a reason, so you learn from it.',
    points: ['Column totals update the moment a deal moves', 'Win or lose a deal with a recorded reason', 'Table view with the same controls', 'Stage changes appear in the activity timeline'],
    widget: <PipelineWidget />,
  },
  {
    id: 'customers', image: IMAGES.landingCustomers, alt: 'A bright office with colleagues talking at a table',
    eyebrow: 'Customers and companies', title: 'Every customer, with the full story attached.',
    text: 'Contacts, companies, deals, tasks and notes sit together. Open a customer and see what was agreed, what is open and what happened last week.',
    points: ['Overview, deals, activities, tasks and notes tabs', 'Companies roll up their customers and won value', 'Archive instead of delete, so reports stay accurate', 'Export the customer list as CSV'],
    widget: <Kpi label="Won value · Acme Technologies" value="₹6.0L" delta="2 customers, 3 open deals" />,
  },
  {
    id: 'tasks', image: IMAGES.landingTasks, alt: 'A planner with a pen on a wooden desk', reverse: true,
    eyebrow: 'Tasks and activity', title: 'Follow-ups happen when they are due.',
    text: 'Tasks carry due dates. Anything past its date is flagged automatically, shows on the dashboard, and can be filtered in one click. Calls, meetings and emails are logged in seconds.',
    points: ['Overdue tasks flagged from the due date', 'List view and a month calendar', 'Log calls, meetings, emails and notes', 'Completing a task writes it to the activity log'],
    widget: <TasksWidget />,
  },
  {
    id: 'reports', image: IMAGES.landingReports, alt: 'A laptop displaying charts, representing reporting',
    eyebrow: 'Reports', title: 'Numbers you can trust, without building a spreadsheet.',
    text: 'Sales, lead conversion and team performance are calculated from live records. Every report exports to CSV, so your finance team can work with the same figures.',
    points: ['Booked revenue and monthly trend', 'Win rate and average deal size', 'Conversion by lead source and status', 'Performance per sales representative'],
    widget: <MiniChart />,
  },
];

const CSV_STEPS = [
  { icon: Download, title: 'Download the template', text: 'Get a ready-made CSV with the right column names and one example row.' },
  { icon: Upload, title: 'Fill it in and upload', text: 'Up to 500 rows and 1 MB per file. Source and priority values are checked.' },
  { icon: FileSpreadsheet, title: 'Review the result', text: 'Imported rows are added straight away. Rejected rows show the exact line and reason.' },
];

const CAPABILITIES = [
  { icon: Target, title: 'Lead management', text: 'Capture leads, set priorities and follow-up dates, and keep the whole history in one timeline.', span: 'lg:col-span-2' },
  { icon: Briefcase, title: 'Kanban pipeline', text: 'Drag deals between stages. Every move is validated and logged automatically.' },
  { icon: FileSpreadsheet, title: 'CSV import and export', text: 'Bring in a spreadsheet with checks and duplicate detection. Export any list.' },
  { icon: GitBranch, title: 'One-step conversion', text: 'Turn a qualified lead into a customer and an optional deal in a single transaction.', span: 'lg:col-span-2' },
  { icon: CheckSquare, title: 'Tasks that don’t slip', text: 'Due dates drive overdue flags, a calendar view, and dashboard reminders.' },
  { icon: BarChart3, title: 'Honest reporting', text: 'Booked revenue, win rate, conversion and team performance, calculated from live records.' },
  { icon: Bell, title: 'Smart reminders', text: 'The header shows how many tasks are overdue, so nothing slips between screens.' },
  { icon: Building2, title: 'Companies and contacts', text: 'Group customers under the company they work for, with won value rolled up.' },
];

const METRICS = [
  { name: 'Booked revenue', def: 'Total value of deals marked won in the selected period.' },
  { name: 'Win rate', def: 'Won deals divided by all deals closed (won or lost) in the period.' },
  { name: 'Conversion rate', def: 'Leads created in the period that became customers, divided by leads created.' },
  { name: 'Overdue follow-ups', def: 'Open tasks past their due date, plus open leads with a passed follow-up date.' },
];

const USE_CASES = [
  { image: IMAGES.landingStartup, title: 'Startups', text: 'Founders run the first pipeline themselves, then hand it to the first hires without losing history.' },
  { image: IMAGES.landingAgency, title: 'Agencies', text: 'Track every client, their projects and the proposals you owe them, in one shared workspace.' },
  { image: IMAGES.landingField, title: 'Field sales', text: 'Log a visit in seconds on a phone, with the next follow-up already scheduled.' },
  { image: IMAGES.landingConsult, title: 'Consultancies', text: 'Keep referrals, engagements and renewals visible to the whole partner group.' },
];

const SECURITY = [
  [ShieldCheck, 'Permissions enforced on the server, not only hidden in the interface'],
  [Shield, 'Passwords stored as irreversible hashes; sessions in secure HttpOnly cookies'],
  [Users, 'Deactivate a user in one click; their sessions end immediately'],
  [Zap, 'Sign-in protected against repeated guessing'],
  [Search, 'Sales reps only see their own pipeline, tasks and performance'],
];

const STEPS = [
  { title: 'Set up your team', text: 'An administrator adds each sales representative and shares a starting password.' },
  { title: 'Load your pipeline', text: 'Add leads by hand or import a spreadsheet. Duplicates are flagged before they multiply.' },
  { title: 'Work the day', text: 'Follow up on overdue tasks, log calls, move deals and convert qualified leads.' },
  { title: 'Review the results', text: 'Check the dashboard and reports, then export whatever your finance team needs.' },
];

const FAQ = [
  { q: 'Who can see my records?', a: 'Sales representatives see the leads, customers, deals and tasks assigned to them. Administrators see everything and manage the team.' },
  { q: 'How do accounts get created?', a: 'An administrator creates each account and shares the starting password. Users can change it in Settings at any time.' },
  { q: 'Is my data exportable?', a: 'Yes. Leads, customers and every report can be exported as CSV whenever you need.' },
  { q: 'What does “booked revenue” mean?', a: 'It is the total value of deals marked as won in the selected period. Payments collected are not tracked in this version.' },
  { q: 'Can I import my existing contacts?', a: 'Yes. Download the lead template, fill it in, and upload it. Each row is checked and rejected rows explain why.' },
  { q: 'Does it work on a phone?', a: 'Yes. Layouts adapt from small phones to large desktops, with a navigation drawer on mobile.' },
  { q: 'What happens if someone leaves the team?', a: 'Deactivate their account. They are signed out straight away, and their records stay in the system for history.' },
  { q: 'Where do I get help?', a: 'Use the Contact page to reach support, or ask your administrator for workspace-specific questions.' },
];

export default function LandingPage() {
  return (
    <>
      {/* 1. Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute top-40 -left-24 h-72 w-72 rounded-full bg-frost-3/20 blur-3xl" />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Built for small sales teams
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Close more deals with a CRM that keeps every lead <span className="text-primary">moving</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted">
              Leads, customers, deals and follow-ups in one calm workspace. Your team always knows the next step, and
              managers see the numbers without asking for a report.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login"><Button className="h-11 px-5 shadow-glow">Sign in to your workspace <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button></Link>
              <a href="#modules" className="inline-flex h-11 items-center rounded-md border border-border bg-surface px-5 text-sm font-medium hover:bg-bg">Take the tour</a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {['Role-based access', 'CSV import and export', 'Automatic overdue tracking'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" aria-hidden="true" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="grid grid-cols-2 gap-3">
              <Kpi label="Open pipeline" value="₹11.7L" delta="+18% this month" />
              <Kpi label="Won revenue" value="₹4.1L" delta="6 deals closed" />
              <Kpi label="Conversion" value="34.5%" delta="+4.2 pts" />
              <Kpi label="Overdue" value="3" delta="2 follow-ups" tone="down" />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <MiniChart />
              <PipelineWidget />
            </div>
            <div className="mt-3"><TasksWidget /></div>
            <p className="mt-3 text-center text-[11px] text-muted">Illustrative preview with sample figures</p>
          </div>
        </div>
      </section>

      {/* 2. Capabilities strip */}
      <section aria-label="Modules" className="border-y border-border bg-surface/60">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 text-center text-sm font-medium text-muted sm:grid-cols-4 sm:px-6">
          {[['Leads', Target], ['Deals', Briefcase], ['Tasks', CheckSquare], ['Reports', BarChart3]].map(([label, Icon]) => (
            <li key={label} className="flex items-center justify-center gap-2"><Icon className="h-4 w-4 text-primary" aria-hidden="true" />{label}</li>
          ))}
        </ul>
      </section>

      {/* 3. Photo feature */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl border border-border">
          <img src={IMAGES.landingFeature} alt="A sales team reviewing their pipeline together" loading="lazy" className="h-full max-h-[420px] w-full object-cover" />
          <div className="absolute inset-x-4 bottom-4 rounded-xl border border-border bg-surface/90 p-4 backdrop-blur">
            <p className="text-sm font-semibold">Morning pipeline review</p>
            <p className="text-xs text-muted">Open deals, follow-ups due today and what changed overnight</p>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-primary">Made for daily selling</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Start every day knowing exactly what to do.</h2>
          <p className="mt-3 leading-7 text-muted">Your dashboard puts overdue follow-ups, hot leads and stalled deals at the top, so the first hour goes to the right calls.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {['Overdue work is flagged automatically', 'Every stage change and call is logged', 'Reports update as soon as a deal closes'].map((t) => (
              <li key={t} className="flex items-center gap-3"><Check className="h-4 w-4 text-primary" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Product tour */}
      <section id="modules" className="scroll-mt-24 border-t border-border bg-surface/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold text-primary">Product tour</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight">Each part of the sales process, in one place.</h2>
          <div className="mt-16 space-y-24">
            {MODULES.map((m) => (
              <article key={m.id} className={`grid items-center gap-10 lg:grid-cols-2 ${m.reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
                <div className="overflow-hidden rounded-3xl border border-border">
                  <img src={m.image} alt={m.alt} loading="lazy" className="h-72 w-full object-cover sm:h-80" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-primary">{m.eyebrow}</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">{m.title}</h3>
                  <p className="mt-3 leading-7 text-muted">{m.text}</p>
                  <ul className="mt-5 space-y-2.5 text-sm">
                    {m.points.map((p) => <li key={p} className="flex items-start gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{p}</li>)}
                  </ul>
                  <div className="mt-6 max-w-sm">{m.widget}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. CSV import */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-primary">Import and export</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Bring your spreadsheet with you.</h2>
          <p className="mt-3 leading-7 text-muted">Moving from spreadsheets should not take a week. Import, check, and start working the same day.</p>
          <ol className="mt-8 space-y-6">
            {CSV_STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><s.icon className="h-5 w-5" aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-semibold">{i + 1}. {s.title}</p>
                  <p className="mt-1 text-sm text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <CsvPreviewWidget />
      </section>

      {/* 6. Capabilities bento */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-24 border-t border-border px-4 py-20 sm:px-6">
        <p className="text-sm font-semibold text-primary">Everything included</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight">Everything the sales team needs, nothing it doesn’t.</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((f) => (
            <article key={f.title} className={`group rounded-2xl border border-border bg-surface p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-glow ${f.span || ''}`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary transition-colors group-hover:bg-primary group-hover:text-ink">
                <f.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 7. Metrics */}
      <section className="border-y border-border bg-surface/60 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-3">
          <div>
            <p className="text-sm font-semibold text-primary">Clear definitions</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Every number explains itself.</h2>
            <p className="mt-3 text-sm leading-6 text-muted">No hidden formulas. Each figure on the dashboard and in reports uses the definition below, so your team argues about strategy, not arithmetic.</p>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {METRICS.map((m) => (
              <Widget key={m.name}>
                <dt className="text-sm font-semibold">{m.name}</dt>
                <dd className="mt-2 text-sm leading-6 text-muted">{m.def}</dd>
              </Widget>
            ))}
          </dl>
        </div>
      </section>

      {/* 8. Use cases with photos */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className="text-sm font-semibold text-primary">Who it’s for</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Built for teams that sell by relationship.</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {USE_CASES.map((u) => (
            <article key={u.title} className="overflow-hidden rounded-2xl border border-border bg-surface">
              <img src={u.image} alt="" loading="lazy" className="h-40 w-full object-cover" />
              <div className="p-5">
                <h3 className="text-base font-semibold">{u.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{u.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 9. How it works */}
      <section className="border-t border-border bg-surface/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold text-primary">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">From set-up to results in four steps.</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border border-border bg-surface p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-ink">{i + 1}</span>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 10. Security and roles */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-primary">Security and access</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Access that matches how your team works.</h2>
          <p className="mt-3 text-muted">Reps only see their own pipeline. Administrators keep control of users, roles and data.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {SECURITY.map(([Icon, text]) => (
              <li key={text} className="flex gap-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span>{text}</span></li>
            ))}
          </ul>
        </div>
        <Widget className="p-6">
          <p className="text-sm font-semibold">Role access</p>
          <div className="mt-4 space-y-3">
            {[
              ['Administrator', 'All leads, deals, customers, reports and team settings', 'bg-primary text-ink'],
              ['Sales representative', 'Own leads, deals, tasks and personal performance', 'bg-frost-3/30 text-text'],
            ].map(([role, desc, cls]) => (
              <div key={role} className="rounded-xl border border-border p-4">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{role}</span>
                <p className="mt-2 text-sm text-muted">{desc}</p>
              </div>
            ))}
          </div>
        </Widget>
      </section>

      {/* 11. Team photo band */}
      <section className="relative h-72 overflow-hidden sm:h-96">
        <img src={IMAGES.landingTeam} alt="A team collaborating around a laptop" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-polar-1/90 via-polar-1/60 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-6xl items-center px-4 sm:px-6">
          <div className="max-w-xl text-snow-0">
            <h2 className="text-3xl font-semibold tracking-tight">One shared pipeline. Clear ownership. Less chasing.</h2>
            <p className="mt-3 text-snow-2">Everyone sees the same deals, and everyone knows whose follow-up is next.</p>
          </div>
        </div>
      </section>

      <LiveStats />

      <section id="enquiry" className="mx-auto grid max-w-6xl scroll-mt-24 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-sm font-semibold text-primary">Talk to us</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Send us a query.</h2>
          <p className="mt-3 leading-7 text-muted">Tell us about your team and what you need. A real person on our team reads every enquiry and replies as soon as they can.</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface/70 p-6 backdrop-blur-xl lg:col-span-3">
          <InquiryForm />
        </div>
      </section>

      {/* 12. FAQ */}
      <section className="py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-sm font-semibold text-primary">FAQ</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Questions, answered.</h2>
          <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-surface">
            {FAQ.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                  {item.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-polar-1 p-10 text-snow-0 sm:p-14">
          <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-3xl font-semibold tracking-tight">Ready to see your pipeline clearly?</h2>
              <p className="mt-3 text-snow-2">Sign in with the account your administrator created, or contact us to set one up.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login"><Button className="h-11 px-5">Sign in</Button></Link>
              <Link to="/contact" className="inline-flex h-11 items-center rounded-md border border-polar-3 px-5 text-sm font-medium text-snow-0 hover:bg-polar-2">Contact us</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
