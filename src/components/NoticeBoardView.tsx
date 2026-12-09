import {
  Check,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Notice, UserRole } from '../types';
import { formatShortDate } from '../utils/formatters';

interface NoticeBoardViewProps {
  notices: Notice[];
  role: UserRole;
  onToggleRead: (id: string) => void;
  onTogglePin: (id: string) => void;
  onAddNotice: (payload: Omit<Notice, 'id' | 'publishedAt' | 'read'>) => void;
  onDeleteNotice: (id: string) => void;
}

const NOTICE_CATEGORIES = [
  'All',
  'Academic',
  'Exam Cell',
  'Transport',
  'Hostel',
  'Placement',
] as const;

export function NoticeBoardView({
  notices,
  role,
  onToggleRead,
  onTogglePin,
  onAddNotice,
  onDeleteNotice,
}: NoticeBoardViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] =
    useState<(typeof NOTICE_CATEGORIES)[number]>('All');
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Notice['category']>('Academic');
  const [issuedBy, setIssuedBy] = useState('Office of Student Affairs');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);

  const sortedAndFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices
      .filter((n) => {
        if (categoryFilter !== 'All' && n.category !== categoryFilter)
          return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.issuedBy.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notices, search, categoryFilter]);

  const activeNotice = useMemo(
    () => notices.find((n) => n.id === selectedNoticeId) ?? null,
    [notices, selectedNoticeId]
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !body.trim()) return;
    onAddNotice({
      title: title.trim(),
      category,
      issuedBy: issuedBy.trim() || 'Campus Administration',
      summary: summary.trim(),
      body: body.trim(),
      pinned,
    });
    setTitle('');
    setSummary('');
    setBody('');
    setPinned(false);
    setShowPublishModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Official Notice Board</h2>
          <p className="text-sm text-slate-600">
            Important announcements from Exam Cell, Transport, Hostel, and Academic departments.
          </p>
        </div>

        {role === 'admin' && (
          <button
            type="button"
            onClick={() => setShowPublishModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Publish Notice</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {NOTICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notices..."
            className="w-full lg:w-64 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Notices Feed */}
      {sortedAndFiltered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900">
            No notices match your search
          </p>
          <p className="text-sm text-slate-500">
            Clear your search or choose a different category.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {sortedAndFiltered.map((notice) => (
            <article
              key={notice.id}
              className={`p-5 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                notice.read ? 'bg-white' : 'bg-blue-50/25'
              }`}
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {notice.pinned && (
                    <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                      <Pin className="w-3.5 h-3.5" />
                      Pinned
                    </span>
                  )}
                  {notice.pinned && <span aria-hidden="true">·</span>}
                  <span className="font-medium text-slate-700">{notice.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{notice.issuedBy}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatShortDate(notice.publishedAt)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedNoticeId(notice.id);
                    if (!notice.read) onToggleRead(notice.id);
                  }}
                  className="text-left block text-base font-semibold text-slate-900 hover:text-blue-700 transition-colors"
                >
                  {notice.title}
                </button>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {notice.summary}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNoticeId(notice.id);
                    if (!notice.read) onToggleRead(notice.id);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  Read Full Notice
                </button>

                <button
                  type="button"
                  onClick={() => onToggleRead(notice.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    notice.read
                      ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{notice.read ? 'Read' : 'Mark Read'}</span>
                </button>

                {role === 'admin' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onTogglePin(notice.id)}
                      aria-label={notice.pinned ? 'Unpin notice' : 'Pin notice'}
                      className={`p-1.5 rounded-lg border ${
                        notice.pinned
                          ? 'text-blue-700 bg-blue-50 border-blue-200'
                          : 'text-slate-400 border-slate-200 hover:text-slate-700'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNotice(notice.id)}
                      aria-label={`Delete ${notice.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Full Notice Reader Modal */}
      {activeNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-reader-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-slate-500">
                  {activeNotice.category} · {activeNotice.issuedBy} ·{' '}
                  <span className="font-mono tabular-nums">
                    {formatShortDate(activeNotice.publishedAt)}
                  </span>
                </p>
                <h3
                  id="notice-reader-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {activeNotice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNoticeId(null)}
                aria-label="Close notice"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm font-medium text-slate-800">
                {activeNotice.summary}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {activeNotice.body}
              </p>
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedNoticeId(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Publish Notice Modal */}
      {showPublishModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-notice-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 id="publish-notice-title" className="text-base font-bold text-slate-900">
                Publish Official Notice
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notice Headline *
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Revised Library Hours for Semester Finals"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as Notice['category'])
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Exam Cell">Exam Cell</option>
                    <option value="Transport">Transport</option>
                    <option value="Hostel">Hostel</option>
                    <option value="Placement">Placement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Issued By
                  </label>
                  <input
                    type="text"
                    value={issuedBy}
                    onChange={(e) => setIssuedBy(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  One-Line Summary *
                </label>
                <input
                  required
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Brief takeaway shown on the notice board list..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Circular Content *
                </label>
                <textarea
                  required
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Complete notice instructions, dates, and guidelines..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Pin this notice to the top of the board</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Publish Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
