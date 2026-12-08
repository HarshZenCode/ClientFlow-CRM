import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardApi } from '../../api/services.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { Card, EmptyState, ErrorState, Input, LoadingRows, MetricCard, PageHeader, Select, StatusBadge } from '../../components/ui/index.jsx';
import { RANGES, formatDate, formatMoney, humanize, percent } from '../../utils/format.js';

const CHART_PRIMARY = '#A3BE8C';
const CHART_MUTED = '#81A1C1';

function ChartCard({ title, description, children, empty }) {
  return (
    <Card className="p-4">
      <h2 className="text-sm font-semibold text-text">{title}</h2>
      {description && <p className="mb-3 text-xs text-muted">{description}</p>}
      {empty ? <EmptyState title="No data for this period" description="Records created or closed in the selected range will appear here." /> : (
        <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const { isAdmin, user } = useAuth();
  const [range, setRange] = useState('THIS_MONTH');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const params = { range, from: range === 'CUSTOM' ? from : undefined, to: range === 'CUSTOM' ? to : undefined };
  const ready = range !== 'CUSTOM' || (from && to);

  const summary = useQuery({ queryKey: ['dash', 'summary', params], queryFn: () => dashboardApi.summary(params), enabled: ready });
  const revenue = useQuery({ queryKey: ['dash', 'revenue', params], queryFn: () => dashboardApi.revenue(params), enabled: ready });
  const pipeline = useQuery({ queryKey: ['dash', 'pipeline', params], queryFn: () => dashboardApi.pipeline(params), enabled: ready });
  const activities = useQuery({ queryKey: ['dash', 'activities'], queryFn: dashboardApi.activities });

  const k = summary.data?.kpis;
  const revenueData = (revenue.data || []).map((p) => ({ month: p.month, revenue: Number(p.revenue), wonDeals: p.wonDeals }));
  const funnelData = (revenue.data || []).map((p) => ({ month: p.month, created: p.leadsCreated, converted: p.leadsConverted }));
  const stageData = (pipeline.data?.stages || []).map((s) => ({ stage: humanize(s.stage), count: s.count, amount: Number(s.amount) }));
  const sourceData = (pipeline.data?.leadSources || []).map((s) => ({ source: humanize(s.label), count: s.count }));

  return (
    <>
      <PageHeader title="Overview" description={isAdmin ? 'Team-wide performance and pipeline health.' : `Your pipeline, ${user?.fullName?.split(' ')[0] || ''}.`}
        actions={<>
          <Select aria-label="Date range" className="w-44" value={range} onChange={(e) => setRange(e.target.value)} options={RANGES} />
          {range === 'CUSTOM' && <>
            <Input aria-label="From date" type="date" className="w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input aria-label="To date" type="date" className="w-40" value={to} onChange={(e) => setTo(e.target.value)} />
          </>}
        </>} />

      {summary.isLoading ? <LoadingRows rows={4} /> : summary.isError ? <ErrorState message={summary.error.message} onRetry={summary.refetch} /> : k && (
        <>
          <p className="mb-3 text-xs text-muted">Period: {formatDate(summary.data.start)} – {formatDate(summary.data.end)}. Revenue is booked sales from deals won in this period; collected payments are not tracked.</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Total leads" value={k.totalLeads} hint="Created in period" />
            <MetricCard label="Total customers" value={k.totalCustomers} hint="Created in period" />
            <MetricCard label="Active deals" value={k.activeDeals} hint="Open pipeline" />
            <MetricCard label="Won deals" value={k.wonDeals} hint="Closed in period" />
            <MetricCard label="Revenue (booked)" value={formatMoney(k.revenue)} hint="Won deal value" />
            <MetricCard label="Conversion rate" value={percent(k.conversionRate)} hint="Leads converted" />
            <MetricCard label="Pending tasks" value={k.pendingTasks} hint="Open tasks" />
            <MetricCard label="Overdue follow-ups" value={k.overdueFollowUps} hint="Tasks and lead follow-ups" />
          </div>
        </>
      )}

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <ChartCard title="Monthly booked revenue" description="Sum of won deal amounts by close month"
          empty={!revenueData.some((r) => r.revenue > 0)}>
          <BarChart data={revenueData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
            <Tooltip formatter={(v) => formatMoney(v)} />
            <Bar dataKey="revenue" name="Revenue" fill={CHART_PRIMARY} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>
        <ChartCard title="Lead conversion" description="Leads created versus converted each month"
          empty={!funnelData.some((r) => r.created > 0)}>
          <BarChart data={funnelData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="created" name="Created" fill={CHART_MUTED} radius={[4, 4, 0, 0]} />
            <Bar dataKey="converted" name="Converted" fill={CHART_PRIMARY} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>
        <ChartCard title="Sales pipeline" description="Open and closed deal value by stage"
          empty={!stageData.some((s) => s.count > 0)}>
          <BarChart data={stageData} layout="vertical" margin={{ left: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
            <YAxis type="category" dataKey="stage" width={120} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => formatMoney(v)} />
            <Bar dataKey="amount" name="Amount" fill={CHART_PRIMARY} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartCard>
        <ChartCard title="Lead sources" description="Where leads came from in this period"
          empty={!sourceData.some((s) => s.count > 0)}>
          <BarChart data={sourceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="source" tick={{ fontSize: 11 }} interval={0} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="count" name="Leads" fill={CHART_PRIMARY} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Recent activity</h2>
          {activities.isLoading ? <LoadingRows rows={3} /> : (activities.data?.recentActivities?.length ? (
            <ul className="divide-y divide-border">
              {activities.data.recentActivities.map((a) => (
                <li key={a.id} className="py-2.5">
                  <p className="text-sm text-text">{a.title}</p>
                  <p className="text-xs text-muted">{humanize(a.type)} · {a.performedBy?.name} · {formatDate(a.occurredAt)}</p>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No activity yet" description="Calls, meetings and stage changes will appear here." />)}
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold">Upcoming tasks</h2>
          {activities.data?.upcomingTasks?.length ? (
            <ul className="divide-y divide-border">
              {activities.data.upcomingTasks.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <Link to="/tasks" className="truncate text-sm text-text hover:underline">{t.title}</Link>
                    <p className="text-xs text-muted">Due {formatDate(t.dueDate)}</p>
                  </div>
                  {t.overdue ? <span className="text-xs font-medium text-danger">Overdue</span> : null}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nothing due this week" />}
        </Card>
        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Recently added customers</h2>
          {activities.data?.recentCustomers?.length ? (
            <ul className="divide-y divide-border">
              {activities.data.recentCustomers.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5">
                  <Link to={`/customers/${c.id}`} className="text-sm text-text hover:underline">{c.fullName}</Link>
                  <span className="text-xs text-muted">{c.company?.name || '—'} · {formatDate(c.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No customers yet" action={<Link to="/customers" className="text-sm font-medium text-primary">Add a customer</Link>} />}
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold">Sales performance</h2>
          {summary.data?.performance?.length ? (
            <ul className="space-y-3">
              {summary.data.performance.map((p) => (
                <li key={p.userId} className="flex items-center justify-between text-sm">
                  <span className="truncate text-text">{p.name}</span>
                  <span className="tabular-nums text-muted">{p.dealsWon} won · {formatMoney(p.revenue)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No performance data" />}
        </Card>
      </div>
    </>
  );
}
