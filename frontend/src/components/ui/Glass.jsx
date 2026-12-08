import { cx } from '../../utils/format.js';

/** Translucent panel for premium widgets. Pass your own padding class (e.g. p-0) to override the default. */
export default function Glass({ className = '', children, ...props }) {
  const hasPadding = /(^|\s)p-\d|(^|\s)p-px(\s|$)/.test(className);
  return (
    <div className={cx('rounded-2xl border border-border bg-surface/60 shadow-sm backdrop-blur-xl', !hasPadding && 'p-5', className)} {...props}>
      {children}
    </div>
  );
}
