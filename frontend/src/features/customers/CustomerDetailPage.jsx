import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { customersApi, activityApi, tasksApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import { Button, Card, EmptyState, ErrorState, LoadingRows, PageHeader, StatusBadge, Tabs, Select } from '../../components/ui/index.jsx';
import { formatDate, formatMoney, humanize } from '../../utils/format.js';
import { ActivityModal, NoteComposer, NotesList, TaskList, TaskModal, Timeline } from '../activities/RecordComponents.jsx';
import CustomerForm from './CustomerForm.jsx';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'deals', label: 'Deals' },
  { value: 'activities', label: 'Activities' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'notes', label: 'Notes' },
];

export default function CustomerDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['customer', id], queryFn: () => customersApi.get(id) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['customer', id] });

  const setStatus = useMutation({
    mutationFn: (status) => customersApi.update(id, { ...toBody(data.customer), status }),
    onSuccess: () => { toast.success('Status updated'); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });
  const completeTask = useMutation({
    mutationFn: (taskId) => tasksApi.complete(taskId),
    onSuccess: () => { toast.success('Task completed'); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });
  const deleteNote = useMutation({
    mutationFn: (noteId) => activityApi.deleteNote(noteId),
    onSuccess: () => { toast.success('Note deleted'); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  if (isLoading) return <LoadingRows rows={8} />;
  if (isError) return <ErrorState message={error.message} onRetry={refetch} />;

  const c = data.customer;
  const openDeals = data.deals.filter((d) => d.stage !== 'WON' && d.stage !== 'LOST');
  const wonValue = data.deals.filter((d) => d.stage === 'WON').reduce((sum, d) => sum + Number(d.amount), 0);

  return (
    <>
      <PageHeader
        breadcrumbs={<Link to="/customers" className="inline-flex items-center gap-1 hover:text-text"><ArrowLeft className="h-3.5 w-3.5" />Customers</Link>}
        title={c.firstName + ' ' + c.lastName}
        description={[c.jobTitle, c.company?.name].filter(Boolean).join(' at ') || 'Customer'}
        actions={<>
          <Select aria-label="Customer status" className="w-40" value={c.status} onChange={(e) => setStatus.mutate(e.target.value)}
            options={['ACTIVE', 'INACTIVE', 'PROSPECT'].map((s) => ({ value: s, label: humanize(s) }))} />
          <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>Edit</Button>
        </>} />

      <Card className="p-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <div className="mt-5">
          {tab === 'overview' && (
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Email</dt><dd className="text-text">{c.email || '—'}</dd></div>
              <div><dt className="text-muted">Phone</dt><dd className="text-text">{c.phone || '—'}</dd></div>
              <div><dt className="text-muted">Company</dt><dd className="text-text">{c.company ? <Link className="text-primary" to={`/companies/${c.company.id}`}>{c.company.name}</Link> : '—'}</dd></div>
              <div><dt className="text-muted">Owner</dt><dd className="text-text">{c.assignedTo?.name || 'Unassigned'}</dd></div>
              <div><dt className="text-muted">Location</dt><dd className="text-text">{[c.city, c.state, c.country].filter(Boolean).join(', ') || '—'}</dd></div>
              <div><dt className="text-muted">Status</dt><dd><StatusBadge value={c.status} /></dd></div>
              <div><dt className="text-muted">Open deal value</dt><dd className="tabular-nums text-text">{formatMoney(openDeals.reduce((s, d) => s + Number(d.amount), 0))}</dd></div>
              <div><dt className="text-muted">Won value</dt><dd className="tabular-nums text-text">{formatMoney(wonValue)}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted">Notes</dt><dd className="whitespace-pre-wrap text-text">{c.notes || '—'}</dd></div>
            </dl>
          )}
          {tab === 'deals' && (data.deals.length ? (
            <ul className="divide-y divide-border">
              {data.deals.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div><p className="text-sm font-medium text-text">{d.title}</p><p className="text-xs text-muted">Expected close {formatDate(d.expectedCloseDate)}</p></div>
                  <div className="flex items-center gap-3"><StatusBadge value={d.stage} /><span className="tabular-nums text-sm">{formatMoney(d.amount)}</span></div>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No deals yet" description="Deals linked to this customer appear here." />)}
          {tab === 'activities' && (
            <div className="space-y-4">
              <div className="flex justify-end"><Button size="sm" variant="secondary" icon={Plus} onClick={() => setActivityOpen(true)}>Record activity</Button></div>
              <Timeline items={data.activities} />
            </div>
          )}
          {tab === 'tasks' && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" variant="secondary" icon={Plus} onClick={() => setTaskOpen(true)}>New task</Button></div>
              <TaskList tasks={data.tasks} onComplete={(taskId) => completeTask.mutate(taskId)} />
            </div>
          )}
          {tab === 'notes' && (
            <div className="space-y-4">
              <NoteComposer links={{ customerId: id }} onDone={refresh} />
              <NotesList notes={data.notes} onDelete={(noteId) => deleteNote.mutate(noteId)} />
            </div>
          )}
        </div>
      </Card>

      <CustomerForm open={editOpen} customer={c} onClose={() => setEditOpen(false)}
        onSave={async (payload) => { await customersApi.update(id, payload); toast.success('Customer updated'); refresh(); }} />
      <ActivityModal open={activityOpen} onClose={() => setActivityOpen(false)} links={{ customerId: id }} onDone={refresh} />
      <TaskModal open={taskOpen} onClose={() => setTaskOpen(false)} links={{ customerId: id }} onDone={refresh} />
    </>
  );
}

function toBody(c) {
  return {
    firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, jobTitle: c.jobTitle,
    companyId: c.company?.id, status: c.status, assignedToId: c.assignedTo?.id, address: c.address,
    city: c.city, state: c.state, country: c.country, notes: c.notes,
  };
}
