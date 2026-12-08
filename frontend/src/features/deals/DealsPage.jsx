import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { LayoutGrid, Table2, Plus, GripVertical } from 'lucide-react';
import { companiesApi, customersApi, dealsApi, usersApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import { Button, Card, EmptyState, ErrorState, FormError, Input, LoadingRows, Modal, PageHeader, Pagination, Select, StatusBadge, Tabs, Textarea } from '../../components/ui/index.jsx';
import { DEAL_STAGES, PRIORITIES, cx, formatDate, formatMoney, humanize } from '../../utils/format.js';
import { applyServerErrors, toPayload } from '../../utils/form.js';
import { Link, useSearchParams } from 'react-router-dom';

const CLOSED = ['WON', 'LOST'];

export default function DealsPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'table' ? 'table' : 'board';
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingStage, setPendingStage] = useState(null);
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const filters = { q: debounced || undefined };

  const board = useQuery({ queryKey: ['deals', 'board', filters], queryFn: () => dealsApi.board(filters), enabled: view === 'board' });
  const table = useQuery({ queryKey: ['deals', 'table', filters, page], queryFn: () => dealsApi.list({ ...filters, page, size: 10, sort: 'createdAt,desc' }), enabled: view === 'table' });

  const move = useMutation({
    mutationFn: ({ id, stage, lostReason }) => dealsApi.changeStage(id, { stage, lostReason }),
    onMutate: async ({ id, stage }) => {
      // Optimistic update of the board; rolled back if the API rejects the transition.
      await queryClient.cancelQueries({ queryKey: ['deals', 'board'] });
      const previous = queryClient.getQueryData(['deals', 'board', filters]);
      queryClient.setQueryData(['deals', 'board', filters], (old) => old && moveInBoard(old, id, stage));
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(['deals', 'board', filters], ctx.previous);
      toast.error(normalizeError(err).message);
    },
    onSuccess: (_d, vars) => { toast.success(`Deal moved to ${humanize(vars.stage)}`); },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['deals'] }),
  });

  const requestMove = (deal, stage) => {
    if (!stage || stage === deal.stage) return;
    if (CLOSED.includes(stage)) { setPendingStage({ deal, stage }); return; }
    move.mutate({ id: deal.id, stage });
  };

  const setView = (v) => { const next = new URLSearchParams(params); next.set('view', v); setParams(next, { replace: true }); };

  return (
    <>
      <PageHeader title="Deals" description="Move opportunities through the pipeline. Drag cards, or use the stage menu on any card."
        actions={<>
          <Tabs value={view} onChange={setView} tabs={[{ value: 'board', label: 'Board' }, { value: 'table', label: 'Table' }]} />
          <Button icon={Plus} onClick={() => setCreateOpen(true)}>New deal</Button>
        </>} />
      <Card className="mb-4 p-3">
        <input type="search" aria-label="Search deals" placeholder="Search deal title" value={search} onChange={(e) => setSearch(e.target.value)} className="input-base max-w-md" />
      </Card>

      {view === 'board' && (
        board.isLoading ? <LoadingRows rows={5} /> : board.isError ? <ErrorState message={board.error.message} onRetry={board.refetch} /> : (
          <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0" role="list" aria-label="Pipeline stages">
            {board.data.columns.map((col) => (
              <section key={col.stage} role="listitem" aria-label={`${humanize(col.stage)} column`}
                className="flex w-72 shrink-0 snap-start flex-col rounded-lg border border-border bg-bg/60"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const deal = JSON.parse(e.dataTransfer.getData('application/json') || 'null');
                  if (deal) requestMove(deal, col.stage);
                }}>
                <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
                  <h2 className="text-sm font-semibold text-text">{humanize(col.stage)}</h2>
                  <span className="text-xs tabular-nums text-muted">{col.count} · {formatMoney(col.total)}</span>
                </header>
                <ul className="flex min-h-24 flex-1 flex-col gap-2 p-2">
                  {col.deals.length === 0 && <li className="py-6 text-center text-xs text-muted">No deals</li>}
                  {col.deals.map((d) => (
                    <li key={d.id}>
                      <DealCard deal={d} stages={DEAL_STAGES} onMove={(stage) => requestMove(d, stage)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )
      )}

      {view === 'table' && (
        <Card className="overflow-hidden">
          {table.isLoading ? <LoadingRows /> : table.isError ? <ErrorState message={table.error.message} onRetry={table.refetch} /> : table.data.data.length === 0 ? (
            <EmptyState title="No deals yet" action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>New deal</Button>} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border">
                  <caption className="sr-only">Deals</caption>
                  <thead className="bg-bg/60"><tr>
                    <th scope="col" className="th">Deal</th><th scope="col" className="th">Customer</th>
                    <th scope="col" className="th">Stage</th><th scope="col" className="th">Priority</th>
                    <th scope="col" className="th text-right">Amount</th><th scope="col" className="th">Close</th>
                  </tr></thead>
                  <tbody className="divide-y divide-border">
                    {table.data.data.map((d) => (
                      <tr key={d.id} className="hover:bg-bg/60">
                        <td className="td font-medium">{d.title}<div className="text-xs font-normal text-muted">{d.assignedTo?.name || 'Unassigned'}</div></td>
                        <td className="td text-muted">{d.customer ? <Link to={`/customers/${d.customer.id}`} className="hover:text-primary">{d.customer.name}</Link> : '—'}</td>
                        <td className="td">
                          <label className="sr-only" htmlFor={`stage-${d.id}`}>Stage for {d.title}</label>
                          <select id={`stage-${d.id}`} className="input-base h-8 py-1 text-xs" value={d.stage} onChange={(e) => requestMove(d, e.target.value)}>
                            {DEAL_STAGES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                          </select>
                        </td>
                        <td className="td"><StatusBadge value={d.priority} /></td>
                        <td className="td text-right tabular-nums">{formatMoney(d.amount)}</td>
                        <td className="td text-muted">{formatDate(d.expectedCloseDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={table.data.pagination.page} totalPages={table.data.pagination.totalPages}
                totalElements={table.data.pagination.totalElements} size={table.data.pagination.size} onPageChange={setPage} />
            </>
          )}
        </Card>
      )}

      <ClosingDialog pending={pendingStage} onClose={() => setPendingStage(null)}
        onConfirm={(reason) => {
          move.mutate({ id: pendingStage.deal.id, stage: pendingStage.stage, lostReason: reason });
          setPendingStage(null);
        }} />
      <DealForm open={createOpen} onClose={() => setCreateOpen(false)} isAdmin={isAdmin}
        onSaved={async (payload) => { await dealsApi.create(payload); toast.success('Deal created'); queryClient.invalidateQueries({ queryKey: ['deals'] }); }} />
    </>
  );
}

function DealCard({ deal, stages, onMove }) {
  const overdue = deal.expectedCloseDate && new Date(deal.expectedCloseDate) < new Date() && !CLOSED.includes(deal.stage);
  return (
    <article draggable
      onDragStart={(e) => e.dataTransfer.setData('application/json', JSON.stringify({ id: deal.id, stage: deal.stage }))}
      className="cursor-grab rounded-md border border-border bg-surface p-3 shadow-sm active:cursor-grabbing"
      aria-label={`${deal.title}, ${humanize(deal.stage)}, ${formatMoney(deal.amount)}`}>
      <div className="flex items-start gap-2">
        <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-text">{deal.title}</p>
          <p className="truncate text-xs text-muted">{deal.customer?.name || deal.company?.name || 'No customer'}</p>
        </div>
        <StatusBadge value={deal.priority} />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="font-semibold tabular-nums text-text">{formatMoney(deal.amount)}</span>
        <span className={cx('text-muted', overdue && 'font-medium text-danger')}>Close {formatDate(deal.expectedCloseDate)}</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary" title={deal.assignedTo?.name || 'Unassigned'}>
          {(deal.assignedTo?.name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('')}
        </span>
        <label className="sr-only" htmlFor={`move-${deal.id}`}>Move {deal.title} to stage</label>
        <select id={`move-${deal.id}`} className="input-base h-7 w-36 py-0 text-xs" value={deal.stage} onChange={(e) => onMove(e.target.value)}>
          {(stages || DEAL_STAGES).map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </select>
      </div>
    </article>
  );
}

function moveInBoard(board, id, stage) {
  let moved = null;
  const columns = board.columns.map((col) => ({
    ...col,
    deals: col.deals.filter((d) => { if (d.id === id) { moved = d; return false; } return true; }),
  }));
  if (!moved) return board;
  const target = columns.find((c) => c.stage === stage);
  if (target) target.deals = [{ ...moved, stage }, ...target.deals];
  return { columns: columns.map((c) => ({ ...c, count: c.deals.length })) };
}

function ClosingDialog({ pending, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const won = pending?.stage === 'WON';
  const submit = () => {
    if (!won && !reason.trim()) { setError('Enter a reason so the team knows why this deal was lost.'); return; }
    setError('');
    onConfirm(won ? undefined : reason.trim());
    setReason('');
  };
  return (
    <Modal open={!!pending} onClose={() => { setReason(''); setError(''); onClose(); }} size="sm"
      title={won ? 'Mark deal as won?' : 'Mark deal as lost?'}
      description={won ? 'Won deals count towards booked revenue for the period.' : 'Closed deals cannot be moved again.'}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant={won ? 'primary' : 'danger'} onClick={submit}>{won ? 'Mark as won' : 'Mark as lost'}</Button>
      </>}>
      {!won && <Textarea label="Reason for losing" value={reason} onChange={(e) => setReason(e.target.value)} error={error} />}
      {won && <p className="text-sm text-muted">{pending?.deal?.title}</p>}
    </Modal>
  );
}

const dealSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  amount: z.string().refine((v) => v !== '' && Number(v) >= 0, 'Enter an amount of 0 or more'),
  customerId: z.string().optional(),
  companyId: z.string().optional(),
  stage: z.string(),
  priority: z.string(),
  expectedCloseDate: z.string().optional(),
  assignedToId: z.string().optional(),
  description: z.string().max(2000).optional(),
});

function DealForm({ open, onClose, onSaved, isAdmin }) {
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(dealSchema),
    defaultValues: { title: '', amount: '', customerId: '', companyId: '', stage: 'NEW_OPPORTUNITY', priority: 'MEDIUM', expectedCloseDate: '', assignedToId: '', description: '' },
  });
  const { data: customers = [] } = useQuery({ queryKey: ['customer-options'], queryFn: () => customersApi.list({ size: 100, sort: 'firstName,asc' }), enabled: open, select: (r) => r.data });
  const { data: companies = [] } = useQuery({ queryKey: ['company-options'], queryFn: () => companiesApi.list({ size: 100, sort: 'name,asc' }), enabled: open, select: (r) => r.data });
  const { data: people = [] } = useQuery({ queryKey: ['user-options'], queryFn: usersApi.options, enabled: open && isAdmin });
  const submit = async (values) => {
    const payload = toPayload({ ...values, amount: values.amount }, ['amount']);
    if (!isAdmin) delete payload.assignedToId;
    try {
      await onSaved(payload);
      reset();
      onClose();
    } catch (err) {
      if (!applyServerErrors(setError, err, Object.keys(dealSchema.shape))) setError('root', { message: err.message });
    }
  };
  return (
    <Modal open={open} onClose={onClose} size="lg" title="New deal"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="deal-form" loading={isSubmitting}>Create deal</Button>
      </>}>
      <form id="deal-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
        <FormError message={errors.root?.message} />
        <div className="sm:col-span-2"><Input label="Deal title" error={errors.title?.message} autoFocus {...register('title')} /></div>
        <Input label="Amount (INR)" inputMode="decimal" error={errors.amount?.message} {...register('amount')} />
        <Input label="Expected close" type="date" {...register('expectedCloseDate')} />
        <Select label="Customer" placeholder="No customer" options={customers.map((c) => ({ value: c.id, label: c.fullName }))} {...register('customerId')} />
        <Select label="Company" placeholder="No company" options={companies.map((c) => ({ value: c.id, label: c.name }))} {...register('companyId')} />
        <Select label="Stage" options={DEAL_STAGES.filter((s) => !CLOSED.includes(s)).map((s) => ({ value: s, label: humanize(s) }))} {...register('stage')} />
        <Select label="Priority" options={PRIORITIES} {...register('priority')} />
        {isAdmin && <Select label="Owner" placeholder="Unassigned" options={people.map((p) => ({ value: p.id, label: p.fullName }))} {...register('assignedToId')} />}
        <div className="sm:col-span-2"><Textarea label="Description" error={errors.description?.message} {...register('description')} /></div>
      </form>
    </Modal>
  );
}
