import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  ComplaintPriority,
  ComplaintStatus,
  SuggestionStatus,
} from '../types';

export function ComplaintStatusIndicator({
  status,
}: {
  status: ComplaintStatus;
}) {
  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Resolved
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
        <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
      <Inbox className="w-3.5 h-3.5 text-blue-600 shrink-0" />
      Submitted
    </span>
  );
}

export function PriorityIndicator({
  priority,
}: {
  priority: ComplaintPriority;
}) {
  if (priority === 'Urgent') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
        Urgent
      </span>
    );
  }
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
        High Priority
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
        Medium
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
      Low
    </span>
  );
}

export function SuggestionStatusIndicator({
  status,
}: {
  status: SuggestionStatus;
}) {
  if (status === 'Implemented') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Implemented
      </span>
    );
  }
  if (status === 'Planned') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
        <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        Planned
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      Under Review
    </span>
  );
}
