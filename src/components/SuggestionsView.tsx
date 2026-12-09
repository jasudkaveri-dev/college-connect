import { ArrowUp, MessageSquarePlus, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { Suggestion, SuggestionStatus, UserRole } from '../types';
import { formatShortDate } from '../utils/formatters';
import { SuggestionStatusIndicator } from './StatusText';
import { Tilt3DCard } from './Tilt3DCard';

interface SuggestionsViewProps {
  suggestions: Suggestion[];
  role: UserRole;
  onSubmitSuggestion: (payload: {
    title: string;
    category: Suggestion['category'];
    description: string;
    author: string;
  }) => void;
  onUpvote: (id: string) => void;
  onUpdateStatus: (
    id: string,
    status: SuggestionStatus,
    adminNote?: string
  ) => void;
}

const CATEGORIES: Suggestion['category'][] = [
  'Infrastructure',
  'Academics',
  'Transport',
  'Hostel & Mess',
  'Digital Campus',
];

export function SuggestionsView({
  suggestions,
  role,
  onSubmitSuggestion,
  onUpvote,
  onUpdateStatus,
}: SuggestionsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | SuggestionStatus>('All');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Suggestion['category']>('Infrastructure');
  const [description, setDescription] = useState('');
  const [author, setAuthor] = useState('');
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...suggestions]
      .filter((s) => {
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.upvotes - a.upvotes);
  }, [suggestions, search, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    onSubmitSuggestion({
      title,
      category,
      description,
      author,
    });
    setTitle('');
    setDescription('');
    setAuthor('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Suggestions & Campus Feedback
          </h2>
          <p className="text-sm text-slate-600">
            Propose improvements, vote on student ideas, and track planned campus upgrades.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : 'Share Suggestion'}</span>
        </button>
      </div>

      {/* Expandable Submission Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900">
            Submit a Suggestion or Feedback
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Idea / Feedback Title *
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Add evening shuttle at 8:15 PM for library students"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Area
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Suggestion['category'])
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Details & Proposed Benefit *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why this helps students and how it can be implemented..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Your name & batch (optional — defaults to Anonymous)"
              className="w-full sm:w-80 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Post Suggestion
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['All', 'Under Review', 'Planned', 'Implemented'] as const).map(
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

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suggestions..."
            className="w-full lg:w-64 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Suggestions List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-base font-semibold text-slate-900">
              No suggestions match this filter
            </p>
            <p className="text-sm text-slate-500">
              Be the first to share a campus improvement idea.
            </p>
          </div>
        ) : (
          filtered.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: 0.26,
                delay: Math.min(index * 0.04, 0.16),
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <Tilt3DCard maxTilt={3}>
                <article className="p-5 flex items-start gap-4">
              <button
                type="button"
                onClick={() => onUpvote(item.id)}
                aria-label={`Upvote ${item.title}`}
                className={`flex flex-col items-center justify-center w-14 py-2 rounded-lg border transition-colors shrink-0 ${
                  item.upvotedByMe
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
                <span className="text-sm font-mono font-semibold tabular-nums mt-0.5">
                  {item.upvotes}
                </span>
              </button>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatShortDate(item.createdAt)}
                    </span>
                  </div>

                  <SuggestionStatusIndicator status={item.status} />
                </div>

                <h3 className="text-base font-semibold text-slate-900">
                  {item.title}
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>

                {item.adminNote && (
                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Admin Response:{' '}
                    </span>
                    {item.adminNote}
                  </div>
                )}

                {role === 'admin' && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500">Set status:</span>
                    {(['Under Review', 'Planned', 'Implemented'] as SuggestionStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateStatus(item.id, st)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                            item.status === st
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
                </article>
              </Tilt3DCard>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
