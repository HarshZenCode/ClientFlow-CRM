import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Pencil, UserCheck, Archive, Plus, GitBranch } from 'lucide-react';
import { leadsApi, tasksApi, usersApi, activityApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { Button, Card, Checkbox, ConfirmDialog, ErrorState, FormError, Input, LoadingRows, Modal, PageHeader, Select, StatusBadge, Tabs } from '../../components/ui/index.jsx';
import { LEAD_STATUSES, formatDate, formatDateTime, formatMoney, humanize } from '../../utils/format.js';
import LeadForm from './LeadForm.jsx';
import { ActivityModal, NoteComposer, NotesList, PanelCard, TaskList, TaskModal, Timeline } from '../activities/RecordComponents.jsx';

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [tab, setTab] = useState('timeline');

  const { data: lead, isLoading, isError, error, refetch } = useQuery({ queryKey: ['lead', id], queryFn: () => leadsApi.get(id) });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['lead', id] });
    queryClient.invalidateQueries({ queryKey: ['leads'] });
  };

  const statusMutation = useMutation({
    mutationFn: (status) => leadsApi.update(id, { status }),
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
  const archive = useMutation({
    mutationFn: () => leadsApi.archive(id),
    onSuccess: () => { toast.success('Lead archived'); navigate('/leads'); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  if (isLoading) return <LoadingRows rows={8} />;
  if (isError) return <ErrorState message={error.message} onRetry={refetch} />;

  const s = lead.lead;
  const converted = s.status === 'CONVERTED';
  const canConvert = s.status === 'QUALIFIED' && !converted;

  return (
    <>
      <PageHeader
        breadcrumbs={<Link to="/leads" className="inline-flex items-center gap-1 hover:text-text"><ArrowLeft className="h-3.5 w-3.5" />Leads</Link>}
        title={s.fullName}
        description={[s.companyName, s.email].filter(Boolean).join(' · ') || 'No company or email on file'}
        actions={<>
          <StatusBadge value={s.status} />
          {!converted && <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>Edit</Button>}
          {canConvert && <Button icon={GitBranch} onClick={() => setConvertOpen(true)}>Convert to customer</Button>}
          {isAdmin && !converted && <Button variant="secondary" icon={UserCheck} onClick={() => setAssignOpen(true)}>Assign</Button>}
          {!converted && <Button variant="ghost" icon={Archive} onClick={() => setArchiveOpen(true)}>Archive</Button>}
        </>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <PanelCard title="Details">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <dt className="text-muted">Source</dt><dd className="text-text">{humanize(s.source)}</dd>
              <dt className="text-muted">Priority</dt><dd><StatusBadge value={s.priority} /></dd>
              <dt className="text-muted">Estimated value</dt><dd className="tabular-nums">{formatMoney(s.estimatedValue)}</dd>
              <dt className="text-muted">Owner</dt><dd className="truncate text-text">{s.assignedTo?.name || 'Unassigned'}</dd>
              <dt className="text-muted">Phone</dt><dd className="text-text">{lead.lead.phone || '—'}</dd>
              <dt className="text-muted">Job title</dt><dd className="text-text">{lead.jobTitle || '—'}</dd>
              <dt className="text-muted">Follow-up</dt><dd className="text-text">{formatDate(s.nextFollowUpDate)}</dd>
              <dt className="text-muted">Created</dt><dd className="text-text">{formatDate(s.createdAt)}</dd>
            </dl>
          </PanelCard>
          <PanelCard title="Status">
            <Select aria-label="Lead status" value={s.status} disabled={converted}
              onChange={(e) => statusMutation.mutate(e.target.value)}
              options={LEAD_STATUSES.filter((x) => x !== 'CONVERTED').map((x) => ({ value: x, label: humanize(x) }))} />
            {converted && <p className="mt-2 text-xs text-muted">Converted on {formatDateTime(lead.convertedAt)}{lead.convertedCustomer && <> to <Link className="text-primary" to={`/customers/${lead.convertedCustomer.id}`}>{lead.convertedCustomer.name}</Link></>}. This lead is read-only.</p>}
          </PanelCard>
        </div>

        <div className="lg:col-span-2">
          <Card className="p-4">
            <Tabs value={tab} onChange={setTab} tabs={[
              { value: 'timeline', label: 'Activity' },
              { value: 'notes', label: 'Notes' },
              { value: 'tasks', label: 'Tasks' },
            ]} />
            <div className="mt-4">
              {tab === 'timeline' && (
                <div className="space-y-4">
                  <div className="flex justify-end"><Button size="sm" variant="secondary" icon={Plus} onClick={() => setActivityOpen(true)}>Record activity</Button></div>
                  <Timeline items={lead.activities} />
                </div>
              )}
              {tab === 'notes' && (
                <div className="space-y-4">
                  <NoteComposer links={{ leadId: id }} onDone={refresh} />
                  <NotesList notes={lead.notes} onDelete={(noteId) => deleteNote.mutate(noteId)} />
                </div>
              )}
              {tab === 'tasks' && (
                <div className="space-y-3">
                  <div className="flex justify-end"><Button size="sm" variant="secondary" icon={Plus} onClick={() => setTaskOpen(true)}>New task</Button></div>
                  <TaskList tasks={lead.tasks} onComplete={(taskId) => completeTask.mutate(taskId)} />
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <LeadForm open={editOpen} lead={s} onClose={() => setEditOpen(false)}
        onSaved={async (payload) => { await leadsApi.update(id, payload); toast.success('Lead updated'); refresh(); }} />
      <ConvertDialog open={convertOpen} onClose={() => setConvertOpen(false)} leadId={id}
        defaultTitle={`${s.companyName || s.fullName} – opportunity`} onDone={() => { refresh(); queryClient.invalidateQueries({ queryKey: ['customers'] }); }} />
      <ActivityModal open={activityOpen} onClose={() => setActivityOpen(false)} links={{ leadId: id }} onDone={refresh} />
      <TaskModal open={taskOpen} onClose={() => setTaskOpen(false)} links={{ leadId: id }} onDone={refresh} />
      <AssignDialog open={assignOpen} onClose={() => setAssignOpen(false)} leadId={id} current={s.assignedTo?.id} onDone={refresh} />
      <ConfirmDialog open={archiveOpen} danger confirmLabel="Archive lead" title="Archive this lead?"
        message="The lead will be hidden from active lists. Its history is kept." loading={archive.isPending}
        onClose={() => setArchiveOpen(false)} onConfirm={() => archive.mutate()} />
    </>
  );
}

function ConvertDialog({ open, onClose, leadId, defaultTitle, onDone }) {
  const [dealOn, setDealOn] = useState(true);
  const [force, setForce] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { title: defaultTitle, amount: '', expectedCloseDate: '' },
  });
  const submit = async (values) => {
    const body = { force, deal: dealOn ? { title: values.title.trim(), amount: Number(values.amount), expectedCloseDate: values.expectedCloseDate || null } : null };
    try {
      await leadsApi.convert(leadId, body);
      toast.success('Lead converted to customer');
      onDone();
      onClose();
    } catch (err) {
      setServerMessage(err.message);
    }
  };
  const [serverMessage, setServerMessage] = useState('');
  const duplicate = serverMessage.toLowerCase().includes('force=true');
  return (
    <Modal open={open} onClose={() => { setServerMessage(''); reset(); onClose(); }} title="Convert to customer"
      description="The lead is kept for history and linked to the new customer."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="convert-form" loading={isSubmitting}>Convert</Button>
      </>}>
      <form id="convert-form" onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <FormError message={serverMessage} />
        {duplicate && <Checkbox label="Convert anyway despite the duplicate email" checked={force} onChange={(e) => setForce(e.target.checked)} />}
        <Checkbox label="Also create an opportunity (deal)" checked={dealOn} onChange={(e) => setDealOn(e.target.checked)} />
        {dealOn && <>
          <Input label="Deal title" error={errors.title?.message} {...register('title', { required: dealOn ? 'Deal title is required' : false })} />
          <Input label="Deal amount (INR)" inputMode="decimal" error={errors.amount?.message}
            {...register('amount', { required: dealOn ? 'Amount is required' : false, validate: (v) => !dealOn || Number(v) > 0 || 'Amount must be greater than zero' })} />
          <Input label="Expected close date" type="date" {...register('expectedCloseDate')} />
        </>}
      </form>
    </Modal>
  );
}

function AssignDialog({ open, onClose, leadId, current, onDone }) {
  const [value, setValue] = useState(current || '');
  const { data: people = [] } = useQuery({ queryKey: ['user-options'], queryFn: usersApi.options, enabled: open });
  const save = useMutation({
    mutationFn: () => leadsApi.assign(leadId, value || null),
    onSuccess: () => { toast.success('Lead assigned'); onDone(); onClose(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });
  return (
    <Modal open={open} onClose={onClose} title="Assign lead" description="Only administrators can reassign leads."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={() => save.mutate()} loading={save.isPending}>Save</Button>
      </>}>
      <Select label="Sales representative" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Unassigned"
        options={people.map((p) => ({ value: p.id, label: p.fullName }))} />
    </Modal>
  );
}
