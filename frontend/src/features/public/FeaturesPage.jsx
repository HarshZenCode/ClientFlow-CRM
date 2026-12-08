import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/index.jsx';
import { IMAGES } from '../../config/images.js';

const SECTIONS = [
  { title: 'Dashboard', points: ['KPI cards for leads, customers, open and won deals, revenue, conversion and overdue follow-ups', 'Monthly revenue and lead conversion charts', 'Pipeline value by stage and lead-source breakdown', 'Filters: last 7 days, last 30 days, this month, this quarter, this year, or a custom range', 'Recent activity, upcoming tasks and team performance'] },
  { title: 'Leads', points: ['Create, edit and archive leads with source, priority and estimated value', 'Search, filter by status, source, priority and owner, and sort', 'CSV import with row-by-row validation and duplicate detection, and CSV export', 'Follow-up dates, notes and a full activity timeline', 'Convert qualified leads into customers, optionally creating a deal, in one transaction'] },
  { title: 'Customers and companies', points: ['Customer profiles with Overview, Deals, Activities, Tasks and Notes tabs', 'Company records with linked customers, deals, won value and activity', 'Archive instead of delete, so reporting history is preserved'] },
  { title: 'Deals and pipeline', points: ['Kanban board with stage totals, drag-and-drop, and a stage menu on every card', 'Table view with the same stage controls', 'Win or lose a deal with a recorded reason, and see its effect on revenue immediately'] },
  { title: 'Tasks and activities', points: ['Follow-up tasks with due dates; overdue items are flagged automatically', 'List view and a month calendar', 'Log calls, meetings, emails and follow-ups against any record'] },
  { title: 'Reports', points: ['Sales: booked revenue, won and lost counts, win rate, average deal size, monthly trend', 'Leads: volume, conversion rate, breakdown by source and status', 'Team performance per sales representative', 'Every report exports to CSV'] },
  { title: 'Security and team', points: ['Sales reps see only the records assigned to them', 'Administrators manage users, roles and access', 'Secure sign-in with HttpOnly session cookies and automatic session renewal', 'Passwords are stored as irreversible hashes'] },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-16 sm:px-6 sm:pt-20">
        <h1 className="text-3xl font-semibold tracking-tight">Features</h1>
        <p className="mt-3 max-w-2xl text-base text-muted">Everything ClientFlow CRM does, grouped by the part of your sales process it supports.</p>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <img src={IMAGES.featuresBanner} alt="A tidy desk with a laptop and notebook" loading="lazy"
          className="h-56 w-full rounded-2xl border border-border object-cover sm:h-72" />
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {SECTIONS.map((s) => (
            <article key={s.title} className="rounded-lg border border-border bg-surface p-6">
              <h2 className="text-base font-semibold">{s.title}</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {s.points.map((p) => <li key={p} className="flex gap-2"><span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />{p}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Ready to look around?</h2>
            <p className="mt-1 text-sm text-muted">Sign in with your workspace account, or contact us to get one.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/login"><Button>Sign in</Button></Link>
            <Link to="/contact" className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-3.5 text-sm font-medium hover:bg-bg">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
