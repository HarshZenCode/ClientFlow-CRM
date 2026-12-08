import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail } from 'lucide-react';
import { Button, Input, Select, Textarea } from '../../components/ui/index.jsx';
import { SITE } from '../../config/site.js';
import { IMAGES } from '../../config/images.js';

const schema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  topic: z.string().min(1, 'Choose a topic'),
  message: z.string().trim().min(10, 'Please write at least 10 characters').max(3000),
});

const TOPICS = [
  { value: 'sales', label: 'Sales question' },
  { value: 'support', label: 'Technical support' },
  { value: 'account', label: 'My account' },
  { value: 'privacy', label: 'Privacy or data request' },
  { value: 'other', label: 'Something else' },
];

export default function ContactPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', topic: 'sales', message: '' },
  });

  // No server endpoint exists for contact messages, so the form opens the visitor's email app.
  const onSubmit = (values) => {
    const subject = encodeURIComponent(`[${TOPICS.find((t) => t.value === values.topic)?.label}] ${values.name}`);
    const body = encodeURIComponent(`${values.message}\n\nFrom: ${values.name} <${values.email}>`);
    window.location.href = `mailto:${SITE.supportEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-16 sm:px-6 sm:pt-20">
        <h1 className="text-3xl font-semibold tracking-tight">Contact us</h1>
        <p className="mt-3 max-w-2xl text-base text-muted">Questions about the product, help with your account, or a privacy request. We read every message.</p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <img src={IMAGES.contactBanner} alt="A bright office with a conversation in progress" loading="lazy"
          className="h-44 w-full rounded-2xl border border-border object-cover sm:h-56" />
      </section>
      <section className="mx-auto grid max-w-6xl gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <div className="rounded-lg border border-border bg-surface p-5">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Support</h2>
            <p className="mt-1 text-sm text-muted">For account and technical help</p>
            <a className="mt-2 block text-sm font-medium text-primary hover:underline" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Sales</h2>
            <p className="mt-1 text-sm text-muted">For questions about using ClientFlow in your team</p>
            <a className="mt-2 block text-sm font-medium text-primary hover:underline" href={`mailto:${SITE.salesEmail}`}>{SITE.salesEmail}</a>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-6 lg:col-span-2">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2" aria-label="Contact form">
            <Input label="Your name" error={errors.name?.message} {...register('name')} />
            <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <div className="sm:col-span-2">
              <Select label="Topic" options={TOPICS} error={errors.topic?.message} {...register('topic')} />
            </div>
            <div className="sm:col-span-2">
              <Textarea label="Message" rows={5} error={errors.message?.message} {...register('message')} />
            </div>
            <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">Submitting opens your email app with your message ready to send.</p>
              <Button type="submit" loading={isSubmitting}>Open email to send</Button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
