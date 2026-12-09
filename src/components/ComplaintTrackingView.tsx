import {
  ChevronRight,
  Search,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
} from '../types';
import { formatDateTime } from '../utils/formatters';
import { ComplaintStatusIndicator, PriorityIndicator } from './StatusText';

interface ComplaintTrackingViewProps {
  complaints: Complaint[];
  selectedComplaintId: string | null;
  initialSearch?: string;
  onSelectComplaint: (id: string | null) => void;
  onUpvote: (id: string) => void;
  onAddComment: (
    id: string,
    actor: string,
    role: 'Student' | 'Admin',
    message: string
  ) => void;
  onNavigateReport: () => void;
}

const STATUS_TABS: Array<'All' | ComplaintStatus> = [
  'All',
  'Submitted',
  'In Progress',
  'Resolved',
];

const CATEGORIES: Array<'All' | ComplaintCategory> = [
  'All',
  'Washroom Cleanliness',
  'Drinking Water & Supply',
  'Bus Timing',
  'Classroom Issues',
  'Electricity',
  'Other Facilities',
];

export function ComplaintTrackingView({
  complaints,
  selectedComplaintId,
  initialSearch,
  onSelectComplaint,
  onUpvote,
  onAddComment,
  onNavigateReport,
}: ComplaintTrackingViewProps) {
  const [search, setSearch] = useState(initialSearch ?? '');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ComplaintCategory>('All');
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  useEffect(() => {
    setCommentText('');
  }, [selectedComplaintId]);

  const counts = useMemo(
    () => ({
      All: complaints.length,
      Submitted: complaints.filter((c) => c.status === 'Submitted').length,
      'In Progress': complaints.filter((c) => c.status === 'In Progress').length,
      Resolved: complaints.filter((c) => c.status === 'Resolved').length,
    }),
    [complaints]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.building.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, statusFilter, categoryFilter]);

  const activeTicket = useMemo(
    () => complaints.find((c) => c.id === selectedComplaintId) ?? null,
    [complaints, selectedComplaintId]
  );

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !commentText.trim()) return;
    onAddComment(
      activeTicket.id,
      activeTicket.reporterName,
      'Student',
      commentText
    );
    setCommentText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Complaint Tracking</h2>
          <p className="text-sm text-slate-600">
            Monitor submitted tickets, active maintenance work, and verified resolutions.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateReport}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          New Complaint
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Status Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}{' '}
                  <span className="font-mono tabular-nums text-slate-400 ml-1">
                    {counts[tab]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, building, or issue..."
                className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'All' | ComplaintCategory)
              }
              className="px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Complaint List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            No matching complaints found
          </p>
          <p className="text-sm text-slate-500">
            Try clearing your search query or switching the status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
              setCategoryFilter('All');
            }}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {filtered.map((ticket) => (
            <div
              key={ticket.id}
              className="p-4 sm:p-5 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <button
                type="button"
                onClick={() => onSelectComplaint(ticket.id)}
                className="flex-1 text-left min-w-0 space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">
                    {ticket.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ticket.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ticket.building} ({ticket.location})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDateTime(ticket.updatedAt)}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-semibold text-slate-900">
                  {ticket.title}
                </p>

                <p className="text-xs sm:text-sm text-slate-600 line-clamp-1">
                  {ticket.description}
                </p>
              </button>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                <PriorityIndicator priority={ticket.priority} />
                <ComplaintStatusIndicator status={ticket.status} />

                <button
                  type="button"
                  onClick={() => onUpvote(ticket.id)}
                  aria-label={`Support ticket ${ticket.id}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    ticket.upvotedByMe
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">{ticket.upvotes}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectComplaint(ticket.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  Details
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ticket Detail Modal */}
      {activeTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-800">
                    {activeTicket.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTicket.category}</span>
                  <span aria-hidden="true">·</span>
                  <ComplaintStatusIndicator status={activeTicket.status} />
                </div>
                <h3
                  id="ticket-modal-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {activeTicket.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectComplaint(null)}
                aria-label="Close ticket details"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-slate-200 text-xs">
                <div>
                  <p className="text-slate-500">Building</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {activeTicket.building}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Location</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {activeTicket.location}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Reporter</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {activeTicket.reporterName} ({activeTicket.reporterRoll})
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Assigned Team</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {activeTicket.assignedTo ?? 'Pending Assignment'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Description</p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeTicket.description}
                </p>
                {activeTicket.attachmentDataUrl && (
                  <img
                    src={activeTicket.attachmentDataUrl}
                    alt="Complaint attachment"
                    className="mt-3 max-h-56 rounded-lg border border-slate-200 object-cover"
                  />
                )}
              </div>

              {/* Resolution Progress Bar */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  Resolution Progress
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['Submitted', 'In Progress', 'Resolved'] as ComplaintStatus[]).map(
                    (step, idx) => {
                      const activeStep =
                        activeTicket.status === 'Resolved'
                          ? 2
                          : activeTicket.status === 'In Progress'
                          ? 1
                          : 0;
                      const reached = idx <= activeStep;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              reached ? 'bg-blue-600' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`text-xs font-medium ${
                              reached ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Timeline History */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500">Activity Timeline</p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {activeTicket.timeline.map((entry) => (
                    <div key={entry.id} className="p-3.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-900">
                          {entry.actor} ·{' '}
                          <span className="text-slate-500 font-normal">
                            {entry.role}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{entry.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Student Follow-up Comment */}
              <form onSubmit={handleCommentSubmit} className="space-y-2">
                <label
                  htmlFor="ticket-followup"
                  className="block text-xs font-medium text-slate-700"
                >
                  Add Follow-Up Note
                </label>
                <div className="flex gap-2">
                  <input
                    id="ticket-followup"
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Provide additional room context or status feedback..."
                    className="flex-1 px-3 py-2 text-sm text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Post Note
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
