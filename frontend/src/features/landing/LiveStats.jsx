import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Inbox, PhoneCall, PhoneOff, CalendarPlus } from 'lucide-react';
import { publicApi } from '../../api/services.js';
import Glass from '../../components/ui/Glass.jsx';
import { EmptyState, LoadingRows } from '../../components/ui/index.jsx';
import { ENQUIRY_TOPICS } from '../../components/public/InquiryForm.jsx';
import { humanize } from '../../utils/format.js';

const C = { green: '#A3BE8C', frost: '#88C0D0', grid: '#434C5E', text: '#D8DEE9' };
const tip = { background: '#3B4252', border: '1px solid #434C5E', borderRadius: 12, color: '#ECEFF4', fontSize: 12 };
const monthLabel = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });
const topicLabel = (t) => ENQUIRY_TOPICS.find((x) => x.value === t)?.label || humanize(t);

/** Live website statistics on the home page. Refreshes every 30 seconds. */
export default function LiveStats() {
  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: ['public', 'stats'],
    queryFn: publicApi.stats,
    refetchInterval: 30_000,
  });

  const kpis = data ? [
    { label: 'Enquiries received', value: data.totalInquiries, icon: Inbox },
    { label: 'Connected', value: data.connected, icon: PhoneCall },
    { label: 'Not yet connected', value: data.notConnected, icon: PhoneOff },
    { label: 'New this month', value: data.newThisMonth, icon: CalendarPlus },
  ] : [];

  return (
    <section aria-labelledby="live-heading" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">Live statistics</p>
          <h2 id="live-heading" className="mt-2 text-3xl font-semibold tracking-tight">What our enquiries look like right now</h2>
        </div>
        {dataUpdatedAt > 0 && (
          <p className="flex items-center gap-2 text-xs text-muted" aria-live="polite">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
            </span>
            Live · updated {new Date(dataUpdatedAt).toLocaleTimeString('en-IN')}
          </p>
        )}
      </div>

      {isLoading ? <div className="mt-10"><LoadingRows rows={3} /></div> : isError ? (
        <p className="mt-10 text-sm text-muted">Statistics are unavailable right now. Please try again shortly.</p>
      ) : (
        <>
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpis.map((k) => (
              <Glass key={k.label} className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">{k.label}</p>
                  <k.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-semibold tabular-nums">{k.value}</p>
              </Glass>
            ))}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <Glass className="lg:col-span-2">
              <p className="text-sm font-semibold">Enquiries by month</p>
              <p className="text-xs text-muted">Received and connected, last six months</p>
              <div className="mt-4 h-64">
                {data.totalInquiries === 0 ? <EmptyState title="No enquiries yet" description="Be the first to send one." /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }))}>
                      <defs>
                        <linearGradient id="gInquiries" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={C.green} stopOpacity={0.45} />
                          <stop offset="95%" stopColor={C.green} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gConnected" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={C.frost} stopOpacity={0.4} />
                          <stop offset="95%" stopColor={C.frost} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tip} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area type="monotone" dataKey="inquiries" name="Enquiries" stroke={C.green} fill="url(#gInquiries)" strokeWidth={2} />
                      <Area type="monotone" dataKey="connected" name="Connected" stroke={C.frost} fill="url(#gConnected)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Glass>

            <Glass>
              <p className="text-sm font-semibold">What people ask about</p>
              <p className="text-xs text-muted">Enquiries by topic</p>
              <div className="mt-4 h-64">
                {data.topics.length === 0 ? <EmptyState title="No topics yet" /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topics.map((t) => ({ topic: topicLabel(t.label), count: t.count }))} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={C.grid} horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="topic" width={130} tick={{ fill: C.text, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tip} />
                      <Bar dataKey="count" name="Enquiries" fill={C.green} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Glass>
          </div>
        </>
      )}
    </section>
  );
}
