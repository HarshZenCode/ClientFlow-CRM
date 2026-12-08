import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { companiesApi, usersApi } from '../../api/services.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { Button, FormError, Input, Modal, Select } from '../../components/ui/index.jsx';
import { CUSTOMER_STATUSES, humanize } from '../../utils/format.js';
import { applyServerErrors, toPayload } from '../../utils/form.js';

const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.string().trim().max(255).refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address'),
  phone: z.string().trim().refine((v) => v === '' || /^[+0-9()\-\s]{6,30}$/.test(v), 'Phone number format is invalid'),
  jobTitle: z.string().max(120).optional(),
  companyId: z.string().optional(),
  status: z.string(),
  assignedToId: z.string().optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  notes: z.string().max(4000).optional(),
});

const blank = { firstName: '', lastName: '', email: '', phone: '', jobTitle: '', companyId: '', status: 'ACTIVE', assignedToId: '', city: '', state: '', country: '', notes: '' };

export default function CustomerForm({ open, onClose, customer, onSave }) {
  const { isAdmin } = useAuth();
  const { data: companies = [] } = useQuery({ queryKey: ['company-options'], queryFn: () => companiesApi.list({ size: 100, sort: 'name,asc' }), enabled: open, select: (r) => r.data });
  const { data: people = [] } = useQuery({ queryKey: ['user-options'], queryFn: usersApi.options, enabled: open && isAdmin });
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: blank });

  useEffect(() => {
    if (!open) return;
    reset(customer ? {
      firstName: customer.firstName || '', lastName: customer.lastName || '', email: customer.email || '',
      phone: customer.phone || '', jobTitle: customer.jobTitle || '', companyId: customer.company?.id || '',
      status: customer.status || 'ACTIVE', assignedToId: customer.assignedTo?.id || '', city: customer.city || '',
      state: customer.state || '', country: customer.country || '', notes: customer.notes || '',
    } : blank);
  }, [open, customer, reset]);

  const submit = async (values) => {
    const payload = toPayload(values);
    if (!isAdmin) delete payload.assignedToId;
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      if (!applyServerErrors(setError, err, Object.keys(schema.shape))) setError('root', { message: err.message });
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={customer ? 'Edit customer' : 'New customer'}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="customer-form" loading={isSubmitting}>{customer ? 'Save changes' : 'Create customer'}</Button>
      </>}>
      <form id="customer-form" onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2">
        <FormError message={errors.root?.message} />
        <Input label="First name" error={errors.firstName?.message} autoFocus {...register('firstName')} />
        <Input label="Last name" error={errors.lastName?.message} {...register('lastName')} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
        <Input label="Job title" error={errors.jobTitle?.message} {...register('jobTitle')} />
        <Select label="Company" placeholder="No company" options={companies.map((c) => ({ value: c.id, label: c.name }))} {...register('companyId')} />
        <Select label="Status" options={CUSTOMER_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} {...register('status')} />
        {isAdmin && (
          <Select label="Account owner" placeholder="Unassigned" options={people.map((p) => ({ value: p.id, label: p.fullName }))} {...register('assignedToId')} />
        )}
        <Input label="City" {...register('city')} />
        <Input label="State" {...register('state')} />
        <Input label="Country" {...register('country')} />
        <div className="sm:col-span-2"><label className="block text-sm font-medium text-text" htmlFor="cust-notes">Notes</label>
          <textarea id="cust-notes" rows={3} className="input-base mt-1.5" {...register('notes')} /></div>
      </form>
    </Modal>
  );
}
