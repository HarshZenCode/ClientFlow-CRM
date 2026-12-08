import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/index.jsx';
import { IMAGES } from '../../config/images.js';

const VALUES = [
  { title: 'Clarity over clutter', text: 'Every screen answers one question: what should I do next, and how are we doing?' },
  { title: 'Your data, your control', text: 'Records belong to your business. Export them at any time as CSV.' },
  { title: 'Honest numbers', text: 'Revenue, conversion and overdue counts are calculated from the records themselves, with the rules written down.' },
  { title: 'Built to be used daily', text: 'Fast forms, keyboard shortcuts, and layouts that work on a phone between meetings.' },
];

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto max-w-3xl px-4 pb-8 pt-16 sm:px-6 sm:pt-20">
        <h1 className="text-3xl font-semibold tracking-tight">About ClientFlow CRM</h1>
        <p className="mt-4 text-base text-muted">
          ClientFlow CRM is a focused customer relationship management tool for small businesses, startups and sales teams
          that have outgrown spreadsheets but do not need an enterprise platform.
        </p>
        <p className="mt-4 text-base text-muted">
          The goal is simple: make sure every lead gets a timely follow-up, every deal has a clear next step, and every
          manager can see the pipeline without asking for a report.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-xl font-semibold tracking-tight">What we believe</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2">
          {VALUES.map((v) => (
            <li key={v.title} className="rounded-lg border border-border bg-surface p-6">
              <h3 className="text-sm font-semibold">{v.title}</h3>
              <p className="mt-2 text-sm text-muted">{v.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <img src={IMAGES.aboutTeam} alt="Colleagues collaborating around a table" loading="lazy"
          className="h-64 w-full rounded-2xl border border-border object-cover sm:h-80" />
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h2 className="text-xl font-semibold tracking-tight">Who it is for</h2>
        <p className="mt-4 text-sm text-muted">
          Small sales teams, founders who run their own pipeline, and agencies that manage client accounts. Administrators
          set up the team and permissions; sales representatives work from their own queue of leads, deals and tasks.
        </p>
        <h2 className="mt-10 text-xl font-semibold tracking-tight">How we handle your data</h2>
        <p className="mt-4 text-sm text-muted">
          Read the <Link to="/privacy" className="text-primary hover:underline">privacy policy</Link> for what we collect,
          why, and how long we keep it. The <Link to="/terms" className="text-primary hover:underline">terms of service</Link>
          set out the rules for using the product.
        </p>
        <div className="mt-10 flex gap-3">
          <Link to="/contact"><Button variant="secondary">Get in touch</Button></Link>
          <Link to="/login"><Button>Sign in</Button></Link>
        </div>
      </section>
    </>
  );
}
