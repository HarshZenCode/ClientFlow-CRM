import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { companiesApi } from '../../api/services.js';
import { Card, EmptyState, ErrorState, LoadingRows, PageHeader, StatusBadge } from '../../components/ui/index.jsx';
import { formatDate, formatMoney, humanize } from '../../utils/format.js';
import { Timeline } from '../activities/RecordComponents.jsx';

export default function CompanyDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['company', id], queryFn: () => companiesApi.get(id) });
  if (isLoading) return <LoadingRows rows={6} />;
  if (isError) return <ErrorState message={error.message} onRetry={refetch} />;
  const c = data.company;
  return (
    <>
      <PageHeader
        breadcrumbs={<Link to="/companies" className="inline-flex items-center gap-1 hover:text-text"><ArrowLeft className="h-3.5 w-3.5" />Companies</Link>}
        title={c.name}
        description={[c.industry, c.website].filter(Boolean).join(' · ') || 'Company'} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-4 text-sm">
          <h2 className="font-semibold">Profile</h2>
          <p><span className="text-muted">Email:</span> {c.email || '—'}</p>
          <p><span className="text-muted">Phone:</span> {c.phone || '—'}</p>
          <p><span className="text-muted">Size:</span> {c.companySize || '—'}</p>
          <p><span className="text-muted">Location:</span> {[c.address, c.city, c.state, c.country].filter(Boolean).join(', ') || '—'}</p>
          <p><span className="text-muted">Won value:</span> <span className="tabular-nums">{formatMoney(data.wonValue)}</span></p>
          <p className="whitespace-pre-wrap text-muted">{c.description}</p>
        </Card>
        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Customers</h2>
          {data.customers.length ? (
            <ul className="mb-6 divide-y divide-border">
              {data.customers.map((cu) => (
                <li key={cu.id} className="flex justify-between py-2 text-sm">
                  <Link to={`/customers/${cu.id}`} className="hover:text-primary">{cu.fullName}</Link>
                  <StatusBadge value={cu.status} />
                </li>
              ))}
            </ul>
          ) : <p className="mb-6 text-sm text-muted">No customers linked yet.</p>}
          <h2 className="mb-3 text-sm font-semibold">Deals</h2>
          {data.deals.length ? (
            <ul className="mb-6 divide-y divide-border">
              {data.deals.map((d) => (
                <li key={d.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <span>{d.title} <span className="text-muted">· {formatDate(d.expectedCloseDate)}</span></span>
                  <span className="flex items-center gap-2"><StatusBadge value={d.stage} /><span className="tabular-nums">{formatMoney(d.amount)}</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="mb-6 text-sm text-muted">No deals yet.</p>}
          <h2 className="mb-3 text-sm font-semibold">Recent activity</h2>
          {data.activities.length ? <Timeline items={data.activities} /> : <EmptyState title="No activity recorded" />}
        </Card>
      </div>
    </>
  );
}
