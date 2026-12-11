import { clsx } from 'clsx';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-mist-50 text-ink border-mist',
  info: 'bg-navy/10 text-navy border-navy/20',
  success: 'bg-success-soft text-success border-success/25',
  warning: 'bg-warning-soft text-warning border-warning/25',
  danger: 'bg-danger-soft text-danger border-danger/25',
};

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  // Service request stages
  REQUESTED: 'neutral',
  QUOTED: 'warning',
  APPROVED: 'info',
  IN_PROGRESS: 'info',
  IN_REVIEW: 'warning',
  DELIVERED: 'success',
  CLOSED: 'success',
  CANCELLED: 'danger',
  // Quotes & Approvals & Payment Claims
  PENDING: 'warning',
  ACCEPTED: 'success',
  DECLINED: 'danger',
  CHANGES_REQUESTED: 'warning',
  CONFIRMED: 'success',
  REJECTED: 'danger',
  // Milestones & Tasks
  NOT_STARTED: 'neutral',
  TODO: 'neutral',
  DOING: 'info',
  REVIEW: 'warning',
  DONE: 'success',
  // Content
  IDEA: 'neutral',
  DRAFT: 'neutral',
  AWAITING_APPROVAL: 'warning',
  SCHEDULED: 'info',
  PUBLISHED: 'success',
  // Invoices
  ISSUED: 'warning',
  PAID: 'success',
  OVERDUE: 'danger',
  // Orders
  PLACED: 'neutral',
  PACKED: 'info',
  DISPATCHED: 'info',
  RETURNED: 'danger',
  // Suppliers / Accounts / Health
  ACTIVE: 'success',
  BACKUP: 'info',
  UNDER_NEGOTIATION: 'warning',
  DROPPED: 'danger',
  RESTRICTED: 'warning',
  BLOCKED: 'danger',
  ON_TRACK: 'success',
  NEEDS_ATTENTION: 'warning',
  AT_RISK: 'danger',
  OPEN: 'warning',
  RESOLVED: 'success',
  COMPLETED: 'success',
  PAUSED: 'neutral',
  PLANNED: 'neutral',
};

export function getToneForStatus(status: string): BadgeTone {
  return STATUS_TONE_MAP[status] ?? 'neutral';
}

export function StatusBadge({
  status,
  label,
  tone,
  className,
}: {
  status?: string;
  label?: string;
  tone?: BadgeTone;
  className?: string;
}) {
  const resolvedTone = tone ?? (status ? getToneForStatus(status) : 'neutral');
  const display =
    label ??
    (status
      ? status
          .toLowerCase()
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : '');

  return (
    <span
      className={clsx(
        'inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[resolvedTone],
        className,
      )}
    >
      {display}
    </span>
  );
}
