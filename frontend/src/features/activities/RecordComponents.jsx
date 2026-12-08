import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { activityApi, tasksApi, usersApi } from '../../api/services.js';
import { Avatar, Button, Card, EmptyState, FormError, Input, Modal, Select, Textarea, StatusBadge } from '../../components/ui/index.jsx';
import { ACTIVITY_TYPES, PRIORITIES, formatDate, formatDateTime, humanize } from '../../utils/format.js';
import { applyServerErrors, toPayload } from '../../utils/form.js';
import { useAuth } from '../../hooks/AuthContext.jsx';

const activitySchema = z.object({
  type: z.enum(['CALL', 'MEETING', 'EMAIL', 'FOLLOW_UP', 'NOTE']),
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().max(4000).optional(),
});

export function ActivityModal({ open, onClose, links, onDone }) {
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(activitySchema),
    defaultValues: { type: 'CALL', title: '', description: '' },
  });
  const submit = async (values) => {
    try {
      await activityApi.create({ ...toPayload(values), ...links });
      toast.success('Activity recorded');
      reset();
      onDone?.();
      onClose();
    } catch (err) {
      if (!applyServerErrors(setError, err, ['title', 'description'])) toast.error(err.message);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Record activity" description="Calls, meetings, emails and follow-ups are attributed to you."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="activity-form" loading={isSubmitting}>Save activity</Button>
      </>}>
      <form id="activity-form" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <Select label="Type" options={ACTIVITY_TYPES} {...register('type')} />
        <Input label="Title" error={errors.title?.message} autoFocus {...register('title')} />
        <Textarea label="Details" error={errors.description?.message} {...register('description')} />
      </form>
    </Modal>
  );
}

const taskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  dueDate: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  assignedToId: z.string().optional(),
});

export function TaskModal({ open, onClose, links = {}, onDone }) {
  const { isAdmin } = useAuth();
  const { data: people = [] } = useQuery({ queryKey: ['user-options'], queryFn: usersApi.options, enabled: open && isAdmin });
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: '', dueDate: '', priority: 'MEDIUM', assignedToId: '' },
  });
  const submit = async (values) => {
    try {
      await tasksApi.create({ ...toPayload(values), ...links });
      toast.success('Task created');
      reset();
      onDone?.();
      onClose();
    } catch (err) {
      if (!applyServerErrors(setError, err, ['title', 'dueDate'])) toast.error(err.message);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="New task" description="Follow-ups appear on the dashboard until completed."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="task-form" loading={isSubmitting}>Create task</Button>
      </>}>
      <form id="task-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Input label="Title" error={errors.title?.message} autoFocus {...register('title')} /></div>
        <Input label="Due date" type="date" error={errors.dueDate?.message} {...register('dueDate')} />
        <Select label="Priority" options={PRIORITIES} {...register('priority')} />
        {isAdmin && (
          <div className="sm:col-span-2">
            <Select label="Assigned to" placeholder="Me" {...register('assignedToId')}>
              {people.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
            </Select>
          </div>
        )}
      </form>
    </Modal>
  );
}

export function NoteComposer({ links, onDone }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { content: '' },
  });
  const submit = async ({ content }) => {
    if (!content.trim()) return;
    try {
      await activityApi.createNote({ content: content.trim(), ...links });
      reset();
      toast.success('Note added');
      onDone?.();
    } catch (err) {
      toast.error(err.message);
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-2" aria-label="Add note">
      <Textarea aria-label="Note" placeholder="Write a note for your team…" error={errors.content?.message} {...register('content', { required: false })} />
      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={isSubmitting}>Add note</Button>
      </div>
    </form>
  );
}

export function NotesList({ notes = [], onDelete }) {
  const { user, isAdmin } = useAuth();
  if (!notes.length) return <EmptyState title="No notes yet" description="Notes are visible to everyone who can access this record." />;
  return (
    <ul className="space-y-3">
      {notes.map((n) => (
        <li key={n.id} className="rounded-md border border-border p-3">
          <p className="whitespace-pre-wrap text-sm text-text">{n.content}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
            <span>{n.author?.name} · {formatDateTime(n.createdAt)}</span>
            {onDelete && (isAdmin || n.author?.id === user?.id) && (
              <button type="button" className="text-danger hover:underline" onClick={() => onDelete(n.id)}>Delete</button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Timeline({ items = [] }) {
  if (!items.length) return <EmptyState title="No activity recorded" description="Record a call, meeting or email to start the timeline." />;
  return (
    <ol className="relative space-y-4 border-l border-border pl-5" aria-label="Activity timeline">
      {items.map((a) => (
        <li key={a.id} className="relative">
          <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-text">{a.title}</span>
            <StatusBadge value={a.type} tone="neutral" />
          </div>
          {a.description && <p className="mt-1 text-sm text-muted">{a.description}</p>}
          <p className="mt-1 text-xs text-muted">{a.performedBy?.name} · {formatDateTime(a.occurredAt)}</p>
        </li>
      ))}
    </ol>
  );
}

export function TaskList({ tasks = [], onComplete }) {
  if (!tasks.length) return <EmptyState title="No tasks linked" description="Create a follow-up task so nothing slips." />;
  return (
    <ul className="divide-y divide-border">
      {tasks.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0">
            <p className="text-sm text-text">{t.title}</p>
            <p className="text-xs text-muted">
              Due {formatDate(t.dueDate)} · {humanize(t.status)}
              {t.overdue && <span className="ml-2 font-medium text-danger">Overdue</span>}
            </p>
          </div>
          {onComplete && t.status !== 'COMPLETED' && t.status !== 'CANCELLED' && (
            <Button variant="secondary" size="sm" onClick={() => onComplete(t.id)}>Mark complete</Button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function PanelCard({ title, actions, children }) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-text">{title}</h2>
        {actions}
      </div>
      {children}
    </Card>
  );
}

export { Avatar };
