import { Menu, Plus } from 'lucide-react';
import type { NavView, UserRole } from '../types';

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: 'Student Dashboard',
  report: 'Report a Problem',
  tracking: 'Complaint Tracking',
  assignments: 'Assignments & Practicals',
  events: 'Events & Hackathons',
  notices: 'Notice Board',
  suggestions: 'Suggestions & Feedback',
  admin: 'Admin Operations Console',
};

interface HeaderBarProps {
  activeView: NavView;
  role: UserRole;
  onOpenMobileMenu: () => void;
  onNavigateReport: () => void;
}

export function HeaderBar({
  activeView,
  role,
  onOpenMobileMenu,
  onNavigateReport,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
            CampusDesk
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-slate-900 truncate">
            {VIEW_TITLES[activeView]}
          </h1>
          <span className="hidden md:inline text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
            {role === 'admin' ? 'Admin Mode' : 'Student Portal'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeView !== 'report' && (
          <button
            type="button"
            onClick={onNavigateReport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Report Problem</span>
          </button>
        )}
      </div>
    </header>
  );
}
