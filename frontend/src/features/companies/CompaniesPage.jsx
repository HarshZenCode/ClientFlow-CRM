import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Search, Pencil } from 'lucide-react';
import { companiesApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import useDebounce from '../../hooks/useDebounce.js';
import { getDefaultPageSize } from '../../hooks/useTheme.js';
import { Button, Card, EmptyState, ErrorState, FormError, Input, LoadingRows, Modal, PageHeader, Pagination, Select } from '../../components/ui/index.jsx';
import { applyServerErrors, toPayload } from '../../utils/form.js';

const schema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(160),
  industry: z.string().max(100).optional(),
  website: z.string().trim().refine((v) => v === '' || /^https?:\/\/\S+$/.test(v), 'Website must start with http:// or https://'),
  email: z.string().trim().refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address'),
  phone: z.string().trim().refine((v) => v === '' || /^[+0-9()\-\s]{6,30}$/.test(v), 'Phone number format is invalid'),
  companySize: z.string().max(30).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
});
const blank = { name: '', industry: '', website: '', email: '', phone: '', companySize: '', city: '', country: '', description: '' };
const SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'].map((v) => ({ value: v, label: v + ' employees' }));

export default function CompaniesPage() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(params.get('q') || '');
  const debounced = useDebounce(search, 300);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const page = Number(params.get('page') || 0);
  const size = getDefaultPageSize();
  const { data: industries = [] } = useQuery({ queryKey: ['industries'], queryFn: companiesApi.industries });
  const industry = params.get('industry') || undefined;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['companies', { q: debounced, industry, page, size }],
    queryFn: () => companiesApi.list({ q: debounced || undefined, industry, page, size, sort: 'name,asc' }),
  });

  const setIndustry = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('industry', value); else next.delete('industry');
    next.delete('page');
    setParams(next, { replace: true });
  };
  const setPage = (p) => { const next = new URLSearchParams(params); next.set('page', String(p)); setParams(next, { replace: true }); };

  const save = useMutation({
    mutationFn: (payload) => (editing ? companiesApi.update(editing.id, payload) : companiesApi.create(payload)),
    onSuccess: () => { toast.success(editing ? 'Company updated' : 'Company created'); queryClient.invalidateQueries({ queryKey: ['companies'] }); queryClient.invalidateQueries({ queryKey: ['industries'] }); },
  });

  const rows = data?.data || [];
  const pg = data?.pagination;

  return (
    <>
      <PageHeader title="Companies" description="Organisations your customers and deals belong to."
        actions={<Button icon={Plus} onClick={() => { setEditing(null); setOpen(true); }}>New company</Button>} />
      <Card className="mb-4 p-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden="true" />
            <input type="search" aria-label="Search companies" placeholder="Search name or website" value={search} onChange={(e) => setSearch(e.target.value)} className="input-base pl-9" />
          </div>
          <Select aria-label="Filter by industry" placeholder="All industries" value={industry || ''} onChange={(e) => setIndustry(e.target.value)} options={industries} />
        </div>
      </Card>
      <Card className="overflow-hidden">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : rows.length === 0 ? (
          <EmptyState title="No companies found" description="Companies are created automatically when converting leads, or you can add one now." action={<Button icon={Plus} onClick={() => setOpen(true)}>New company</Button>} />
        ) : (
          <>
            <ul className="divide-y divide-border">
              {rows.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <Link to={`/companies/${c.id}`} className="font-medium text-text hover:text-primary">{c.name}</Link>
                    <p className="truncate text-xs text-muted">{[c.industry, c.city, c.country].filter(Boolean).join(' · ') || 'No details yet'}</p>
                  </div>
                  <button type="button" aria-label={`Edit ${c.name}`} className="rounded p-1.5 text-muted hover:bg-bg hover:text-text"
                    onClick={() => { setEditing(c); setOpen(true); }}><Pencil className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
            <Pagination page={pg.page} totalPages={pg.totalPages} totalElements={pg.totalElements} size={pg.size} onPageChange={setPage} />
          </>
        )}
      </Card>
      <CompanyForm open={open} company={editing} onClose={() => setOpen(false)}
        onSave={(p) => save.mutateAsync(p)} />
    </>
  );
}

function CompanyForm({ open, company, onClose, onSave }) {
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: blank });
  useEffect(() => {
    if (!open) return;
    reset(company ? { name: company.name || '', industry: company.industry || '', website: company.website || '', email: company.email || '',
      phone: company.phone || '', companySize: company.companySize || '', city: company.city || '', country: company.country || '', description: company.description || '' } : blank);
  }, [open, company, reset]);

  const submit = async (values) => {
    try {
      await onSave(toPayload(values));
      onClose();
    } catch (err) {
      if (!applyServerErrors(setError, err, Object.keys(schema.shape))) setError('root', { message: err.message });
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={company ? 'Edit company' : 'New company'}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="company-form" loading={isSubmitting}>{company ? 'Save changes' : 'Create company'}</Button>
      </>}>
      <form id="company-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
        <FormError message={errors.root?.message} />
        <div className="sm:col-span-2"><Input label="Company name" error={errors.name?.message} autoFocus {...register('name')} /></div>
        <Input label="Industry" error={errors.industry?.message} {...register('industry')} />
        <Select label="Company size" placeholder="Not specified" options={SIZES} {...register('companySize')} />
        <Input label="Website" placeholder="https://example.com" error={errors.website?.message} {...register('website')} />
        <Input label="Email" error={errors.email?.message} {...register('email')} />
        <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
        <Input label="City" {...register('city')} />
        <Input label="Country" {...register('country')} />
        <div className="sm:col-span-2"><label className="block text-sm font-medium text-text" htmlFor="company-desc">Description</label>
          <textarea id="company-desc" rows={3} className="input-base mt-1.5" {...register('description')} /></div>
      </form>
    </Modal>
  );
}
