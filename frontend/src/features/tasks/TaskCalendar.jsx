import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { tasksApi } from '../../api/services.js';
import { Button, Card, ErrorState, LoadingRows } from '../../components/ui/index.jsx';
import { cx } from '../../utils/format.js';

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Month grid of open and completed tasks by due date. Read-only; click through to the list to act. */
export default function TaskCalendar() {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const first = month;
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const offset = (first.getDay() + 6) % 7; // Monday-first grid

  const query = { dueFrom: iso(first), dueTo: iso(last), size: 100, sort: 'dueDate,asc' };
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['tasks', 'calendar', query],
    queryFn: () => tasksApi.list(query),
  });

  const byDay = useMemo(() => {
    const map = {};
    (data?.data || []).forEach((t) => {
      if (!t.dueDate) return;
      (map[t.dueDate] ||= []).push(t);
    });
    return map;
  }, [data]);

  const cells = [];
  for (let i = 0; i < offset; i += 1) cells.push(null);
  for (let d = 1; d <= last.getDate(); d += 1) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  while (cells.length % 7 !== 0) cells.push(null);

  const todayIso = iso(new Date());
  const label = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <Card className="overflow-hidden p-4">
      <div className="mb-4 flex items-center justify-between">
        <Button variant="secondary" size="sm" icon={ChevronLeft} aria-label="Previous month"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>Prev</Button>
        <h2 className="text-sm font-semibold text-text" aria-live="polite">{label}</h2>
        <Button variant="secondary" size="sm" aria-label="Next month"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
          Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      {isLoading ? <LoadingRows rows={4} /> : isError ? <ErrorState message={error.message} onRetry={refetch} /> : (
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-md border border-border bg-border text-xs">
          {WEEKDAYS.map((w) => <div key={w} className="bg-bg px-2 py-1.5 text-center font-medium text-muted">{w}</div>)}
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="min-h-20 bg-bg/60" />;
            const key = iso(day);
            const tasks = byDay[key] || [];
            return (
              <div key={key} className={cx('min-h-20 bg-surface p-1.5', key === todayIso && 'ring-1 ring-inset ring-primary')}>
                <p className={cx('mb-1 text-right font-medium', key === todayIso ? 'text-primary' : 'text-muted')}>{day.getDate()}</p>
                <ul className="space-y-1">
                  {tasks.slice(0, 3).map((t) => (
                    <li key={t.id} className={cx('truncate rounded px-1 py-0.5', t.overdue ? 'bg-danger/10 text-danger' : t.status === 'COMPLETED' ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary')}
                      title={`${t.title} (${t.status})`}>{t.title}</li>
                  ))}
                  {tasks.length > 3 && <li className="text-muted">+{tasks.length - 3} more</li>}
                </ul>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-xs text-muted">Red: overdue · Blue: open · Green: completed. Switch to List view to complete or edit tasks.</p>
    </Card>
  );
}
