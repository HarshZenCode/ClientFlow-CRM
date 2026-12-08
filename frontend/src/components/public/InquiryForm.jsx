import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { publicApi } from '../../api/services.js';
import { Button, FormError, Input, Modal, Select, Textarea } from '../ui/index.jsx';
import { applyServerErrors, toPayload } from '../../utils/form.js';

export const ENQUIRY_TOPICS = [
  { value: 'DEMO', label: 'Request a demo' },
  { value: 'SALES', label: 'Buying ClientFlow CRM' },
  { value: 'PRICING', label: 'Pricing' },
  { value: 'SUPPORT', label: 'Existing account support' },
  { value: 'PARTNERSHIP', label: 'Partnership' },
  { value: 'OTHER', label: 'Something else' },
];

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Enter a valid email address').max(255),
  phone: z.string().trim().refine((v) => v === '' || /^[+0-9()\-\s]{6,30}$/.test(v), 'Phone number format is invalid'),
  company: z.string().trim().max(160),
  topic: z.string().min(1, 'Choose a topic'),
  message: z.string().trim().min(10, 'Please write at least 10 characters').max(2000),
  website: z.string().optional(), // honeypot: must stay empty
});

/** Public enquiry form. Submitted enquiries appear in the admin console and update the live statistics. */
export default function InquiryForm({ onDone }) {
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', company: '', topic: 'DEMO', message: '', website: '' },
  });

  const submit = async (values) => {
    try {
      await publicApi.submitInquiry(toPayload(values));
      toast.success('Thank you! Our team will contact you shortly.');
      reset();
      onDone?.();
    } catch (err) {
      if (!applyServerErrors(setError, err, Object.keys(schema.shape))) toast.error(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2" aria-label="Send an enquiry">
      <FormError message={errors.root?.message} />
      <div className="hidden" aria-hidden="true">
        <label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label>
      </div>
      <Input label="Full name" error={errors.name?.message} autoComplete="name" {...register('name')} />
      <Input label="Work email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <Input label="Phone (optional)" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
      <Input label="Company (optional)" autoComplete="organization" error={errors.company?.message} {...register('company')} />
      <div className="sm:col-span-2">
        <Select label="What can we help with?" options={ENQUIRY_TOPICS} error={errors.topic?.message} {...register('topic')} />
      </div>
      <div className="sm:col-span-2">
        <Textarea label="Message" rows={4} error={errors.message?.message} {...register('message')} />
      </div>
      <div className="sm:col-span-2 flex justify-end">
        <Button type="submit" loading={isSubmitting}>Send enquiry</Button>
      </div>
    </form>
  );
}

export function InquiryModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} size="lg" title="Send us an enquiry" description="Tell us a little about you and what you need.">
      <InquiryForm onDone={onClose} />
    </Modal>
  );
}
