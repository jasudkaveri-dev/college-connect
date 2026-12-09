import { CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
} from '../types';

const CATEGORIES: ComplaintCategory[] = [
  'Washroom Cleanliness',
  'Drinking Water & Supply',
  'Bus Timing',
  'Classroom Issues',
  'Electricity',
  'Other Facilities',
];

const PRIORITIES: ComplaintPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

const BUILDINGS = [
  'Academic Block A',
  'Engineering Block B',
  'Innovation Center',
  'Central Library Annex',
  'Hostel Zone',
  'Transport Bay',
  'Canteen & Student Center',
];

interface ReportProblemViewProps {
  initialCategory?: ComplaintCategory;
  initialBuilding?: string;
  onSubmitComplaint: (payload: {
    title: string;
    category: ComplaintCategory;
    building: string;
    location: string;
    priority: ComplaintPriority;
    description: string;
    reporterName: string;
    reporterRoll: string;
    attachmentDataUrl?: string;
  }) => Complaint;
  onViewTracking: (ticketId?: string) => void;
}

export function ReportProblemView({
  initialCategory,
  initialBuilding,
  onSubmitComplaint,
  onViewTracking,
}: ReportProblemViewProps) {
  const [category, setCategory] = useState<ComplaintCategory>(
    initialCategory ?? 'Washroom Cleanliness'
  );
  const [title, setTitle] = useState('');
  const [building, setBuilding] = useState(initialBuilding ?? 'Academic Block A');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterRoll, setReporterRoll] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<Complaint | null>(null);

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (initialBuilding) {
      setBuilding(initialBuilding);
    }
  }, [initialBuilding]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image attachment must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentDataUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !description.trim() || !reporterName.trim() || !reporterRoll.trim()) {
      setError('Please complete all required fields before submitting.');
      return;
    }

    const created = onSubmitComplaint({
      title,
      category,
      building,
      location,
      priority,
      description,
      reporterName,
      reporterRoll,
      attachmentDataUrl,
    });
    setSubmittedTicket(created);
    setTitle('');
    setLocation('');
    setDescription('');
    setAttachmentDataUrl(undefined);
    setError('');
  };

  if (submittedTicket) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-mono font-medium text-emerald-700">
              {submittedTicket.id} · Status: Submitted
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              Your campus problem has been logged
            </h2>
            <p className="text-sm text-slate-600">
              Maintenance and Campus Admin can now view and update this ticket. Use the tracking ID above to follow live progress.
            </p>
          </div>
        </div>

        <div className="border-t border-b border-slate-200 py-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Issue</span>
            <span className="font-medium text-slate-900 text-right">{submittedTicket.title}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Category</span>
            <span className="text-slate-900">{submittedTicket.category}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Location</span>
            <span className="text-slate-900">
              {submittedTicket.building} · {submittedTicket.location}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Priority</span>
            <span className="font-medium text-slate-900">{submittedTicket.priority}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onViewTracking(submittedTicket.id)}
            className="px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Track This Ticket
          </button>
          <button
            type="button"
            onClick={() => setSubmittedTicket(null)}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Report Another Problem
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900">Report a Campus Problem</h2>
        <p className="text-sm text-slate-600">
          Submit facility, transport, sanitation, or classroom issues directly to the maintenance queue.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        {error && (
          <div
            role="alert"
            className="p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
          >
            {error}
          </div>
        )}

        {/* Category Selector */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-900">
            Problem Category
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2.5 text-sm font-medium rounded-lg border text-left transition-colors ${
                    selected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary Title */}
        <div className="space-y-1.5">
          <label htmlFor="problem-title" className="block text-sm font-medium text-slate-900">
            Issue Summary <span className="text-red-600">*</span>
          </label>
          <input
            id="problem-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Drinking water cooler near Block B smells metallic"
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Building & Exact Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="problem-building" className="block text-sm font-medium text-slate-900">
              Campus Zone / Building
            </label>
            <select
              id="problem-building"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="problem-location" className="block text-sm font-medium text-slate-900">
              Room / Floor / Route Details <span className="text-red-600">*</span>
            </label>
            <input
              id="problem-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., 2nd Floor West Wing / Route 4 Stop"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Priority */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-900">
            Urgency Level
          </label>
          <div className="grid grid-cols-4 gap-2 p-1 bg-slate-100 rounded-lg">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                  priority === p
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label htmlFor="problem-desc" className="block text-sm font-medium text-slate-900">
            Detailed Description <span className="text-red-600">*</span>
          </label>
          <textarea
            id="problem-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, how long it has persisted, and how many students are affected..."
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
          />
        </div>

        {/* Student Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="reporter-name" className="block text-sm font-medium text-slate-900">
              Your Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="reporter-name"
              type="text"
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder="e.g., Riya Sharma"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reporter-roll" className="block text-sm font-medium text-slate-900">
              Roll / Student ID <span className="text-red-600">*</span>
            </label>
            <input
              id="reporter-roll"
              type="text"
              value={reporterRoll}
              onChange={(e) => setReporterRoll(e.target.value)}
              placeholder="e.g., CS24B091"
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Optional Photo Attachment */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-900">
            Photo Evidence (Optional)
          </label>
          {attachmentDataUrl ? (
            <div className="flex items-center gap-4 p-3 border border-slate-200 rounded-lg bg-slate-50">
              <img
                src={attachmentDataUrl}
                alt="Uploaded issue preview"
                className="w-20 h-16 object-cover rounded-md border border-slate-200"
              />
              <div className="flex-1 text-xs text-slate-600">
                Photo attached and ready to submit.
              </div>
              <button
                type="button"
                onClick={() => setAttachmentDataUrl(undefined)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 px-4 py-4 border border-dashed border-slate-300 rounded-lg text-sm text-slate-600 hover:border-blue-500 hover:bg-blue-50/30 cursor-pointer transition-colors">
              <ImagePlus className="w-4 h-4 text-slate-500" />
              <span>Attach photo from device (PNG/JPG, max 2 MB)</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              setTitle('');
              setLocation('');
              setDescription('');
              setAttachmentDataUrl(undefined);
              setError('');
            }}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Clear Form
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Submit Complaint
          </button>
        </div>
      </form>
    </div>
  );
}
