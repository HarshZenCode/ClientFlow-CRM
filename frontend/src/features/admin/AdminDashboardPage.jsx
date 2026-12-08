import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Inbox, UserPlus, ShieldCheck, PhoneCall, PhoneOff, CalendarClock, Users, UserCheck, ArrowUpRight, RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/services.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import Glass from '../../components/ui/Glass.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../../components/ui/index.jsx';
import { formatDate, humanize } from '../../utils/format.js';
import { CHART, PIE_COLORS, StageBadge, STAGE_LABEL, timeAgo, tooltipStyle, monthLabel } from './adminShared.jsx';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { data: o, isLoading, isError, error, refetch, dataUpdatedAt, isFetching } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: adminApi.overview,
    refetchInterval: 10_000,
  });

  if (isLoading) return <div className="space-y-4"><LoadingRows rows={6} /></div>;
  if (isError) return <ErrorState message={error.message} onRetry={refetch} />;

  const tiles = [
    { label: 'Total inquiries', value: o.total, icon: Inbox, hint: `${o.inquiriesToday} received today` },
    { label: 'New', value: o.newCount, icon: UserPlus, hint: 'Not contacted yet' },
    { label: 'Assigned', value: o.assigned, icon: ShieldCheck, hint: 'Owner set, no call yet' },
    { label: 'Connected', value: o.connected, icon: PhoneCall, hint: 'Last call reached them' },
    { label: 'Not connected', value: o.notConnected, icon: PhoneOff, hint: 'Last call missed' },
    { label: 'Follow-ups due', value: o.followUpsOpen, icon: CalendarClock, hint: 'Scheduled and still open' },
  ];

  const stageData = o.stages.filter((s) => s.count > 0).map((s) => ({ name: STAGE_LABEL[s.label] || humanize(s.label), value: s.count, key: s.label }));
  const monthly = o.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }));
  const sources = o.sources.map((s) => ({ name: humanize(s.label), count: s.count }));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">Admin console</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {user?.fullName?.split(' ')[0]}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted" aria-live="polite">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 ${isFetching ? 'animate-ping' : ''}`} />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
            </span>
            Live · updates every 10 seconds · last update {new Date(dataUpdatedAt).toLocaleTimeString('en-IN')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/inquiries" className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-sm font-semibold text-ink hover:bg-primary-hover">
            All inquiries <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/team" className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface/60 px-3.5 text-sm font-medium backdrop-blur hover:bg-bg">
            <Users className="h-4 w-4" aria-hidden="true" /> All users
          </Link>
          <button type="button" onClick={() => refetch()} className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface/60 px-3 text-sm backdrop-blur hover:bg-bg" aria-label="Refresh now">
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {tiles.map((t) => (
          <Glass key={t.label} className="relative overflow-hidden p-5">
            <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-primary/10 blur-2xl" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">{t.label}</p>
              <t.icon className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">{t.value}</p>
            <p className="mt-1 text-xs text-muted">{t.hint}</p>
          </Glass>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Team members', value: o.usersTotal, icon: Users },
          { label: 'Active users', value: o.usersActive, icon: UserCheck },
          { label: 'Customers', value: o.customers, icon: ShieldCheck },
          { label: 'Converted leads', value: o.converted, icon: ArrowUpRight },
        ].map((s) => (
          <Glass key={s.label} className="flex items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary"><s.icon className="h-5 w-5" aria-hidden="true" /></span>
            <div>
              <p className="text-xs text-muted">{s.label}</p>
              <p className="text-xl font-semibold tabular-nums">{s.value}</p>
            </div>
          </Glass>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Glass className="xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Inquiries and connections</p>
              <p className="text-xs text-muted">Last six months</p>
            </div>
          </div>
          <div className="mt-4 h-72">
            {o.total === 0 ? <EmptyState title="No inquiries yet" description="Enquiries from the website appear here instantly." /> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly}>
                  <defs>
                    <linearGradient id="aInq" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={CHART.green} stopOpacity={0.5} /><stop offset="95%" stopColor={CHART.green} stopOpacity={0} /></linearGradient>
                    <linearGradient id="aCon" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={CHART.frost} stopOpacity={0.4} /><stop offset="95%" stopColor={CHART.frost} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: CHART.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: CHART.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="inquiries" name="Inquiries" stroke={CHART.green} fill="url(#aInq)" strokeWidth={2} />
                  <Area type="monotone" dataKey="connected" name="Connected" stroke={CHART.frost} fill="url(#aCon)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Glass>

        <Glass>
          <p className="text-sm font-semibold">Pipeline stages</p>
          <p className="text-xs text-muted">Share of inquiries by stage</p>
          <div className="mt-4 h-72">
            {stageData.length === 0 ? <EmptyState title="Nothing to chart yet" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stageData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={3} stroke="none">
                    {stageData.map((s, i) => <Cell key={s.key} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Glass>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Glass>
          <p className="text-sm font-semibold">Lead sources</p>
          <p className="text-xs text-muted">Where inquiries come from</p>
          <div className="mt-4 h-56">
            {sources.length === 0 ? <EmptyState title="No sources yet" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sources}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: CHART.text, fontSize: 11 }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis allowDecimals={false} tick={{ fill: CHART.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Leads" fill={CHART.green} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Glass>

        <Glass>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Follow-ups</p>
            <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          {o.followUps.length === 0 ? <div className="mt-4"><EmptyState title="No follow-ups scheduled" description="Schedule one when logging a call." /></div> : (
            <ul className="mt-4 divide-y divide-border">
              {o.followUps.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link to="/admin/inquiries" className="block truncate text-sm font-medium hover:text-primary">{f.name}</Link>
                    <p className="text-xs text-muted">Due {formatDate(f.followUpDate)}</p>
                  </div>
                  <StageBadge stage={f.stage} />
                </li>
              ))}
            </ul>
          )}
        </Glass>

        <Glass>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Latest signups</p>
            <Link to="/team" className="text-xs font-medium text-primary hover:underline">View all</Link>
          </div>
          {o.latestUsers.length === 0 ? <div className="mt-4"><EmptyState title="No users yet" /></div> : (
            <ul className="mt-4 divide-y divide-border">
              {o.latestUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    {u.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{u.fullName}</p>
                    <p className="truncate text-xs text-muted">{u.email}</p>
                  </div>
                  <span className={`text-[11px] font-medium ${u.active ? 'text-primary' : 'text-muted'}`}>{u.active ? humanize(u.role) : 'Inactive'}</span>
                </li>
              ))}
            </ul>
          )}
        </Glass>
      </div>

      <Glass className="p-0">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-sm font-semibold">Recent inquiries</p>
            <p className="text-xs text-muted">The eight most recent leads and enquiries</p>
          </div>
          <Link to="/admin/inquiries" className="text-xs font-medium text-primary hover:underline">Open console</Link>
        </div>
        {o.recent.length === 0 ? <div className="p-6"><EmptyState title="No inquiries yet" /></div> : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <caption className="sr-only">Recent inquiries</caption>
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="px-5 py-3 font-medium">Name</th>
                  <th scope="col" className="px-5 py-3 font-medium">Topic</th>
                  <th scope="col" className="px-5 py-3 font-medium">Stage</th>
                  <th scope="col" className="px-5 py-3 font-medium">Owner</th>
                  <th scope="col" className="px-5 py-3 font-medium">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {o.recent.map((r) => (
                  <tr key={r.id} className="hover:bg-bg/50">
                    <td className="px-5 py-3"><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.email || r.phone || '—'}</p></td>
                    <td className="px-5 py-3 text-muted">{humanize(r.topic || r.source)}</td>
                    <td className="px-5 py-3"><StageBadge stage={r.stage} /></td>
                    <td className="px-5 py-3 text-muted">{r.assignedTo?.name || 'Unassigned'}</td>
                    <td className="px-5 py-3 text-muted">{timeAgo(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Glass>
    </div>
  );
}
