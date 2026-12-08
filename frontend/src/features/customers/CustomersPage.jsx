import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, Plus, Search, Archive } from 'lucide-react';
import { customersApi } from '../../api/services.js';
import { downloadCsv, normalizeError } from '../../api/client.js';
import useDebounce from '../../hooks/useDebounce.js';
import { getDefaultPageSize } from '../../hooks/useTheme.js';
import { Avatar, Button, Card, ConfirmDialog, EmptyState, ErrorState, LoadingRows, PageHeader, Pagination, Select, StatusBadge } from '../../components/ui/index.jsx';
import { CUSTOMER_STATUSES, formatDate, humanize } from '../../utils/format.js';
import CustomerForm from './CustomerForm.jsx';

export default function CustomersPage() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(params.get('q') || '');
  const debounced = useDebounce(search, 300);
  const [formOpen, setFormOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const status = params.get('status') || undefined;
  const page = Number(params.get('page') || 0);
  const size = getDefaultPageSize();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['customers', { q: debounced, status, page, size }],
    queryFn: () => customersApi.list({ q: debounced || undefined, status, page, size, sort: 'createdAt,desc' }),
  });

  const setStatus = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value); else next.delete('status');
    next.delete('page');
    setParams(next, { replace: true });
  };
  const setPage = (p) => {
    const next = new URLSearchParams(params);
    next.set('page', String(p));
    setParams(next, { replace: true });
  };

  const create = useMutation({
    mutationFn: (payload) => customersApi.create(payload),
    onSuccess: () => { toast.success('Customer created'); queryClient.invalidateQueries({ queryKey: ['customers'] }); },
  });
  const archive = useMutation({
    mutationFn: (id) => customersApi.archive(id),
    onSuccess: () => { toast.success('Customer archived'); setArchiveTarget(null); queryClient.invalidateQueries({ queryKey: ['customers'] }); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  const rows = data?.data || [];
  const pg = data?.pagination;

  return (
    <>
      <PageHeader title="Customers" description="Accounts and contacts you are actively working with."
        actions={<>
          <Button variant="secondary" icon={Download} onClick={() => downloadCsv('/customers/export', { q: debounced || undefined, status }, 'customers.csv').catch((e) => toast.error(e.message))}>Export</Button>
          <Button icon={Plus} onClick={() => setFormOpen(true)}>New customer</Button>
        </>} />

      <Card className="mb-4 p-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden="true" />
            <input type="search" aria-label="Search customers" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="input-base pl-9" />
          </div>
          <Select aria-label="Filter by status" placeholder="All statuses" value={status || ''} onChange={(e) => setStatus(e.target.value)} options={CUSTOMER_STATUSES} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : rows.length === 0 ? (
          <EmptyState title={debounced || status ? 'No customers match these filters' : 'No customers yet'}
            description="Convert a qualified lead or add a customer directly." action={<Button icon={Plus} onClick={() => setFormOpen(true)}>New customer</Button>} />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-border">
                <caption className="sr-only">Customers</caption>
                <thead className="bg-bg/60">
                  <tr>
                    <th scope="col" className="th">Name</th>
                    <th scope="col" className="th">Company</th>
                    <th scope="col" className="th">Status</th>
                    <th scope="col" className="th">Owner</th>
                    <th scope="col" className="th">Added</th>
                    <th scope="col" className="th"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((c) => (
                    <tr key={c.id} className="hover:bg-bg/60">
                      <td className="td"><Link to={`/customers/${c.id}`} className="font-medium hover:text-primary">{c.fullName}</Link>
                        <div className="text-xs text-muted">{c.email || c.phone || '—'}</div></td>
                      <td className="td text-muted">{c.company?.name || '—'}</td>
                      <td className="td"><StatusBadge value={c.status} /></td>
                      <td className="td text-muted">{c.assignedTo?.name || 'Unassigned'}</td>
                      <td className="td text-muted">{formatDate(c.createdAt)}</td>
                      <td className="td text-right">
                        <button type="button" aria-label={`Archive ${c.fullName}`} onClick={() => setArchiveTarget(c)} className="rounded p-1.5 text-muted hover:bg-bg hover:text-danger">
                          <Archive className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-border md:hidden">
              {rows.map((c) => (
                <li key={c.id} className="flex items-center gap-3 p-4">
                  <Avatar name={c.fullName} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/customers/${c.id}`} className="block truncate font-medium text-text">{c.fullName}</Link>
                    <p className="truncate text-xs text-muted">{c.company?.name || c.email || '—'}</p>
                  </div>
                  <StatusBadge value={c.status} />
                </li>
              ))}
            </ul>
            <Pagination page={pg.page} totalPages={pg.totalPages} totalElements={pg.totalElements} size={pg.size} onPageChange={setPage} />
          </>
        )}
      </Card>

      <CustomerForm open={formOpen} onClose={() => setFormOpen(false)} onSave={(p) => create.mutateAsync(p)} />
      <ConfirmDialog open={!!archiveTarget} danger title="Archive this customer?" confirmLabel="Archive"
        message={`${archiveTarget?.fullName || ''} will be hidden from active lists. Deals and history are preserved.`}
        loading={archive.isPending} onClose={() => setArchiveTarget(null)} onConfirm={() => archive.mutate(archiveTarget.id)} />
    </>
  );
}
