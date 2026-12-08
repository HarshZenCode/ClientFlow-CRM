import { forwardRef, useEffect, useId, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Loader2, Inbox } from 'lucide-react';
import { cx, humanize, initials } from '../../utils/format.js';

const BUTTON_VARIANTS = {
  primary: 'bg-primary text-ink hover:bg-primary-hover disabled:bg-primary/60',
  secondary: 'border border-border bg-surface text-text hover:bg-bg',
  ghost: 'text-muted hover:bg-bg hover:text-text',
  danger: 'bg-danger text-white hover:opacity-90 disabled:opacity-60',
};

export function Button({ variant = 'primary', size = 'md', className, loading, icon: Icon, children, type = 'button', ...props }) {
  const sizes = size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-sm';
  return (
    <button
      type={type}
      disabled={loading || props.disabled}
      className={cx('inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150 disabled:cursor-not-allowed', BUTTON_VARIANTS[variant], sizes, className)}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-text">{label}</label>
      {children}
      {error ? <p role="alert" className="text-xs text-danger">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, className, ...props }, ref) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={props.id || id}>
      <input ref={ref} id={props.id || id} className={cx('input-base', error && 'border-danger', className)} aria-invalid={!!error} {...props} />
    </Field>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, options = [], placeholder, className, children, ...props }, ref) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={props.id || id}>
      <select ref={ref} id={props.id || id} className={cx('input-base pr-8', error && 'border-danger', className)} aria-invalid={!!error} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? humanize(o)}</option>
        ))}
        {children}
      </select>
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, className, ...props }, ref) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={props.id || id}>
      <textarea ref={ref} id={props.id || id} rows={3} className={cx('input-base', error && 'border-danger', className)} aria-invalid={!!error} {...props} />
    </Field>
  );
});

const TONES = {
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-primary/10 text-primary',
  neutral: 'bg-border/60 text-muted',
};

const STATUS_TONE = {
  NEW: 'info', CONTACTED: 'neutral', QUALIFIED: 'success', UNQUALIFIED: 'warning', CONVERTED: 'success', LOST: 'danger',
  ACTIVE: 'success', INACTIVE: 'neutral', PROSPECT: 'info',
  NEW_OPPORTUNITY: 'info', QUALIFICATION: 'info', PROPOSAL: 'warning', NEGOTIATION: 'warning', WON: 'success',
  PENDING: 'neutral', IN_PROGRESS: 'info', COMPLETED: 'success', CANCELLED: 'neutral',
  LOW: 'neutral', MEDIUM: 'info', HIGH: 'danger',
  ADMIN: 'info', SALES_REP: 'neutral',
};

/** Status is always shown as text, never by colour alone. */
export function StatusBadge({ value, tone }) {
  if (!value) return null;
  return (
    <span className={cx('inline-flex items-center rounded px-2 py-0.5 text-xs font-medium', TONES[tone || STATUS_TONE[value] || 'neutral'])}>
      {humanize(value)}
    </span>
  );
}

export function Avatar({ name, size = 'sm' }) {
  return (
    <span aria-hidden="true" className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary', size === 'sm' ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm')}>
      {initials(name)}
    </span>
  );
}

export function Card({ className, children, ...props }) {
  return <div className={cx('card', className)} {...props}>{children}</div>;
}

export function PageHeader({ title, description, actions, breadcrumbs }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {breadcrumbs && <nav aria-label="Breadcrumb" className="mb-1 text-xs text-muted">{breadcrumbs}</nav>}
        <h1 className="truncate text-xl font-semibold tracking-tight text-text sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function MetricCard({ label, value, hint }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-text">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const previous = document.activeElement;
    const focusable = ref.current?.querySelector('input, select, textarea, button');
    focusable?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId}
        className={cx('relative flex max-h-[92vh] w-full flex-col rounded-t-xl border border-border bg-surface shadow-xl sm:rounded-lg', widths[size])}>
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-text">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded p-1 text-muted hover:bg-bg hover:text-text">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onClose, loading, danger }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </>}>
      <p className="text-sm text-muted">{message}</p>
    </Modal>
  );
}

export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cx('animate-pulse rounded bg-border/70', className)} />;
}

export function LoadingRows({ rows = 5 }) {
  return (
    <div className="space-y-3 p-4" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <Inbox className="mb-3 h-8 w-8 text-muted" aria-hidden="true" />
      <p className="text-sm font-medium text-text">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <p className="text-sm text-danger">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Pagination({ page, totalPages, totalElements, size, onPageChange }) {
  if (!totalElements) return null;
  return (
    <div className="flex flex-col gap-2 border-t border-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted">{totalElements} record{totalElements === 1 ? '' : 's'} · page {page + 1} of {Math.max(totalPages, 1)} · {size} per page</span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" icon={ChevronLeft} disabled={page <= 0} onClick={() => onPageChange(page - 1)} aria-label="Previous page">Previous</Button>
        <Button variant="secondary" size="sm" disabled={page + 1 >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
          Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button key={t.value} role="tab" type="button" aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx('whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
            value === t.value ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text')}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Checkbox({ label, ...props }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm text-text">
      <input id={id} type="checkbox" className="h-4 w-4 rounded border-border text-primary focus:ring-primary" {...props} />
      {label}
    </label>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{message}</p>;
}
