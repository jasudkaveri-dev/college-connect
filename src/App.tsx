import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AssignmentsView } from './components/AssignmentsView';
import { ComplaintTrackingView } from './components/ComplaintTrackingView';
import { EventsHackathonsView } from './components/EventsHackathonsView';
import { HeaderBar } from './components/HeaderBar';
import { NoticeBoardView } from './components/NoticeBoardView';
import { ReportProblemView } from './components/ReportProblemView';
import { Sidebar } from './components/Sidebar';
import { StudentDashboard } from './components/StudentDashboard';
import { SuggestionsView } from './components/SuggestionsView';
import { useCampusStore } from './store/useCampusStore';
import type { ComplaintCategory, NavView } from './types';

export default function App() {
  const store = useCampusStore();
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reportCategoryPreset, setReportCategoryPreset] =
    useState<ComplaintCategory | undefined>(undefined);
  const [reportBuildingPreset, setReportBuildingPreset] =
    useState<string | undefined>(undefined);
  const [trackingSearchPreset, setTrackingSearchPreset] =
    useState<string | undefined>(undefined);
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(
    null
  );

  const unreadNoticesCount = store.notices.filter((n) => !n.read).length;
  const openComplaintsCount = store.complaints.filter(
    (c) => c.status !== 'Resolved'
  ).length;

  const handleQuickReportCategory = (category: ComplaintCategory) => {
    setReportCategoryPreset(category);
    setReportBuildingPreset(undefined);
    setActiveView('report');
  };

  const handleReportBuilding = (buildingName: string) => {
    setReportCategoryPreset(undefined);
    setReportBuildingPreset(buildingName);
    setActiveView('report');
  };

  const handleInspectBuildingTickets = (buildingName: string) => {
    setSelectedComplaintId(null);
    setTrackingSearchPreset(buildingName);
    setActiveView('tracking');
  };

  const handleSelectComplaintFromDashboard = (id: string) => {
    setTrackingSearchPreset('');
    setSelectedComplaintId(id);
    setActiveView('tracking');
  };

  const handleSelectView = (view: NavView) => {
    if (view === 'admin') {
      store.setRole('admin');
    }
    if (view === 'tracking') {
      setTrackingSearchPreset('');
    }
    setActiveView(view);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        role={store.role}
        onChangeRole={store.setRole}
        onResetDemo={store.resetDemoData}
        unreadNoticesCount={unreadNoticesCount}
        openComplaintsCount={openComplaintsCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <HeaderBar
          activeView={activeView}
          role={store.role}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigateReport={() => {
            setReportCategoryPreset(undefined);
            setReportBuildingPreset(undefined);
            setActiveView('report');
          }}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'dashboard' && (
                <StudentDashboard
                  complaints={store.complaints}
                  assignments={store.assignments}
                  events={store.events}
                  notices={store.notices}
                  onNavigate={handleSelectView}
                  onQuickReportCategory={handleQuickReportCategory}
                  onReportBuilding={handleReportBuilding}
                  onInspectBuildingTickets={handleInspectBuildingTickets}
                  onSelectComplaint={handleSelectComplaintFromDashboard}
                  onToggleAssignment={store.toggleAssignmentSubmitted}
                />
              )}

              {activeView === 'report' && (
                <ReportProblemView
                  initialCategory={reportCategoryPreset}
                  initialBuilding={reportBuildingPreset}
                  onSubmitComplaint={store.submitComplaint}
                  onViewTracking={(ticketId) => {
                    setTrackingSearchPreset('');
                    if (ticketId) setSelectedComplaintId(ticketId);
                    setActiveView('tracking');
                  }}
                />
              )}

              {activeView === 'tracking' && (
                <ComplaintTrackingView
                  complaints={store.complaints}
                  selectedComplaintId={selectedComplaintId}
                  initialSearch={trackingSearchPreset}
                  onSelectComplaint={setSelectedComplaintId}
                  onUpvote={store.upvoteComplaint}
                  onAddComment={store.addComplaintComment}
                  onNavigateReport={() => {
                    setReportCategoryPreset(undefined);
                    setReportBuildingPreset(undefined);
                    setActiveView('report');
                  }}
                />
              )}

              {activeView === 'assignments' && (
                <AssignmentsView
                  assignments={store.assignments}
                  role={store.role}
                  onToggleSubmitted={store.toggleAssignmentSubmitted}
                  onAddAssignment={store.addAssignment}
                  onDeleteAssignment={store.deleteAssignment}
                />
              )}

              {activeView === 'events' && (
                <EventsHackathonsView
                  events={store.events}
                  role={store.role}
                  onToggleRegister={store.toggleEventRegistration}
                  onAddEvent={store.addEvent}
                />
              )}

              {activeView === 'notices' && (
                <NoticeBoardView
                  notices={store.notices}
                  role={store.role}
                  onToggleRead={store.toggleNoticeRead}
                  onTogglePin={store.toggleNoticePin}
                  onAddNotice={store.addNotice}
                  onDeleteNotice={store.deleteNotice}
                />
              )}

              {activeView === 'suggestions' && (
                <SuggestionsView
                  suggestions={store.suggestions}
                  role={store.role}
                  onSubmitSuggestion={store.submitSuggestion}
                  onUpvote={store.upvoteSuggestion}
                  onUpdateStatus={store.updateSuggestionStatus}
                />
              )}

              {activeView === 'admin' && (
                <AdminDashboardView
                  complaints={store.complaints}
                  onUpdateStatus={store.updateComplaintStatus}
                  onDeleteComplaint={store.deleteComplaint}
                  onNavigate={handleSelectView}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence>
          {store.toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-auto bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3 text-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.variant === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-blue-400 shrink-0" />
                )}
                <span className="truncate">{toast.title}</span>
              </div>
              <button
                type="button"
                onClick={() => store.dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
