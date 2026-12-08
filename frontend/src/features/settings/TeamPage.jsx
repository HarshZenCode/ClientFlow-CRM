import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, KeyRound } from 'lucide-react';
import { usersApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import { Avatar, Button, Card, ConfirmDialog, EmptyState, ErrorState, FormError, Input, LoadingRows, Modal, PageHeader, Pagination, Select, StatusBadge } from '../../components/ui/index.jsx';
import { applyServerErrors, toPayload } from '../../utils/form.js';

const schema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(255),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(['SALES_REP', 'ADMIN']),
  initialPassword: z.string().min(10, 'Use at least 10 characters').max(72),
});

export default function TeamPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [temp, setTemp] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['users', { q: debounced, page }],
    queryFn: () => usersApi.list({ q: debounced || undefined, page, size: 10 }),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['users'] });

  const update = useMutation({
    mutationFn: ({ id, body }) => usersApi.update(id, body),
    onSuccess: () => { toast.success('User updated'); setConfirmToggle(null); refresh(); },
    onError: (err) => { toast.error(normalizeError(err).message); setConfirmToggle(null); },
  });
  const reset = useMutation({
    mutationFn: (id) => usersApi.resetPassword(id),
    onSuccess: (res) => { setTemp(res); refresh(); },
    onError: (err) => toast.error(normalizeError(err).message),
  });

  const rows = data?.data || [];
  const pg = data?.pagination;

  return (
    <>
      <PageHeader title="Team Members" description="Create sales representatives, change roles and manage access."
        actions={<Button icon={Plus} onClick={() => setCreateOpen(true)}>Add member</Button>} />
      <Card className="mb-4 p-3">
        <input type="search" aria-label="Search team" placeholder="Search name or email" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }} className="input-base max-w-md" />
      </Card>
      <Card className="overflow-hidden">
        {isLoading ? <LoadingRows /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : rows.length === 0 ? (
          <EmptyState title="No team members found" action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>Add member</Button>} />
        ) : (
          <>
            <ul className="divide-y divide-border">
              {rows.map((u) => {
                const self = u.id === user?.id;
                return (
                  <li key={u.id} className="flex flex-wrap items-center gap-3 p-4">
                    <Avatar name={u.fullName} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-text">{u.fullName} {self && <span className="text-xs text-muted">(you)</span>}</p>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                    </div>
                    <Select aria-label={`Role for ${u.fullName}`} className="w-40" value={u.role} disabled={self}
                      onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value } })}
                      options={[{ value: 'SALES_REP', label: 'Sales Rep' }, { value: 'ADMIN', label: 'Administrator' }]} />
                    <StatusBadge value={u.active ? 'ACTIVE' : 'INACTIVE'} tone={u.active ? 'success' : 'neutral'} />
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" disabled={self} onClick={() => setConfirmToggle(u)}>{u.active ? 'Deactivate' : 'Activate'}</Button>
                      <Button size="sm" variant="ghost" icon={KeyRound} onClick={() => reset.mutate(u.id)}>Reset password</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination page={pg.page} totalPages={pg.totalPages} totalElements={pg.totalElements} size={pg.size} onPageChange={setPage} />
          </>
        )}
      </Card>

      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)}
        onSaved={async (payload) => { await usersApi.create(payload); toast.success('Team member added'); refresh(); }} />

      <ConfirmDialog open={!!confirmToggle} danger={confirmToggle?.active} loading={update.isPending}
        title={confirmToggle?.active ? 'Deactivate this user?' : 'Activate this user?'}
        confirmLabel={confirmToggle?.active ? 'Deactivate' : 'Activate'}
        message={confirmToggle?.active ? 'They will be signed out immediately and cannot sign in until reactivated. Their records are kept.' : 'They will be able to sign in again.'}
        onClose={() => setConfirmToggle(null)}
        onConfirm={() => update.mutate({ id: confirmToggle.id, body: { active: !confirmToggle.active } })} />

      <Modal open={!!temp} onClose={() => setTemp(null)} title="Temporary password" description="Share this with the user securely. It will not be shown again."
        footer={<Button onClick={() => setTemp(null)}>Done</Button>}>
        <p className="rounded-md bg-bg p-3 font-mono text-sm text-text" data-testid="temp-password">{temp?.temporaryPassword}</p>
        <p className="mt-3 text-xs text-muted">{temp?.note}</p>
      </Modal>
    </>
  );
}

function CreateUserDialog({ open, onClose, onSaved }) {
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', phone: '', role: 'SALES_REP', initialPassword: '' },
  });
  const submit = async (values) => {
    try {
      await onSaved(toPayload(values));
      reset();
      onClose();
    } catch (err) {
      if (!applyServerErrors(setError, err, Object.keys(schema.shape))) setError('root', { message: err.message });
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Add team member" description="Set a starting password and share it securely; the user can change it in Settings."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="user-form" loading={isSubmitting}>Add member</Button>
      </>}>
      <form id="user-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
        <FormError message={errors.root?.message} />
        <div className="sm:col-span-2"><Input label="Full name" error={errors.fullName?.message} {...register('fullName')} /></div>
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
        <Select label="Role" options={[{ value: 'SALES_REP', label: 'Sales Rep' }, { value: 'ADMIN', label: 'Administrator' }]} {...register('role')} />
        <Input label="Starting password" type="password" autoComplete="new-password" error={errors.initialPassword?.message} {...register('initialPassword')} />
      </form>
    </Modal>
  );
}
