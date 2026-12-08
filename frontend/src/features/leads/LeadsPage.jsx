import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, Pencil, Plus, Upload, Archive, Search } from 'lucide-react';
import { leadsApi } from '../../api/services.js';
import { downloadCsv, normalizeError } from '../../api/client.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import { getDefaultPageSize } from '../../hooks/useTheme.js';
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, LoadingRows, Modal, PageHeader, Pagination, Select, StatusBadge, Avatar } from '../../components/ui/index.jsx';
import { LEAD_SOURCES, LEAD_STATUSES, PRIORITIES, formatDate, formatMoney, humanize } from '../../utils/format.js';
import LeadForm from './LeadForm.jsx';

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: 'Newest first' },
  { value: 'createdAt,asc', label: 'Oldest first' },
  { value: 'estimatedValue,desc', label: 'Highest value' },
  { value: 'name,asc', label: 'Name A–Z' },
];

export default function LeadsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState(params.get('q') || '');
  const debounced = useDebounce(search, 300);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(params.get('new') === '1');
  const [importOpen, setImportOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const filters = {
    q: debounced || undefined,
    status: params.get('status') || undefined,
    source: params.get('source') || undefined,
    priority: params.get('priority') || undefined,
    sort: params.get('sort') || 'createdAt,desc',
    page: Number(params.get('page') || 0),
    size: getDefaultPageSize(),
  };

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setParams(next, { replace: true });
  };
  const setPage = (page) => {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next, { replace: true });
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['leads', filters],
    queryFn: () => leadsApi.list(filters),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['leads'] });

  const saveMutation = useMutation({
    mutationFn: (payload) => (editing ? leadsApi.update(editing.id, payload) : leadsApi.create(payload)),
    onSuccess: () => { toast.success(editing ? 'Lead updated' : 'Lead created'); invalidate(); },
  });

  const archiveMutation = useMutation({
    mutationFn: (id) => leadsApi.archive(id),
    onSuccess: () => { toast.success('Lead archived'); setArchiveTarget(null); invalidate(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  const exportCsv = () => downloadCsv('/leads/export', {
    q: filters.q, status: filters.status, source: filters.source, priority: filters.priority,
  }, 'leads.csv').catch((err) => toast.error(err.message));

  const rows = data?.data || [];
  const pagination = data?.pagination;

  return (
    <>
      <PageHeader title="Leads" description="Track prospects from first contact through qualification and conversion."
        actions={<>
          <Button variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>Import CSV</Button>
          <Button variant="secondary" icon={Download} onClick={exportCsv}>Export</Button>
          <Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>New lead</Button>
        </>} />

      <Card className="mb-4 p-3">
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden="true" />
            <input type="search" aria-label="Search leads" placeholder="Search name, email or company" value={search}
              onChange={(e) => setSearch(e.target.value)} className="input-base pl-9" />
          </div>
          <Select aria-label="Filter by status" placeholder="All statuses" value={params.get('status') || ''} onChange={(e) => setFilter('status', e.target.value)} options={LEAD_STATUSES} />
          <Select aria-label="Filter by source" placeholder="All sources" value={params.get('source') || ''} onChange={(e) => setFilter('source', e.target.value)} options={LEAD_SOURCES} />
          <Select aria-label="Filter by priority" placeholder="All priorities" value={params.get('priority') || ''} onChange={(e) => setFilter('priority', e.target.value)} options={PRIORITIES} />
          <Select aria-label="Sort leads" value={filters.sort} onChange={(e) => setFilter('sort', e.target.value)} options={SORT_OPTIONS} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : rows.length === 0 ? (
          <EmptyState title={debounced || filters.status || filters.source ? 'No leads match these filters' : 'No leads yet'}
            description="Add a lead manually or import a CSV file to get started."
            action={<Button icon={Plus} onClick={() => setFormOpen(true)}>New lead</Button>} />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-border">
                <caption className="sr-only">Leads</caption>
                <thead className="bg-bg/60">
                  <tr>
                    <th scope="col" className="th">Name</th>
                    <th scope="col" className="th">Company</th>
                    <th scope="col" className="th">Source</th>
                    <th scope="col" className="th">Status</th>
                    <th scope="col" className="th">Priority</th>
                    <th scope="col" className="th text-right">Value</th>
                    <th scope="col" className="th">Owner</th>
                    <th scope="col" className="th"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((l) => (
                    <tr key={l.id} className="hover:bg-bg/60">
                      <td className="td"><Link to={`/leads/${l.id}`} className="font-medium text-text hover:text-primary">{l.fullName}</Link>
                        <div className="text-xs text-muted">{l.email || 'No email'}</div></td>
                      <td className="td text-muted">{l.companyName || '—'}</td>
                      <td className="td text-muted">{humanize(l.source)}</td>
                      <td className="td"><StatusBadge value={l.status} /></td>
                      <td className="td"><StatusBadge value={l.priority} /></td>
                      <td className="td text-right tabular-nums">{formatMoney(l.estimatedValue)}</td>
                      <td className="td text-muted">{l.assignedTo?.name || 'Unassigned'}</td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          <button type="button" aria-label={`Edit ${l.fullName}`} className="rounded p-1.5 text-muted hover:bg-bg hover:text-text"
                            onClick={() => { setEditing(l); setFormOpen(true); }}><Pencil className="h-4 w-4" /></button>
                          {isAdmin || l.assignedTo ? (
                            <button type="button" aria-label={`Archive ${l.fullName}`} className="rounded p-1.5 text-muted hover:bg-bg hover:text-danger"
                              onClick={() => setArchiveTarget(l)}><Archive className="h-4 w-4" /></button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-border md:hidden">
              {rows.map((l) => (
                <li key={l.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={l.fullName} />
                    <div className="min-w-0 flex-1">
                      <button type="button" className="truncate text-left font-medium text-text" onClick={() => navigate(`/leads/${l.id}`)}>{l.fullName}</button>
                      <p className="truncate text-xs text-muted">{l.companyName || l.email || 'No company'}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusBadge value={l.status} />
                        <StatusBadge value={l.priority} />
                        <span className="text-xs text-muted">{formatMoney(l.estimatedValue)}</span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={pagination.page} totalPages={pagination.totalPages} totalElements={pagination.totalElements}
              size={pagination.size} onPageChange={setPage} />
          </>
        )}
      </Card>

      <LeadForm open={formOpen} lead={editing} onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={(payload) => saveMutation.mutateAsync(payload)} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={invalidate} />
      <ConfirmDialog open={!!archiveTarget} danger confirmLabel="Archive lead" title="Archive this lead?"
        message={`${archiveTarget?.fullName || ''} will be hidden from active lists. Its history is kept.`}
        loading={archiveMutation.isPending} onClose={() => setArchiveTarget(null)}
        onConfirm={() => archiveMutation.mutate(archiveTarget.id)} />
    </>
  );
}

function ImportDialog({ open, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const res = await leadsApi.importCsv(file);
      setResult(res);
      onImported();
      toast.success(`Imported ${res.imported} leads`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const close = () => { setFile(null); setResult(null); setError(''); onClose(); };

  return (
    <Modal open={open} onClose={close} size="lg" title="Import leads from CSV"
      description="Up to 500 rows and 1 MB. Each row is validated; invalid rows are reported and skipped."
      footer={<>
        <Button variant="secondary" onClick={() => downloadCsv('/leads/import/template', undefined, 'lead-import-template.csv')}>Download template</Button>
        <Button variant="secondary" onClick={close}>Close</Button>
        <Button onClick={upload} loading={busy} disabled={!file}>Upload</Button>
      </>}>
      <div className="space-y-4">
        <label className="block text-sm font-medium text-text" htmlFor="csv-file">CSV file</label>
        <input id="csv-file" type="file" accept=".csv,text/csv" className="block w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-primary"
          onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); }} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {result && (
          <div className="rounded-md border border-border p-3 text-sm">
            <p className="text-text"><strong>{result.imported}</strong> imported · <strong>{result.rejected}</strong> rejected</p>
            {result.errors.length > 0 && (
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-danger">
                {result.errors.map((e) => <li key={`${e.row}-${e.message}`}>Row {e.row}: {e.message}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
