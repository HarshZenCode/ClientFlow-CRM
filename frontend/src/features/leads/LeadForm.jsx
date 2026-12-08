import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../../api/services.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { Button, FormError, Input, Modal, Select, Textarea } from '../../components/ui/index.jsx';
import { LEAD_SOURCES, PRIORITIES, humanize } from '../../utils/format.js';
import { applyServerErrors, toPayload } from '../../utils/form.js';

const optionalEmail = z.string().trim().max(255).refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address');
const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: optionalEmail,
  phone: z.string().trim().max(30).optional(),
  companyName: z.string().trim().max(160).optional(),
  jobTitle: z.string().trim().max(120).optional(),
  source: z.string(),
  priority: z.string(),
  estimatedValue: z.string().refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0), 'Enter a valid amount of 0 or more'),
  assignedToId: z.string().optional(),
  nextFollowUpDate: z.string().optional(),
  notes: z.string().max(4000).optional(),
});

export default function LeadForm({ open, onClose, lead, onSaved }) {
  const { isAdmin } = useAuth();
  const { data: people = [] } = useQuery({ queryKey: ['user-options'], queryFn: usersApi.options, enabled: open });
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: blank(),
  });

  useEffect(() => {
    if (open) reset(lead ? fromLead(lead) : blank());
  }, [open, lead, reset]);

  const submit = async (values) => {
    const payload = toPayload({ ...values, estimatedValue: values.estimatedValue }, ['estimatedValue']);
    // Ownership changes go through the dedicated assign endpoint (admin only), not the edit payload.
    delete payload.assignedToId;
    if (!isAdmin) delete payload.assignedToId;
    try {
      const saved = await onSaved(payload);
      return saved;
    } catch (err) {
      if (!applyServerErrors(setError, err, Object.keys(schema.shape))) setError('root', { message: err.message });
      throw err;
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={lead ? 'Edit lead' : 'New lead'}
      description="Required fields are first and last name. Duplicate emails are rejected."
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="lead-form" loading={isSubmitting}>{lead ? 'Save changes' : 'Create lead'}</Button>
      </>}>
      <form id="lead-form" onSubmit={handleSubmit((v) => submit(v).then(onClose).catch(() => {}))} noValidate className="grid gap-4 sm:grid-cols-2">
        <FormError message={errors.root?.message} />
        <Input label="First name" error={errors.firstName?.message} autoFocus {...register('firstName')} />
        <Input label="Last name" error={errors.lastName?.message} {...register('lastName')} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
        <Input label="Company" error={errors.companyName?.message} {...register('companyName')} />
        <Input label="Job title" error={errors.jobTitle?.message} {...register('jobTitle')} />
        <Select label="Source" options={LEAD_SOURCES} {...register('source')} />
        <Select label="Priority" options={PRIORITIES} {...register('priority')} />
        <Input label="Estimated value (INR)" inputMode="decimal" error={errors.estimatedValue?.message} {...register('estimatedValue')} />
        <Input label="Next follow-up" type="date" error={errors.nextFollowUpDate?.message} {...register('nextFollowUpDate')} />
        {isAdmin && (
          <Select label="Assigned to" placeholder="Unassigned" {...register('assignedToId')}>
            {people.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({humanize(p.role)})</option>)}
          </Select>
        )}
        <div className="sm:col-span-2">
          <Textarea label="Notes" error={errors.notes?.message} {...register('notes')} />
        </div>
      </form>
    </Modal>
  );
}

function blank() {
  return { firstName: '', lastName: '', email: '', phone: '', companyName: '', jobTitle: '', source: 'WEBSITE', priority: 'MEDIUM', estimatedValue: '', assignedToId: '', nextFollowUpDate: '', notes: '' };
}

function fromLead(l) {
  return {
    firstName: l.firstName || '', lastName: l.lastName || '', email: l.email || '', phone: l.phone || '',
    companyName: l.companyName || '', jobTitle: '', source: l.source || 'OTHER', priority: l.priority || 'MEDIUM',
    estimatedValue: l.estimatedValue ? String(l.estimatedValue) : '', assignedToId: l.assignedTo?.id || '',
    nextFollowUpDate: l.nextFollowUpDate || '', notes: '',
  };
}
