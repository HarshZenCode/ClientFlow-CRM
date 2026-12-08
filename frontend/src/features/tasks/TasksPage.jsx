import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Check, Trash2 } from 'lucide-react';
import { tasksApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, LoadingRows, PageHeader, Pagination, Select, StatusBadge, Tabs } from '../../components/ui/index.jsx';
import { PRIORITIES, TASK_STATUSES, formatDate, humanize } from '../../utils/format.js';
import { TaskModal } from '../activities/RecordComponents.jsx';
import TaskCalendar from './TaskCalendar.jsx';

export default function TasksPage() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const overdueOnly = params.get('overdue') === '1';
  const view = params.get('view') === 'calendar' ? 'calendar' : 'list';
  const setView = (v) => { const next = new URLSearchParams(params); next.set('view', v); setParams(next, { replace: true }); };
  const status = params.get('status') || '';
  const priority = params.get('priority') || '';
  const page = Number(params.get('page') || 0);

  const query = { status: status || undefined, priority: priority || undefined, overdue: overdueOnly || undefined, page, size: 10, sort: 'dueDate,asc' };
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['tasks', query], queryFn: () => tasksApi.list(query) });

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setParams(next, { replace: true });
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['tasks'] });

  const complete = useMutation({
    mutationFn: (id) => tasksApi.complete(id),
    onSuccess: () => { toast.success('Task completed'); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });
  const remove = useMutation({
    mutationFn: (id) => tasksApi.archive(id),
    onSuccess: () => { toast.success('Task removed'); setDeleteTarget(null); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  const rows = data?.data || [];
  const pg = data?.pagination;

  return (
    <>
      <PageHeader title="Tasks" description="Follow-ups and to-dos. Overdue tasks are flagged automatically from their due date."
        actions={<>
          <Tabs value={view} onChange={setView} tabs={[{ value: 'list', label: 'List' }, { value: 'calendar', label: 'Calendar' }]} />
          <Button icon={Plus} onClick={() => setCreateOpen(true)}>New task</Button>
        </>} />
      <Card className="mb-4 p-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select aria-label="Filter by status" placeholder="All statuses" value={status} onChange={(e) => update('status', e.target.value)} options={TASK_STATUSES} />
          <Select aria-label="Filter by priority" placeholder="All priorities" value={priority} onChange={(e) => update('priority', e.target.value)} options={PRIORITIES} />
          <label className="flex items-center gap-2 self-center text-sm text-text">
            <input type="checkbox" className="h-4 w-4 rounded border-border text-primary focus:ring-primary" checked={overdueOnly}
              onChange={(e) => update('overdue', e.target.checked ? '1' : '')} />
            Show overdue only
          </label>
        </div>
      </Card>
      {view === 'calendar' ? <TaskCalendar /> : (
      <Card className="overflow-hidden">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : rows.length === 0 ? (
          <EmptyState title={overdueOnly ? 'No overdue tasks' : 'No tasks match these filters'} description="Create a task to schedule your next follow-up." action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>New task</Button>} />
        ) : (
          <>
            <ul className="divide-y divide-border">
              {rows.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${t.status === 'COMPLETED' ? 'text-muted line-through' : 'text-text'}`}>{t.title}</p>
                    <p className="text-xs text-muted">
                      Due {formatDate(t.dueDate)}{t.assignedTo ? ` · ${t.assignedTo.name}` : ''}
                      {(t.lead || t.customer || t.deal) && ` · ${(t.lead || t.customer || t.deal).name}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.overdue && <span className="text-xs font-medium text-danger">Overdue</span>}
                    <StatusBadge value={t.status} />
                    <StatusBadge value={t.priority} />
                    {t.status !== 'COMPLETED' && t.status !== 'CANCELLED' && (
                      <Button size="sm" variant="secondary" icon={Check} onClick={() => complete.mutate(t.id)}>Complete</Button>
                    )}
                    <button type="button" aria-label={`Remove ${t.title}`} onClick={() => setDeleteTarget(t)}
                      className="rounded p-1.5 text-muted hover:bg-bg hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={pg.page} totalPages={pg.totalPages} totalElements={pg.totalElements} size={pg.size}
              onPageChange={(p) => { const next = new URLSearchParams(params); next.set('page', String(p)); setParams(next, { replace: true }); }} />
          </>
        )}
      </Card>
      )}
      <TaskModal open={createOpen} onClose={() => setCreateOpen(false)} onDone={refresh} />
      <ConfirmDialog open={!!deleteTarget} danger title="Remove this task?" confirmLabel="Remove" loading={remove.isPending}
        message="The task will be archived and hidden. Completed history stays in the activity log." onClose={() => setDeleteTarget(null)}
        onConfirm={() => remove.mutate(deleteTarget.id)} />
    </>
  );
}
