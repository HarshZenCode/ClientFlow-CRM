import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard, Users, Building2, Briefcase, Target, CheckSquare, Activity, BarChart3,
  UsersRound, Settings, LogOut, ShieldCheck, Inbox, PanelLeftClose, PanelLeftOpen, Menu, X, Search, Plus, Moon, Sun, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { getSidebarCollapsed, setSidebarCollapsed, getThemePreference, setThemePreference } from '../../hooks/useTheme.js';
import { searchApi, tasksApi } from '../../api/services.js';
import useDebounce from '../../hooks/useDebounce.js';
import { cx, initials } from '../../utils/format.js';
import { Avatar, Button } from '../ui/index.jsx';
import { toast } from 'sonner';

const NAV = [
  { group: 'Workspace', items: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/leads', label: 'Leads', icon: Target },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/companies', label: 'Companies', icon: Building2 },
    { to: '/deals', label: 'Deals', icon: Briefcase },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    { to: '/activities', label: 'Activities', icon: Activity },
  ] },
  { group: 'Management', items: [
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin', label: 'Admin console', icon: ShieldCheck, adminOnly: true },
    { to: '/admin/inquiries', label: 'Inquiries', icon: Inbox, adminOnly: true },
    { to: '/team', label: 'Team Members', icon: UsersRound, adminOnly: true },
  ] },
  { group: 'Preferences', items: [{ to: '/settings', label: 'Settings', icon: Settings }] },
];

const CRUMBS = { leads: 'Leads', customers: 'Customers', companies: 'Companies', deals: 'Deals', tasks: 'Tasks', activities: 'Activities', reports: 'Reports', team: 'Team Members', settings: 'Settings' };

function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);
  if (!parts.length) return <span>Overview</span>;
  return (
    <ol className="flex flex-wrap items-center gap-1">
      <li>{CRUMBS[parts[0]] || parts[0]}</li>
      {parts[1] && <li aria-current="page" className="text-text">/ Details</li>}
    </ol>
  );
}

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const navigate = useNavigate();
  const debounced = useDebounce(term, 250);
  const { data: hits = [] } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => searchApi.search(debounced),
    enabled: debounced.trim().length >= 2,
  });

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        document.getElementById('global-search')?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden="true" />
      <input id="global-search" type="search" value={term} placeholder="Search leads, customers, deals… (Ctrl+K)"
        aria-label="Global search" onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => { setTerm(e.target.value); setOpen(true); }}
        className="input-base h-9 pl-9" />
      {open && term.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-11 z-40 max-h-80 overflow-y-auto rounded-md border border-border bg-surface shadow-lg">
          {hits.length === 0 ? (
            <p className="p-3 text-sm text-muted">No matching records you can access.</p>
          ) : hits.map((h) => (
            <button key={`${h.type}-${h.id}`} type="button" className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-bg"
              onMouseDown={() => { navigate(h.path); setTerm(''); setOpen(false); }}>
              <span className="text-sm text-text">{h.title}</span>
              <span className="text-xs text-muted">{h.type.toLowerCase()}{h.subtitle ? ` · ${h.subtitle}` : ''}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SidebarNav({ collapsed, onNavigate }) {
  const { isAdmin } = useAuth();
  return (
    <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-2 py-3">
      {NAV.map((section) => (
        <div key={section.group}>
          {!collapsed && <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{section.group}</p>}
          <ul className="space-y-0.5">
            {section.items.filter((i) => !i.adminOnly || isAdmin).map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={onNavigate} title={collapsed ? item.label : undefined}
                  className={({ isActive }) => cx('group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                    isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-bg hover:text-text', collapsed && 'justify-center px-2')}>
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                  {collapsed && <span className="sr-only">{item.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(getSidebarCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [theme, setTheme] = useState(getThemePreference);
  const { data: tasksDue = [] } = useQuery({
    queryKey: ['tasks', 'upcoming-indicator'],
    queryFn: () => tasksApi.list({ overdue: true, size: 50, status: 'PENDING' }),
    select: (res) => res.data,
    refetchInterval: 5 * 60_000,
  });

  const toggleCollapsed = () => {
    setCollapsed((c) => { setSidebarCollapsed(!c); return !c; });
  };
  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
    setThemePreference(next);
  };
  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const sidebarContent = (isDrawer) => (
    <>
      <div className="flex h-14 items-center justify-between border-b border-border px-4">
        <span className="text-base font-semibold tracking-tight text-text">{collapsed && !isDrawer ? 'CF' : 'ClientFlow CRM'}</span>
        {isDrawer && (
          <button type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} className="rounded p-1 text-muted hover:bg-bg">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <SidebarNav collapsed={!isDrawer && collapsed} onNavigate={() => setDrawerOpen(false)} />
      <div className="border-t border-border p-3">
        <div className={cx('flex items-center gap-3', collapsed && !isDrawer && 'justify-center')}>
          <Avatar name={user?.fullName} size="md" />
          {(!collapsed || isDrawer) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-text">{user?.fullName}</p>
              <p className="truncate text-xs text-muted">{user?.role === 'ADMIN' ? 'Administrator' : 'Sales Representative'}</p>
            </div>
          )}
        </div>
        <button type="button" onClick={handleLogout}
          className={cx('mt-3 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-bg hover:text-text', collapsed && !isDrawer && 'justify-center px-2')}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {(!collapsed || isDrawer) ? 'Log out' : <span className="sr-only">Log out</span>}
        </button>
      </div>
    </>
  );

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
  }, [drawerOpen]);

  return (
    <div className="flex min-h-screen bg-bg">
      <aside className={cx('sticky top-0 hidden h-screen flex-col border-r border-border bg-sidebar transition-[width] duration-200 md:flex', collapsed ? 'w-16' : 'w-60')} aria-label="Sidebar">
        {sidebarContent(false)}
        <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-16 hidden rounded-full border border-border bg-surface p-1 text-muted shadow-sm hover:text-text md:block">
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-sidebar shadow-xl" aria-label="Navigation drawer">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur">
          <button type="button" className="rounded p-1.5 text-muted hover:bg-bg md:hidden" aria-label="Open navigation" onClick={() => setDrawerOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden min-w-0 flex-1 text-sm text-muted sm:block"><Breadcrumbs /></div>
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none sm:justify-start">
            <div className="hidden flex-1 sm:flex sm:w-80 lg:w-96"><GlobalSearch /></div>
          </div>
          <Button size="sm" icon={Plus} onClick={() => navigate('/leads?new=1')} className="hidden sm:inline-flex">New lead</Button>
          <button type="button" onClick={() => navigate('/tasks?overdue=1')} aria-label={`${tasksDue.length} overdue tasks`}
            className="relative rounded p-1.5 text-muted hover:bg-bg hover:text-text">
            <AlertTriangle className="h-5 w-5" />
            {tasksDue.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{tasksDue.length}</span>}
          </button>
          <button type="button" onClick={cycleTheme} aria-label={`Theme: ${theme}. Change theme`} className="rounded p-1.5 text-muted hover:bg-bg hover:text-text">
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
          <button type="button" onClick={() => navigate('/settings')} aria-label="Profile and settings" className="rounded-full">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{initials(user?.fullName)}</span>
          </button>
        </header>
        <div className="sm:hidden border-b border-border bg-surface px-4 py-2"><GlobalSearch /></div>
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
