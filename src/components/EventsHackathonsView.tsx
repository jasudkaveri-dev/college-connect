import {
  CalendarDays,
  Check,
  MapPin,
  Plus,
  Search,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { CollegeEvent, UserRole } from '../types';
import { formatShortDate } from '../utils/formatters';
import { Tilt3DCard } from './Tilt3DCard';

interface EventsHackathonsViewProps {
  events: CollegeEvent[];
  role: UserRole;
  onToggleRegister: (id: string) => void;
  onAddEvent: (
    payload: Omit<CollegeEvent, 'id' | 'registeredCount' | 'isRegistered'>
  ) => void;
}

const EVENT_FILTERS = [
  'All',
  'Hackathon',
  'Workshop',
  'Competition',
  'Tech Talk',
  'Registered',
] as const;

export function EventsHackathonsView({
  events,
  role,
  onToggleRegister,
  onAddEvent,
}: EventsHackathonsViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<(typeof EVENT_FILTERS)[number]>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CollegeEvent['category']>('Hackathon');
  const [date, setDate] = useState('2026-12-26');
  const [time, setTime] = useState('10:00 AM – 04:00 PM');
  const [venue, setVenue] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [teamSize, setTeamSize] = useState('2–4 Members');
  const [prizeOrOutcome, setPrizeOrOutcome] = useState('');
  const [capacity, setCapacity] = useState(100);
  const [description, setDescription] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((evt) => {
      if (filter === 'Registered' && !evt.isRegistered) return false;
      if (filter !== 'All' && filter !== 'Registered' && evt.category !== filter)
        return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.organizer.toLowerCase().includes(q) ||
        evt.venue.toLowerCase().includes(q) ||
        evt.description.toLowerCase().includes(q)
      );
    });
  }, [events, search, filter]);

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !venue.trim() || !description.trim()) return;
    onAddEvent({
      title: title.trim(),
      category,
      date,
      time: time.trim() || '10:00 AM',
      venue: venue.trim(),
      organizer: organizer.trim() || 'Student Technical Council',
      teamSize: teamSize.trim() || 'Open',
      prizeOrOutcome: prizeOrOutcome.trim() || 'Participation Certificate',
      capacity: Math.max(10, Number(capacity) || 100),
      description: description.trim(),
    });
    setTitle('');
    setVenue('');
    setOrganizer('');
    setPrizeOrOutcome('');
    setDescription('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            College Events & Hackathons
          </h2>
          <p className="text-sm text-slate-600">
            Discover campus hackathons, technical workshops, and alumni sessions.
          </p>
        </div>

        {role === 'admin' && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {EVENT_FILTERS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hackathons, venues, clubs..."
            className="w-full lg:w-64 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Events Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900">No events found</p>
          <p className="text-sm text-slate-500">
            Adjust your filter or search query to view upcoming campus events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((evt, index) => {
            const hasImage = Boolean(evt.imageUrl) && !failedImages[evt.id];
            return (
              <motion.div
                key={evt.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(index * 0.05, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <Tilt3DCard maxTilt={4} className="h-full">
                  <article className="h-full flex flex-col">
                {hasImage ? (
                  <div className="aspect-[16/9] bg-slate-100 border-b border-slate-200 overflow-hidden">
                    <img
                      src={evt.imageUrl}
                      alt={evt.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [evt.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-28 px-6 py-4 bg-gradient-to-br from-slate-900 to-slate-800 text-white flex flex-col justify-between">
                    <span className="text-xs text-slate-300">{evt.organizer}</span>
                    <span className="text-sm font-semibold">{evt.category}</span>
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-blue-700">{evt.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatShortDate(evt.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.time}</span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {evt.title}
                    </h3>

                    <p className="text-sm text-slate-600 line-clamp-2">
                      {evt.description}
                    </p>

                    <div className="pt-1 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{evt.venue}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Trophy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{evt.prizeOrOutcome}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono tabular-nums">
                          {evt.registeredCount}/{evt.capacity} registered · {evt.teamSize}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(evt.id)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                    >
                      Event details
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleRegister(evt.id)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                        evt.isRegistered
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {evt.isRegistered ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Registered</span>
                        </>
                      ) : (
                        <span>Register Now</span>
                      )}
                    </button>
                  </div>
                </div>
                  </article>
                </Tilt3DCard>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Event Details Modal */}
      {activeEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-detail-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-600">
                  {activeEvent.category} · {activeEvent.organizer}
                </p>
                <h3
                  id="event-detail-title"
                  className="text-lg font-bold text-slate-900 mt-0.5"
                >
                  {activeEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventId(null)}
                aria-label="Close event modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {activeEvent.description}
              </p>

              <div className="border-t border-b border-slate-200 py-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4" /> Date & Time
                  </span>
                  <span className="font-medium text-slate-900 text-right">
                    {formatShortDate(activeEvent.date)} · {activeEvent.time}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Venue</span>
                  <span className="font-medium text-slate-900 text-right">
                    {activeEvent.venue}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Team Format</span>
                  <span className="font-medium text-slate-900">
                    {activeEvent.teamSize}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Rewards</span>
                  <span className="font-medium text-slate-900 text-right">
                    {activeEvent.prizeOrOutcome}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Seats</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {activeEvent.registeredCount} / {activeEvent.capacity}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedEventId(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => onToggleRegister(activeEvent.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeEvent.isRegistered
                      ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {activeEvent.isRegistered ? 'Cancel Registration' : 'Confirm Registration'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Create Event Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-event-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 id="create-event-title" className="text-base font-bold text-slate-900">
                Create College Event or Hackathon
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Event Title *
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="AI Systems Buildathon"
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
                      setCategory(e.target.value as CollegeEvent['category'])
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Hackathon">Hackathon</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Competition">Competition</option>
                    <option value="Tech Talk">Tech Talk</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Venue *
                  </label>
                  <input
                    required
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Auditorium Hall"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Organizer
                  </label>
                  <input
                    type="text"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    placeholder="IEEE Chapter"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Team Size
                  </label>
                  <input
                    type="text"
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Capacity
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prize / Outcome
                </label>
                <input
                  type="text"
                  value={prizeOrOutcome}
                  onChange={(e) => setPrizeOrOutcome(e.target.value)}
                  placeholder="₹30,000 Prize Pool + Certificates"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe event tracks, eligibility, and schedule..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
