import { formatDate, humanize } from '../../utils/format.js';

export const STAGE_LABEL = {
  NEW: 'New', ASSIGNED: 'Assigned', CONNECTED: 'Connected', NOT_CONNECTED: 'Not connected',
  CONVERTED: 'Converted', LOST: 'Lost', UNQUALIFIED: 'Unqualified',
};

const STAGE_CLASS = {
  NEW: 'bg-frost-3/20 text-frost-2',
  ASSIGNED: 'bg-aurora-purple/20 text-aurora-purple',
  CONNECTED: 'bg-primary/20 text-primary',
  NOT_CONNECTED: 'bg-aurora-red/20 text-aurora-red',
  CONVERTED: 'bg-primary/30 text-primary',
  LOST: 'bg-border text-muted',
  UNQUALIFIED: 'bg-aurora-yellow/20 text-aurora-yellow',
};

export function StageBadge({ stage }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${STAGE_CLASS[stage] || 'bg-border text-muted'}`}>
      {STAGE_LABEL[stage] || humanize(stage)}
    </span>
  );
}

export const CHART = {
  green: '#A3BE8C', frost: '#88C0D0', frostDeep: '#81A1C1', purple: '#B48EAD',
  red: '#BF616A', yellow: '#EBCB8B', grid: '#434C5E', text: '#D8DEE9',
};

export const PIE_COLORS = [CHART.green, CHART.frost, CHART.purple, CHART.red, CHART.yellow, CHART.frostDeep, '#4C566A'];

export const tooltipStyle = {
  background: '#3B4252', border: '1px solid #434C5E', borderRadius: 12, color: '#ECEFF4', fontSize: 12,
};

export const monthLabel = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });

export function timeAgo(iso) {
  if (!iso) return '—';
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDate(iso);
}
