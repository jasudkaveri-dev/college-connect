export type NavView =
  | 'dashboard'
  | 'report'
  | 'tracking'
  | 'assignments'
  | 'events'
  | 'notices'
  | 'suggestions'
  | 'admin';

export type UserRole = 'student' | 'admin';

export type ComplaintCategory =
  | 'Washroom Cleanliness'
  | 'Drinking Water & Supply'
  | 'Bus Timing'
  | 'Classroom Issues'
  | 'Electricity'
  | 'Other Facilities';

export type ComplaintStatus = 'Submitted' | 'In Progress' | 'Resolved';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface ComplaintTimelineEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: 'Student' | 'Admin' | 'Maintenance';
  status?: ComplaintStatus;
  message: string;
}

export interface Complaint {
  id: string;
  title: string;
  category: ComplaintCategory;
  location: string;
  building: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  description: string;
  reporterName: string;
  reporterRoll: string;
  createdAt: string;
  updatedAt: string;
  upvotes: number;
  upvotedByMe?: boolean;
  assignedTo?: string;
  attachmentDataUrl?: string;
  timeline: ComplaintTimelineEntry[];
}

export interface AssignmentUpdate {
  id: string;
  title: string;
  courseCode: string;
  courseName: string;
  department: string;
  semester: string;
  type: 'Assignment' | 'Practical' | 'Lab Viva';
  dueDate: string;
  labRoom: string;
  instructor: string;
  instructions: string;
  completed: boolean;
  updatedAt: string;
}

export interface CollegeEvent {
  id: string;
  title: string;
  category: 'Hackathon' | 'Workshop' | 'Tech Talk' | 'Competition';
  date: string;
  time: string;
  venue: string;
  organizer: string;
  teamSize: string;
  prizeOrOutcome: string;
  description: string;
  imageUrl?: string;
  registeredCount: number;
  capacity: number;
  isRegistered: boolean;
}

export interface Notice {
  id: string;
  title: string;
  category: 'Academic' | 'Exam Cell' | 'Transport' | 'Hostel' | 'Placement';
  publishedAt: string;
  issuedBy: string;
  pinned: boolean;
  read: boolean;
  summary: string;
  body: string;
}

export type SuggestionStatus = 'Under Review' | 'Planned' | 'Implemented';

export interface Suggestion {
  id: string;
  title: string;
  category: 'Infrastructure' | 'Academics' | 'Transport' | 'Hostel & Mess' | 'Digital Campus';
  description: string;
  author: string;
  createdAt: string;
  upvotes: number;
  upvotedByMe?: boolean;
  status: SuggestionStatus;
  adminNote?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  variant: 'success' | 'info' | 'error';
}
