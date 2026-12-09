import { motion } from 'motion/react';
import {
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Lightbulb,
  Pin,
  Sparkles,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import type {
  AssignmentUpdate,
  CollegeEvent,
  Complaint,
  ComplaintCategory,
  NavView,
  Notice,
} from '../types';
import { formatShortDate, getDueDaysLabel } from '../utils/formatters';
import { Campus3DMap } from './Campus3DMap';
import { Hero3DScene } from './Hero3DScene';
import { ComplaintStatusIndicator, PriorityIndicator } from './StatusText';
import { Tilt3DCard } from './Tilt3DCard';

interface StudentDashboardProps {
  complaints: Complaint[];
  assignments: AssignmentUpdate[];
  events: CollegeEvent[];
  notices: Notice[];
  onNavigate: (view: NavView) => void;
  onQuickReportCategory: (category: ComplaintCategory) => void;
  onReportBuilding: (buildingName: string) => void;
  onInspectBuildingTickets: (buildingName: string) => void;
  onSelectComplaint: (id: string) => void;
  onToggleAssignment: (id: string) => void;
}

const QUICK_CATEGORIES: Array<{
  category: ComplaintCategory;
  hint: string;
  icon: typeof Wrench;
}> = [
  { category: 'Washroom Cleanliness', hint: 'Sanitation & drains', icon: Sparkles },
  { category: 'Drinking Water & Supply', hint: 'RO coolers & quality', icon: Droplets },
  { category: 'Bus Timing', hint: 'Routes & delays', icon: Truck },
  { category: 'Classroom Issues', hint: 'Projectors & seating', icon: Building2 },
  { category: 'Electricity', hint: 'Outages & lab sockets', icon: Zap },
  { category: 'Other Facilities', hint: 'Hostel, lights & racks', icon: Wrench },
];

export function StudentDashboard({
  complaints,
  assignments,
  events,
  notices,
  onNavigate,
  onQuickReportCategory,
  onReportBuilding,
  onInspectBuildingTickets,
  onSelectComplaint,
  onToggleAssignment,
}: StudentDashboardProps) {
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');
  const resolvedComplaints = complaints.filter((c) => c.status === 'Resolved');
  const pendingAssignments = assignments.filter((a) => !a.completed);
  const registeredEvents = events.filter((e) => e.isRegistered);
  const pinnedNotices = notices.filter((n) => n.pinned).slice(0, 2);
  const recentComplaints = complaints.slice(0, 4);
  const upcomingAssignments = pendingAssignments.slice(0, 3);

  const handleScrollToCampusMap = () => {
    const el = document.getElementById('campus-3d-map');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-8">
      {/* Interactive 3D Hero Section with Floating College Objects */}
      <Hero3DScene
        openComplaintsCount={openComplaints.length}
        pendingLabsCount={pendingAssignments.length}
        upcomingEventsCount={events.length}
        onNavigate={onNavigate}
        onScrollToCampusMap={handleScrollToCampusMap}
      />

      {/* 4-Column 3D Glassmorphism KPI Strip */}
      <motion.section
        aria-label="Campus summary metrics"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <Tilt3DCard asButton onClick={() => onNavigate('tracking')} className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Active Complaints</span>
            <ClipboardList className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {openComplaints.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {complaints.filter((c) => c.status === 'In Progress').length} in progress
          </p>
        </Tilt3DCard>

        <Tilt3DCard asButton onClick={() => onNavigate('tracking')} className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Resolved Issues</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {resolvedComplaints.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Verified campus fixes</p>
        </Tilt3DCard>

        <Tilt3DCard asButton onClick={() => onNavigate('assignments')} className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Pending Labs & Tasks</span>
            <BookOpen className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {pendingAssignments.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {assignments.filter((a) => a.completed).length} completed
          </p>
        </Tilt3DCard>

        <Tilt3DCard asButton onClick={() => onNavigate('events')} className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Events Joined</span>
            <CalendarDays className="w-4 h-4 text-slate-700" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {registeredEvents.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">{events.length} total upcoming</p>
        </Tilt3DCard>
      </motion.section>

      {/* Quick Issue Shortcuts with 3D Glass Tilt */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Quick Problem Report
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Open full form
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {QUICK_CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <Tilt3DCard
                key={item.category}
                asButton
                maxTilt={7}
                onClick={() => onQuickReportCategory(item.category)}
                className="p-4 group"
              >
                <Icon className="w-5 h-5 text-slate-600 group-hover:text-blue-600 transition-colors mb-2.5" />
                <p className="text-sm font-medium text-slate-900 leading-snug">
                  {item.category}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{item.hint}</p>
              </Tilt3DCard>
            );
          })}
        </div>
      </motion.section>

      {/* Animated 3D Campus Illustration */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Campus3DMap
          complaints={complaints}
          onReportBuilding={onReportBuilding}
          onInspectBuildingTickets={onInspectBuildingTickets}
        />
      </motion.div>

      {/* Main Two-Column Activity Workspace */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left: Recent Complaint Tracker */}
        <section className="lg:col-span-7 glass-3d-surface rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Recent Campus Tickets
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any ticket to inspect timeline progress
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </div>

          <div className="divide-y divide-slate-200/60">
            {recentComplaints.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => onSelectComplaint(ticket.id)}
                className="w-full text-left px-5 py-4 hover:bg-blue-50/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">
                      {ticket.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ticket.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ticket.building}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {ticket.title}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <PriorityIndicator priority={ticket.priority} />
                  <ComplaintStatusIndicator status={ticket.status} />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Right: Pinned Notices & Pending Labs */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pinned Notices */}
          <section className="glass-3d-surface rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Pin className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  Pinned Notices
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Notice board
              </button>
            </div>

            <div className="divide-y divide-slate-200/60">
              {pinnedNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => onNavigate('notices')}
                  className="w-full text-left px-5 py-4 hover:bg-blue-50/40 transition-colors space-y-1"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {notice.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatShortDate(notice.publishedAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {notice.title}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {notice.summary}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Upcoming Assignments */}
          <section className="glass-3d-surface rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
              <h3 className="text-base font-semibold text-slate-900">
                Upcoming Practicals & Tasks
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                All tasks
              </button>
            </div>

            {upcomingAssignments.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                All current assignments and practicals are completed.
              </div>
            ) : (
              <div className="divide-y divide-slate-200/60">
                {upcomingAssignments.map((task) => {
                  const due = getDueDaysLabel(task.dueDate);
                  return (
                    <div
                      key={task.id}
                      className="px-5 py-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700">
                            {task.courseCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              due.urgent ? 'text-amber-700 font-medium' : ''
                            }
                          >
                            {due.label}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500">{task.labRoom}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleAssignment(task.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        Mark Done
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Community Suggestion Callout */}
          <Tilt3DCard maxTilt={4} className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Have an idea to improve campus?
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Share suggestions and upvote student proposals.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('suggestions')}
                className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Suggest
              </button>
            </div>
          </Tilt3DCard>
        </div>
      </motion.div>
    </div>
  );
}
