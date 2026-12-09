export function formatShortDate(isoOrDate: string): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getDueDaysLabel(dueDateStr: string): {
  label: string;
  urgent: boolean;
} {
  const today = new Date('2026-12-09T00:00:00');
  const due = new Date(`${dueDateStr}T00:00:00`);
  if (Number.isNaN(due.getTime())) {
    return { label: dueDateStr, urgent: false };
  }
  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) {
    return { label: `${Math.abs(diffDays)}d overdue`, urgent: true };
  }
  if (diffDays === 0) {
    return { label: 'Due today', urgent: true };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', urgent: true };
  }
  if (diffDays <= 3) {
    return { label: `Due in ${diffDays}d`, urgent: true };
  }
  return { label: `Due in ${diffDays}d`, urgent: false };
}
