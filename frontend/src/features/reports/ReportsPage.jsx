import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { reportsApi } from '../../api/services.js';
import { downloadCsv } from '../../api/client.js';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { Button, Card, EmptyState, ErrorState, Input, LoadingRows, MetricCard, PageHeader, Select, Tabs, StatusBadge } from '../../components/ui/index.jsx';
import { DEAL_STAGES, LEAD_SOURCES, RANGES, formatMoney, humanize, percent } from '../../utils/format.js';

const METRIC_NOTES = {
  sales: 'Revenue is booked value of deals won (closed in the period). Win rate = won ÷ (won + lost) closed in the period. Average deal size = won revenue ÷ won count. Collected payments are not tracked.',
  leads: 'Leads created in the period. Conversion rate = converted ÷ created. Breakdowns use the current status of each lead.',
  performance: 'Leads created in the period assigned to each person, deals won and their revenue, open deals (snapshot), and tasks completed in the period.',
};

export default function ReportsPage() {
  const [tab, setTab] = useState('sales');
  const [range, setRange] = useState('THIS_QUARTER');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [source, setSource] = useState('');
  const [stage, setStage] = useState('');
  const { isAdmin } = useAuth();
  const params = { range, from: range === 'CUSTOM' ? from : undefined, to: range === 'CUSTOM' ? to : undefined, source: source || undefined, stage: stage || undefined };
  const ready = range !== 'CUSTOM' || (from && to);

  const sales = useQuery({ queryKey: ['report', 'sales', params], queryFn: () => reportsApi.sales(params), enabled: tab === 'sales' && ready });
  const leads = useQuery({ queryKey: ['report', 'leads', params], queryFn: () => reportsApi.leads(params), enabled: tab === 'leads' && ready });
  const perf = useQuery({ queryKey: ['report', 'performance', params], queryFn: () => reportsApi.performance(params), enabled: tab === 'performance' && ready });

  const exportCsv = (path, name) => downloadCsv(path, { range, from: params.from, to: params.to, source: source || undefined, stage: stage || undefined }, name)
    .catch((e) => toast.error(e.message));

  return (
    <>
      <PageHeader title="Reports" description="Sales, lead conversion and team performance, calculated from live data."
        actions={<>
          <Select aria-label="Report period" className="w-44" value={range} onChange={(e) => setRange(e.target.value)} options={RANGES} />
          {range === 'CUSTOM' && <>
            <Input aria-label="From" type="date" className="w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input aria-label="To" type="date" className="w-40" value={to} onChange={(e) => setTo(e.target.value)} />
          </>}
        </>} />

      <Card className="mb-4 p-3">
        <div className="flex flex-wrap items-end gap-3">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'sales', label: 'Sales' }, { value: 'leads', label: 'Leads' }, { value: 'performance', label: 'Performance' }]} />
          <div className="ml-auto flex flex-wrap gap-3">
            {tab === 'sales' && <>
              <Select aria-label="Filter by deal stage" className="w-44" placeholder="All stages" value={stage} onChange={(e) => setStage(e.target.value)} options={DEAL_STAGES.map((s) => ({ value: s, label: humanize(s) }))} />
              <Select aria-label="Filter by lead source" className="w-44" placeholder="All sources" value={source} onChange={(e) => setSource(e.target.value)} options={LEAD_SOURCES} />
            </>}
            {tab === 'leads' && <Select aria-label="Filter by lead source" className="w-44" placeholder="All sources" value={source} onChange={(e) => setSource(e.target.value)} options={LEAD_SOURCES} />}
            <Button variant="secondary" icon={Download} onClick={() => exportCsv(tab === 'sales' ? '/reports/sales/export' : tab === 'leads' ? '/reports/leads/export' : '/reports/performance/export', `${tab}-report.csv`)}>Export CSV</Button>
          </div>
        </div>
      </Card>

      <p className="mb-4 text-xs text-muted">{METRIC_NOTES[tab]}</p>

      {tab === 'sales' && (
        sales.isLoading ? <LoadingRows rows={4} /> : sales.isError ? <ErrorState message={sales.error.message} onRetry={sales.refetch} /> : sales.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard label="Booked revenue" value={formatMoney(sales.data.wonRevenue)} />
              <MetricCard label="Won / lost" value={`${sales.data.wonCount} / ${sales.data.lostCount}`} />
              <MetricCard label="Win rate" value={percent(sales.data.winRate)} />
              <MetricCard label="Average deal size" value={sales.data.averageDealSize ? formatMoney(sales.data.averageDealSize) : '—'} />
            </div>
            <Card className="p-4">
              <h2 className="mb-3 text-sm font-semibold">Monthly booked revenue</h2>
              {sales.data.trend.some((t) => Number(t.revenue) > 0) ? (
                <div className="h-64"><ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sales.data.trend.map((t) => ({ month: t.month, revenue: Number(t.revenue) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v) => formatMoney(v)} />
                    <Bar dataKey="revenue" name="Revenue" fill="#A3BE8C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer></div>
              ) : <EmptyState title="No booked revenue in this period" />}
            </Card>
            <Card className="overflow-hidden">
              <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Stage distribution</h2>
              <table className="min-w-full divide-y divide-border">
                <caption className="sr-only">Deals by stage</caption>
                <thead className="bg-bg/60"><tr><th scope="col" className="th">Stage</th><th scope="col" className="th text-right">Deals</th><th scope="col" className="th text-right">Amount</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {sales.data.stageDistribution.map((s) => (
                    <tr key={s.stage}><td className="td"><StatusBadge value={s.stage} /></td><td className="td text-right tabular-nums">{s.count}</td><td className="td text-right tabular-nums">{formatMoney(s.amount)}</td></tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )
      )}

      {tab === 'leads' && (
        leads.isLoading ? <LoadingRows rows={4} /> : leads.isError ? <ErrorState message={leads.error.message} onRetry={leads.refetch} /> : leads.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <MetricCard label="Leads created" value={leads.data.total} />
              <MetricCard label="Converted" value={leads.data.converted} />
              <MetricCard label="Conversion rate" value={percent(leads.data.conversionRate)} />
            </div>
            <Card className="overflow-hidden">
              <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">By source</h2>
              <table className="min-w-full divide-y divide-border">
                <caption className="sr-only">Leads by source</caption>
                <thead className="bg-bg/60"><tr><th scope="col" className="th">Source</th><th scope="col" className="th text-right">Leads</th><th scope="col" className="th text-right">Converted</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {leads.data.bySource.map((b) => (
                    <tr key={b.label}><td className="td">{humanize(b.label)}</td><td className="td text-right tabular-nums">{b.count}</td><td className="td text-right tabular-nums">{b.converted}</td></tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )
      )}

      {tab === 'performance' && (
        perf.isLoading ? <LoadingRows rows={4} /> : perf.isError ? <ErrorState message={perf.error.message} onRetry={perf.refetch} /> : perf.data && (
          perf.data.length === 0 ? <EmptyState title="No team members to show" /> : (
            <Card className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border">
                <caption className="sr-only">Sales performance</caption>
                <thead className="bg-bg/60"><tr>
                  <th scope="col" className="th">Name</th>
                  <th scope="col" className="th text-right">Leads assigned</th>
                  <th scope="col" className="th text-right">Deals won</th>
                  <th scope="col" className="th text-right">Revenue</th>
                  <th scope="col" className="th text-right">Open deals</th>
                  <th scope="col" className="th text-right">Tasks completed</th>
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {perf.data.map((p) => (
                    <tr key={p.userId}>
                      <td className="td"><span className="font-medium">{p.name}</span> <span className="text-xs text-muted">{humanize(p.role)}</span></td>
                      <td className="td text-right tabular-nums">{p.leadsAssigned}</td>
                      <td className="td text-right tabular-nums">{p.dealsWon}</td>
                      <td className="td text-right tabular-nums">{formatMoney(p.revenue)}</td>
                      <td className="td text-right tabular-nums">{p.openDeals}</td>
                      <td className="td text-right tabular-nums">{p.tasksCompleted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!isAdmin && <p className="p-3 text-xs text-muted">You are viewing your own performance.</p>}
            </Card>
          )
        )
      )}
    </>
  );
}
