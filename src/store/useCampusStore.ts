import { useCallback, useEffect, useState } from 'react';
import {
  SEED_ASSIGNMENTS,
  SEED_COMPLAINTS,
  SEED_EVENTS,
  SEED_NOTICES,
  SEED_SUGGESTIONS,
} from '../data/seedData';
import type {
  AssignmentUpdate,
  CollegeEvent,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  Notice,
  Suggestion,
  SuggestionStatus,
  ToastMessage,
  UserRole,
} from '../types';

const STORAGE_KEYS = {
  complaints: 'campusdesk_v1_complaints',
  assignments: 'campusdesk_v1_assignments',
  events: 'campusdesk_v1_events',
  notices: 'campusdesk_v1_notices',
  suggestions: 'campusdesk_v1_suggestions',
  role: 'campusdesk_v1_role',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useCampusStore() {
  const [role, setRole] = useState<UserRole>(() =>
    readStorage<UserRole>(STORAGE_KEYS.role, 'student')
  );
  const [complaints, setComplaints] = useState<Complaint[]>(() => {
    const loaded = readStorage<Complaint[]>(STORAGE_KEYS.complaints, SEED_COMPLAINTS);
    return loaded.map((item) =>
      (item.category as string) === 'Water Smell'
        ? { ...item, category: 'Drinking Water & Supply' as ComplaintCategory }
        : item
    );
  });
  const [assignments, setAssignments] = useState<AssignmentUpdate[]>(() =>
    readStorage<AssignmentUpdate[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS)
  );
  const [events, setEvents] = useState<CollegeEvent[]>(() =>
    readStorage<CollegeEvent[]>(STORAGE_KEYS.events, SEED_EVENTS)
  );
  const [notices, setNotices] = useState<Notice[]>(() =>
    readStorage<Notice[]>(STORAGE_KEYS.notices, SEED_NOTICES)
  );
  const [suggestions, setSuggestions] = useState<Suggestion[]>(() =>
    readStorage<Suggestion[]>(STORAGE_KEYS.suggestions, SEED_SUGGESTIONS)
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.role, role);
  }, [role]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.complaints, complaints);
  }, [complaints]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.assignments, assignments);
  }, [assignments]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.events, events);
  }, [events]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notices, notices);
  }, [notices]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.suggestions, suggestions);
  }, [suggestions]);

  const notify = useCallback((title: string, variant: ToastMessage['variant'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const submitComplaint = useCallback(
    (payload: {
      title: string;
      category: ComplaintCategory;
      building: string;
      location: string;
      priority: ComplaintPriority;
      description: string;
      reporterName: string;
      reporterRoll: string;
      attachmentDataUrl?: string;
    }) => {
      const nextNum =
        complaints.reduce((max, item) => {
          const parsed = Number(item.id.replace('CMP-', ''));
          return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
        }, 2048) + 1;
      const now = new Date().toISOString();
      const newComplaint: Complaint = {
        id: `CMP-${nextNum}`,
        title: payload.title.trim(),
        category: payload.category,
        building: payload.building.trim(),
        location: payload.location.trim(),
        priority: payload.priority,
        status: 'Submitted',
        description: payload.description.trim(),
        reporterName: payload.reporterName.trim(),
        reporterRoll: payload.reporterRoll.trim().toUpperCase(),
        createdAt: now,
        updatedAt: now,
        upvotes: 1,
        upvotedByMe: true,
        attachmentDataUrl: payload.attachmentDataUrl,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            timestamp: now,
            actor: payload.reporterName.trim(),
            role: 'Student',
            status: 'Submitted',
            message: 'Problem ticket submitted to CampusDesk.',
          },
        ],
      };
      setComplaints((prev) => [newComplaint, ...prev]);
      notify(`Ticket ${newComplaint.id} submitted successfully.`);
      return newComplaint;
    },
    [complaints, notify]
  );

  const updateComplaintStatus = useCallback(
    (
      id: string,
      status: ComplaintStatus,
      adminNote: string,
      assignedTo?: string,
      priority?: ComplaintPriority
    ) => {
      const now = new Date().toISOString();
      setComplaints((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            status,
            priority: priority ?? item.priority,
            assignedTo: assignedTo !== undefined ? assignedTo : item.assignedTo,
            updatedAt: now,
            timeline: [
              ...item.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: now,
                actor: 'Campus Admin',
                role: 'Admin',
                status,
                message:
                  adminNote.trim() ||
                  `Status updated to ${status}${assignedTo ? ` · Assigned to ${assignedTo}` : ''}.`,
              },
            ],
          };
        })
      );
      notify(`Ticket ${id} marked as ${status}.`);
    },
    [notify]
  );

  const addComplaintComment = useCallback(
    (id: string, actor: string, actorRole: 'Student' | 'Admin', message: string) => {
      const trimmed = message.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      setComplaints((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                updatedAt: now,
                timeline: [
                  ...item.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: now,
                    actor,
                    role: actorRole,
                    message: trimmed,
                  },
                ],
              }
            : item
        )
      );
      notify('Follow-up note added to ticket.');
    },
    [notify]
  );

  const upvoteComplaint = useCallback((id: string) => {
    setComplaints((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const already = Boolean(item.upvotedByMe);
        return {
          ...item,
          upvotedByMe: !already,
          upvotes: already ? Math.max(0, item.upvotes - 1) : item.upvotes + 1,
        };
      })
    );
  }, []);

  const deleteComplaint = useCallback(
    (id: string) => {
      setComplaints((prev) => prev.filter((c) => c.id !== id));
      notify(`Ticket ${id} removed.`, 'info');
    },
    [notify]
  );

  const toggleAssignmentSubmitted = useCallback(
    (id: string) => {
      setAssignments((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextState = !item.completed;
          notify(
            nextState
              ? `Marked "${item.courseCode}" as submitted.`
              : `Marked "${item.courseCode}" as pending.`,
            'info'
          );
          return { ...item, completed: nextState };
        })
      );
    },
    [notify]
  );

  const addAssignment = useCallback(
    (payload: Omit<AssignmentUpdate, 'id' | 'completed' | 'updatedAt'>) => {
      const newItem: AssignmentUpdate = {
        ...payload,
        id: `ASG-${Date.now().toString().slice(-4)}`,
        completed: false,
        updatedAt: new Date().toISOString(),
      };
      setAssignments((prev) => [newItem, ...prev]);
      notify(`Published ${payload.type}: ${payload.title}`);
    },
    [notify]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      notify('Academic update removed.', 'info');
    },
    [notify]
  );

  const toggleEventRegistration = useCallback(
    (id: string) => {
      setEvents((prev) =>
        prev.map((evt) => {
          if (evt.id !== id) return evt;
          if (!evt.isRegistered && evt.registeredCount >= evt.capacity) {
            notify('This event has reached full capacity.', 'error');
            return evt;
          }
          const next = !evt.isRegistered;
          notify(
            next
              ? `Registered for ${evt.title}.`
              : `Registration cancelled for ${evt.title}.`,
            next ? 'success' : 'info'
          );
          return {
            ...evt,
            isRegistered: next,
            registeredCount: next
              ? evt.registeredCount + 1
              : Math.max(0, evt.registeredCount - 1),
          };
        })
      );
    },
    [notify]
  );

  const addEvent = useCallback(
    (
      payload: Omit<
        CollegeEvent,
        'id' | 'registeredCount' | 'isRegistered'
      >
    ) => {
      const newEvent: CollegeEvent = {
        ...payload,
        id: `EVT-${Date.now().toString().slice(-4)}`,
        registeredCount: 1,
        isRegistered: false,
      };
      setEvents((prev) => [newEvent, ...prev]);
      notify(`Event "${payload.title}" published.`);
    },
    [notify]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      setEvents((prev) => prev.filter((e) => e.id !== id));
      notify('Event removed.', 'info');
    },
    [notify]
  );

  const toggleNoticeRead = useCallback((id: string) => {
    setNotices((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  }, []);

  const toggleNoticePin = useCallback(
    (id: string) => {
      setNotices((prev) =>
        prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n))
      );
      notify('Notice pin status updated.', 'info');
    },
    [notify]
  );

  const addNotice = useCallback(
    (payload: Omit<Notice, 'id' | 'publishedAt' | 'read'>) => {
      const newNotice: Notice = {
        ...payload,
        id: `NTC-${Date.now().toString().slice(-4)}`,
        publishedAt: new Date().toISOString().slice(0, 10),
        read: false,
      };
      setNotices((prev) => [newNotice, ...prev]);
      notify('Official notice published to Notice Board.');
    },
    [notify]
  );

  const deleteNotice = useCallback(
    (id: string) => {
      setNotices((prev) => prev.filter((n) => n.id !== id));
      notify('Notice deleted.', 'info');
    },
    [notify]
  );

  const submitSuggestion = useCallback(
    (payload: {
      title: string;
      category: Suggestion['category'];
      description: string;
      author: string;
    }) => {
      const newItem: Suggestion = {
        id: `SUG-${Date.now().toString().slice(-4)}`,
        title: payload.title.trim(),
        category: payload.category,
        description: payload.description.trim(),
        author: payload.author.trim() || 'Anonymous Student',
        createdAt: new Date().toISOString().slice(0, 10),
        upvotes: 1,
        upvotedByMe: true,
        status: 'Under Review',
      };
      setSuggestions((prev) => [newItem, ...prev]);
      notify('Suggestion posted to campus feedback board.');
    },
    [notify]
  );

  const upvoteSuggestion = useCallback((id: string) => {
    setSuggestions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const already = Boolean(s.upvotedByMe);
        return {
          ...s,
          upvotedByMe: !already,
          upvotes: already ? Math.max(0, s.upvotes - 1) : s.upvotes + 1,
        };
      })
    );
  }, []);

  const updateSuggestionStatus = useCallback(
    (id: string, status: SuggestionStatus, adminNote?: string) => {
      setSuggestions((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                status,
                adminNote: adminNote !== undefined ? adminNote : s.adminNote,
              }
            : s
        )
      );
      notify(`Suggestion updated to ${status}.`);
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    setComplaints(SEED_COMPLAINTS);
    setAssignments(SEED_ASSIGNMENTS);
    setEvents(SEED_EVENTS);
    setNotices(SEED_NOTICES);
    setSuggestions(SEED_SUGGESTIONS);
    notify('Demo dataset restored to defaults.', 'info');
  }, [notify]);

  return {
    role,
    setRole,
    complaints,
    assignments,
    events,
    notices,
    suggestions,
    toasts,
    dismissToast,
    submitComplaint,
    updateComplaintStatus,
    addComplaintComment,
    upvoteComplaint,
    deleteComplaint,
    toggleAssignmentSubmitted,
    addAssignment,
    deleteAssignment,
    toggleEventRegistration,
    addEvent,
    deleteEvent,
    toggleNoticeRead,
    toggleNoticePin,
    addNotice,
    deleteNotice,
    submitSuggestion,
    upvoteSuggestion,
    updateSuggestionStatus,
    resetDemoData,
  };
}
