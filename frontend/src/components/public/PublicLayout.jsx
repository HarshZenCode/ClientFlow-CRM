import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { SITE } from '../../config/site.js';
import { Button } from '../ui/index.jsx';
import { InquiryModal } from './InquiryForm.jsx';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/features', label: 'Features' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2" aria-label={`${SITE.name} home`}>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-xs font-bold text-ink">CF</span>
            <span className="text-base font-semibold tracking-tight">{SITE.name}</span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}
                className={({ isActive }) => `rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'text-primary' : 'text-muted hover:text-text'}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link to="/dashboard"><Button size="sm">Open dashboard</Button></Link>
            ) : (
              <Link to="/login"><Button size="sm">Sign in</Button></Link>
            )}
            <button type="button" className="rounded p-2 text-muted hover:bg-bg md:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border bg-surface px-4 py-3 md:hidden">
            <ul className="space-y-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end}
                    className={({ isActive }) => `block rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-primary/10 text-primary' : 'text-text hover:bg-bg'}`}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="text-sm font-semibold">{SITE.name}</p>
            <p className="mt-2 max-w-sm text-sm text-muted">{SITE.tagline}. Leads, customers, deals and tasks in one workspace.</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Company</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="text-text hover:text-primary">About</Link></li>
              <li><Link to="/features" className="text-text hover:text-primary">Features</Link></li>
              <li><Link to="/contact" className="text-text hover:text-primary">Contact</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Legal and access</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/privacy" className="text-text hover:text-primary">Privacy policy</Link></li>
              <li><Link to="/terms" className="text-text hover:text-primary">Terms of service</Link></li>
              <li><Link to="/login" className="text-text hover:text-primary">Sign in</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted sm:px-6">© {new Date().getFullYear()} {SITE.name}. All rights reserved.</div>
        </div>
      </footer>
      <button type="button" onClick={() => setEnquiryOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-ink shadow-glow transition-transform hover:-translate-y-0.5">
        Send an enquiry
      </button>
      <InquiryModal open={enquiryOpen} onClose={() => setEnquiryOpen(false)} />
    </div>
  );
}
