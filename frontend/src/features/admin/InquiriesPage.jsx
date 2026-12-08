import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PhoneCall, Search, UserCheck, Eye } from 'lucide-react';
import { adminApi, usersApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import useDebounce from '../../hooks/useDebounce.js';
import Glass from '../../components/ui/Glass.jsx';
import { Button, EmptyState, ErrorState, LoadingRows, Modal, PageHeader, Pagination, Tabs, Textarea, Input } from '../../components/ui/index.jsx';
import { formatDate, formatDateTime, humanize } from '../../utils/format.js';
import { StageBadge, timeAgo } from './adminShared.jsx';

const TABS = [
  { value: '', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'CONNECTED', label: 'Connected' },
  { value: 'NOT_CONNECTED', label: 'Not connected' },
  { value: 'FOLLOW_UP', label: 'Follow-ups' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'LOST', label: 'Lost' },
];

export default function InquiriesPage() {
  const queryClient = useQueryClient();
  const [stage, setStage] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [callTarget, setCallTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'inquiries', { stage, q: debounced, page }],
    queryFn: () => adminApi.inquiries({ stage: stage || undefined, q: debounced || undefined, page, size: 10 }),
    refetchInterval: 10_000,
  });
  const { data: people = [] } = useQuery({ queryKey: ['user-options'], queryFn: usersApi.options });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });

  const assign = useMutation({
    mutationFn: ({ id, value }) => adminApi.assign(id, value || null),
    onSuccess: () => { toast.success('Owner updated'); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  const rows = data?.data || [];
  const pg = data?.pagination;

  return (
    <div className="space-y-6">
      <PageHeader title="Inquiries" description="Every lead and website enquiry, with its live stage, call history and follow-ups. Updates every 10 seconds."
        actions={<span className="text-xs text-muted">{isFetching ? 'Refreshing…' : 'Up to date'}</span>} />

      <Glass className="p-4">
        <div className="flex flex-col gap-4">
          <Tabs value={stage} onChange={(v) => { setStage(v); setPage(0); }} tabs={TABS} />
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden="true" />
            <input type="search" aria-label="Search inquiries" placeholder="Search name, email, phone, company or topic"
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="input-base pl-9" />
          </div>
        </div>
      </Glass>

      <Glass className="overflow-hidden p-0">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : rows.length === 0 ? (
          <EmptyState title="No inquiries match these filters" description="New enquiries from the website appear here automatically." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <caption className="sr-only">Inquiries</caption>
                <thead className="bg-bg/60">
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                    <th scope="col" className="px-4 py-3 font-medium">Topic</th>
                    <th scope="col" className="px-4 py-3 font-medium">Stage</th>
                    <th scope="col" className="px-4 py-3 font-medium">Owner</th>
                    <th scope="col" className="px-4 py-3 font-medium">Last call</th>
                    <th scope="col" className="px-4 py-3 font-medium">Follow-up</th>
                    <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-bg/50">
                      <td className="px-4 py-3">
                        <p className="font-medium">{r.name}</p>
                        <p className="text-xs text-muted">{r.email || '—'}{r.phone ? ` · ${r.phone}` : ''}</p>
                        {r.company && <p className="text-xs text-muted">{r.company}</p>}
                      </td>
                      <td className="px-4 py-3 text-muted">{humanize(r.topic || r.source)}</td>
                      <td className="px-4 py-3"><StageBadge stage={r.stage} /></td>
                      <td className="px-4 py-3">
                        <label className="sr-only" htmlFor={`owner-${r.id}`}>Owner for {r.name}</label>
                        <select id={`owner-${r.id}`} className="input-base h-8 w-44 py-1 text-xs" value={r.assignedTo?.id || ''}
                          onChange={(e) => assign.mutate({ id: r.id, value: e.target.value })}>
                          <option value="">Unassigned</option>
                          {people.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {r.lastCallOutcome ? (
                          <><span className="text-text">{r.lastCallOutcome === 'CONNECTED' ? 'Connected' : 'Not connected'}</span><br /><span className="text-xs">{timeAgo(r.lastCallAt)} · {r.callCount} call{r.callCount === 1 ? '' : 's'}</span></>
                        ) : <span className="text-xs">No calls yet</span>}
                      </td>
                      <td className="px-4 py-3 text-muted">{r.followUpDate ? <span className={r.followUpOpen ? 'font-medium text-aurora-yellow' : ''}>{formatDate(r.followUpDate)}</span> : '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" icon={Eye} onClick={() => setViewTarget(r)} aria-label={`View ${r.name}`}>View</Button>
                          <Button size="sm" icon={PhoneCall} onClick={() => setCallTarget(r)} disabled={r.stage === 'CONVERTED' || r.stage === 'LOST'}>Log call</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={pg.page} totalPages={pg.totalPages} totalElements={pg.totalElements} size={pg.size} onPageChange={setPage} />
          </>
        )}
      </Glass>

      <CallDialog target={callTarget} onClose={() => setCallTarget(null)} onSaved={refresh} />
      <ViewDialog target={viewTarget} onClose={() => setViewTarget(null)} />
    </div>
  );
}

function CallDialog({ target, onClose, onSaved }) {
  const [outcome, setOutcome] = useState('CONNECTED');
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({ defaultValues: { notes: '', followUpDate: '' } });

  const submit = async (values) => {
    try {
      await adminApi.logCall(target.id, {
        outcome,
        notes: values.notes?.trim() || null,
        followUpDate: values.followUpDate || null,
      });
      toast.success('Call logged');
      reset();
      onSaved();
      onClose();
    } catch (err) {
      toast.error(normalizeError(err).message);
    }
  };

  return (
    <Modal open={!!target} onClose={() => { reset(); onClose(); }} title={`Log call · ${target?.name || ''}`}
      description="Record whether the call connected and, if needed, when to follow up."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="call-form" loading={isSubmitting}>Save call</Button>
      </>}>
      <form id="call-form" onSubmit={handleSubmit(submit)} className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Outcome</legend>
          <div className="grid grid-cols-2 gap-3">
            {[['CONNECTED', 'Connected', PhoneCall], ['NOT_CONNECTED', 'Not connected', UserCheck]].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={outcome === value} onClick={() => setOutcome(value)}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${outcome === value ? 'border-primary bg-primary/15 text-primary' : 'border-border hover:bg-bg'}`}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <Textarea label="Notes" placeholder="What was discussed, or why the call did not connect" {...register('notes')} />
        <Input label="Follow-up date (optional)" type="date" {...register('followUpDate')} />
      </form>
    </Modal>
  );
}

function ViewDialog({ target, onClose }) {
  return (
    <Modal open={!!target} onClose={onClose} title={target?.name || ''} description={target?.email || ''} size="lg"
      footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {target && (
        <div className="space-y-5 text-sm">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-muted">Phone</dt><dd>{target.phone || '—'}</dd></div>
            <div><dt className="text-muted">Company</dt><dd>{target.company || '—'}</dd></div>
            <div><dt className="text-muted">Topic</dt><dd>{humanize(target.topic || target.source)}</dd></div>
            <div><dt className="text-muted">Received</dt><dd>{formatDateTime(target.createdAt)}</dd></div>
            <div><dt className="text-muted">Stage</dt><dd><StageBadge stage={target.stage} /></dd></div>
            <div><dt className="text-muted">Owner</dt><dd>{target.assignedTo?.name || 'Unassigned'}</dd></div>
            <div><dt className="text-muted">Calls logged</dt><dd>{target.callCount}</dd></div>
            <div><dt className="text-muted">Follow-up</dt><dd>{formatDate(target.followUpDate)}</dd></div>
          </dl>
          <div>
            <p className="text-muted">Message</p>
            <p className="mt-1 whitespace-pre-wrap rounded-xl border border-border bg-bg/60 p-4 leading-6">{target.message || 'No message provided.'}</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
