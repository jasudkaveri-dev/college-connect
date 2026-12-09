import {
  CheckCircle2,
  ClipboardList,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  NavView,
} from '../types';
import { formatDateTime } from '../utils/formatters';
import { ComplaintStatusIndicator, PriorityIndicator } from './StatusText';

interface AdminDashboardViewProps {
  complaints: Complaint[];
  onUpdateStatus: (
    id: string,
    status: ComplaintStatus,
    adminNote: string,
    assignedTo?: string,
    priority?: ComplaintPriority
  ) => void;
  onDeleteComplaint: (id: string) => void;
  onNavigate: (view: NavView) => void;
}

export function AdminDashboardView({
  complaints,
  onUpdateStatus,
  onDeleteComplaint,
  onNavigate,
}: AdminDashboardViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ComplaintCategory>('All');
  const [managingId, setManagingId] = useState<string | null>(null);

  // Modal edit fields
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('In Progress');
  const [editPriority, setEditPriority] = useState<ComplaintPriority>('Medium');
  const [editAssignedTo, setEditAssignedTo] = useState('');
  const [editNote, setEditNote] = useState('');

  const stats = useMemo(() => {
    const total = complaints.length;
    const submitted = complaints.filter((c) => c.status === 'Submitted').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const urgentOpen = complaints.filter(
      (c) => c.status !== 'Resolved' && (c.priority === 'Urgent' || c.priority === 'High')
    ).length;
    return { total, submitted, inProgress, resolved, urgentOpen };
  }, [complaints]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of complaints) {
      map[c.category] = (map[c.category] ?? 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter)
        return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.reporterName.toLowerCase().includes(q) ||
        item.building.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, statusFilter, categoryFilter]);

  const managingTicket = useMemo(
    () => complaints.find((c) => c.id === managingId) ?? null,
    [complaints, managingId]
  );

  const openManageModal = (ticket: Complaint) => {
    setManagingId(ticket.id);
    setEditStatus(ticket.status);
    setEditPriority(ticket.priority);
    setEditAssignedTo(ticket.assignedTo ?? 'Campus Maintenance Team');
    setEditNote('');
  };

  const handleSaveTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingTicket) return;
    onUpdateStatus(
      managingTicket.id,
      editStatus,
      editNote,
      editAssignedTo.trim(),
      editPriority
    );
    setManagingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Admin Operations Console
          </h2>
          <p className="text-sm text-slate-600">
            Triage student complaints, assign maintenance teams, and publish official campus updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            Manage Notices
          </button>
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            Manage Events
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assignments')}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            Manage Labs
          </button>
        </div>
      </div>

      {/* Admin Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">New Submissions</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {stats.submitted}
          </p>
          <p className="text-xs text-slate-500 mt-1">Awaiting assignment</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">In Progress</p>
          <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums mt-2">
            {stats.inProgress}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active field work</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Resolved Tickets</p>
          <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-2">
            {stats.resolved}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.total > 0
              ? `${Math.round((stats.resolved / stats.total) * 100)}% completion rate`
              : '0% completion rate'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">High / Urgent Open</p>
          <p className="text-2xl font-bold text-red-700 font-mono tabular-nums mt-2">
            {stats.urgentOpen}
          </p>
          <p className="text-xs text-slate-500 mt-1">Requires priority action</p>
        </div>
      </div>

      {/* Category Distribution Breakdown */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Tickets by Category
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3">
          {categoryCounts.map(([cat, count]) => {
            const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{cat}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-800 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['All', 'Submitted', 'In Progress', 'Resolved'] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, student, building..."
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter complaints by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'All' | ComplaintCategory)
            }
            className="px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Categories</option>
            <option value="Washroom Cleanliness">Washroom Cleanliness</option>
            <option value="Drinking Water & Supply">Drinking Water & Supply</option>
            <option value="Bus Timing">Bus Timing</option>
            <option value="Classroom Issues">Classroom Issues</option>
            <option value="Electricity">Electricity</option>
            <option value="Other Facilities">Other Facilities</option>
          </select>
        </div>
      </div>

      {/* Complaint Management Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Ticket ID</th>
                <th className="py-3 px-4">Issue & Location</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Priority</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Updated</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No complaints match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {ticket.id}
                    </td>
                    <td className="py-3 px-4 min-w-[240px]">
                      <p className="font-medium text-slate-900 line-clamp-1">
                        {ticket.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ticket.building} · {ticket.location} · By {ticket.reporterName}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {ticket.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityIndicator priority={ticket.priority} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <ComplaintStatusIndicator status={ticket.status} />
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDateTime(ticket.updatedAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {ticket.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStatus(
                                ticket.id,
                                ticket.status === 'Submitted'
                                  ? 'In Progress'
                                  : 'Resolved',
                                ticket.status === 'Submitted'
                                  ? 'Ticket acknowledged and moved to active maintenance.'
                                  : 'Issue verified and marked resolved by Admin.',
                                ticket.assignedTo ?? 'Campus Maintenance Team'
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {ticket.status === 'Submitted'
                                ? 'Start Work'
                                : 'Resolve'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openManageModal(ticket)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteComplaint(ticket.id)}
                          aria-label={`Delete ticket ${ticket.id}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Ticket Modal */}
      {managingTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-ticket-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono font-semibold text-blue-600 flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5" />
                  {managingTicket.id} · {managingTicket.category}
                </p>
                <h3
                  id="manage-ticket-title"
                  className="text-base font-bold text-slate-900 mt-0.5"
                >
                  {managingTicket.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setManagingId(null)}
                aria-label="Close manage modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTicket} className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-1">
                <p>
                  <span className="font-medium text-slate-800">Location:</span>{' '}
                  {managingTicket.building} · {managingTicket.location}
                </p>
                <p>{managingTicket.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Update Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as ComplaintStatus)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Submitted">Submitted</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={editPriority}
                    onChange={(e) =>
                      setEditPriority(e.target.value as ComplaintPriority)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Maintenance / Dept Team
                </label>
                <input
                  type="text"
                  value={editAssignedTo}
                  onChange={(e) => setEditAssignedTo(e.target.value)}
                  placeholder="e.g., Sanitation Team #2, IT Support"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Official Action / Resolution Note
                </label>
                <textarea
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Enter technician dispatch details or resolution confirmation..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManagingId(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
