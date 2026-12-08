import { SITE } from '../../config/site.js';

/** Shared layout for legal documents. Content is a template: have it reviewed by counsel before publishing. */
export default function LegalPage({ title, intro, sections }) {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-16 pt-16 sm:px-6 sm:pt-20">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-xs text-muted">Last updated {SITE.legalUpdated}</p>
      <p className="mt-6 text-base text-muted">{intro}</p>
      <div className="mt-10 space-y-8">
        {sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-lg font-semibold">{s.heading}</h2>
            <div className="mt-3 space-y-3 text-sm leading-6 text-muted">
              {s.body.map((p) => <p key={p}>{p}</p>)}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
