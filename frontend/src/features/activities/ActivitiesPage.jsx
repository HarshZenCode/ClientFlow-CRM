import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { activityApi } from '../../api/services.js';
import { Button, Card, EmptyState, ErrorState, LoadingRows, PageHeader, StatusBadge } from '../../components/ui/index.jsx';
import { formatDateTime } from '../../utils/format.js';
import { ActivityModal } from './RecordComponents.jsx';

const LINK_FOR = (a) => (a.leadId ? `/leads/${a.leadId}` : a.customerId ? `/customers/${a.customerId}` : a.companyId ? `/companies/${a.companyId}` : null);

export default function ActivitiesPage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['activities', 'recent'], queryFn: activityApi.recent });

  return (
    <>
      <PageHeader title="Activities" description="Your recent calls, meetings, emails and system events across records you can access."
        actions={<Button icon={Plus} onClick={() => setOpen(true)}>Record activity</Button>} />
      <Card className="p-4">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : !data?.length ? (
          <EmptyState title="No activity yet" description="Record a call or meeting, or work with leads and deals to see the feed fill up." />
        ) : (
          <ol className="divide-y divide-border">
            {data.map((a) => (
              <li key={a.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text">{a.title}</p>
                  <p className="text-xs text-muted">{a.performedBy?.name} · {formatDateTime(a.occurredAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge value={a.type} tone="neutral" />
                  {LINK_FOR(a) && <Link to={LINK_FOR(a)} className="text-xs font-medium text-primary hover:underline">Open record</Link>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
      <ActivityModal open={open} onClose={() => setOpen(false)} links={{}}
        onDone={() => queryClient.invalidateQueries({ queryKey: ['activities'] })} />
      <p className="mt-3 text-xs text-muted">Tip: open a lead, customer or deal to record activity against that record.</p>
    </>
  );
}
