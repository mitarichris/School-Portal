export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | 'DOS' | 'DOD' | 'BURSAR';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  salary?: number | null;
  role: Role;
  createdAt?: string;
  student?: Student;
  teacher?: Teacher;
  parent?: Parent;
}

export interface Student {
  id: string;
  userId?: string | { id: string; email: string; firstName: string; lastName: string };
  level?: string;
  passedLevel?: boolean;
  gender?: string;
  dateOfBirth?: string;
  phone?: string;
  address?: string;
  departmentId?: string | Department;
  parentId?: string | Parent;
  department?: Department;
  parent?: Parent;
  submissions?: Submission[];
  examSubmissions?: ExamSubmission[];
  results?: StudentResult[];
  disciplineRemaining?: number;
  attendance?: Attendance[];
}

export interface Teacher {
  id: string;
  userId?: string | { id: string; email: string; firstName: string; lastName: string };
  qualification?: string;
  phone?: string;
  address?: string;
  hireDate?: string;
  departmentId?: string | Department;
  department?: Department;
  courseIds?: string[] | Course[];
}

export interface Parent {
  id: string;
  userId?: string | { id: string; email: string; firstName: string; lastName: string };
  phone?: string;
  address?: string;
  occupation?: string;
  children?: Student[];
}

export interface Department {
  id: string;
  name: string;
  code: string;
  level?: string;
  description?: string;
  _count?: { teachers: number; courses: number };
}

export interface Course {
  id: string;
  name: string;
  code: string;
  description?: string;
  credits?: number;
  term?: string;
  level?: string;
  teacherId?: string | Teacher;
  departmentIds?: string[] | Department[];
  teacher?: Teacher;
  departments?: Department[];
  _count?: { enrollments: number; notes: number; assignments: number; exams: number };
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId?: string | Course;
  enrolledAt: string;
  student?: Student;
  course?: Course;
}

export interface Note {
  id: string;
  title: string;
  description?: string;
  fileUrl: string;
  fileType?: string;
  fileSize?: number;
  teacherId?: string;
  courseId?: string | Course;
  teacher?: Teacher;
  course?: Course;
  createdAt: string;
}

export interface Assignment {
  id: string;
  title: string;
  description?: string;
  fileUrl?: string;
  dueDate?: string;
  maxScore?: number;
  totalPoints?: number;
  teacherId?: string;
  courseId?: string | Course;
  teacher?: Teacher;
  course?: Course;
  _count?: { submissions: number };
}

export interface Submission {
  id: string;
  fileUrl?: string;
  content?: string;
  score?: number;
  feedback?: string;
  submittedAt: string;
  gradedAt?: string;
  studentId: string;
  assignmentId: string;
  student?: Student;
  assignment?: Assignment;
}

export interface ExamSubmission {
  id: string;
  fileUrl?: string;
  content?: string;
  score?: number;
  feedback?: string;
  submittedAt: string;
  gradedAt?: string;
  studentId: string;
  examId: string;
  student?: Student;
  exam?: Exam;
}

export interface RosterEntry {
  student: {
    id: string;
    name: string;
    level: string;
    trade: string;
  };
  status: 'SUBMITTED' | 'NOT_SUBMITTED';
  submission: Submission | ExamSubmission | null;
  passed: ResultStatus | null;
}

export type ResultStatus = 'NOT_YET_COMPETENT' | 'GOOD' | 'COMPETENT' | 'PENDING';

export interface StudentResult {
  id: string;
  type: 'ASSIGNMENT' | 'EXAM';
  title: string;
  courseId?: string;
  courseName?: string;
  score?: number;
  maxScore?: number;
  status: ResultStatus;
  feedback?: string;
  fileUrl?: string;
  submittedAt: string;
  gradedAt?: string;
}

export interface StudentResultsPayload {
  student: {
    id: string;
    name: string;
    level: string;
    trade: string;
  };
  results: StudentResult[];
}

export interface Exam {
  id: string;
  title: string;
  description?: string;
  examDate?: string;
  duration?: number;
  maxScore?: number;
  type?: string;
  fileUrl?: string;
  fileType?: string;
  fileSize?: number;
  teacherId?: string;
  courseId?: string | Course;
  teacher?: Teacher;
  course?: Course;
  _count?: { submissions: number };
}

export interface Mark {
  id: string;
  score: number;
  totalScore?: number;
  assignmentScore?: number;
  examScore?: number;
  grade?: string;
  remarks?: string;
  term?: string;
  academicYear?: string;
  studentId: string;
  courseId?: string | Course;
  examId?: string | Exam;
  student?: Student;
  course?: Course;
  exam?: Exam;
}

export interface Attendance {
  id: string;
  status: string;
  date: string;
  term?: string;
  remarks?: string;
  studentId?: string | Student;
  courseId?: string | Course;
  student?: Student;
  course?: Course;
}

export interface DayOff {
  id: string;
  date: string;
  reason?: string;
}

export interface Discipline {
  id: string;
  incident: string;
  description?: string;
  severity?: string;
  action?: string;
  marksDeducted?: number;
  date: string;
  studentId?: string | Student;
  recordedById?: string;
  student?: Student;
}

export interface DisciplineSummary {
  records: Discipline[];
  totalDeducted: number;
  remaining: number;
}

export interface Suggestion {
  id: string;
  message: string;
  category?: string;
  status: string;
  parentId?: string;
  parent?: Parent;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  target?: string;
  priority?: string;
  createdById: string;
  createdAt: string;
}

export interface TimetableEntry {
  id: string;
  departmentId?: string | Department;
  level?: string;
  day: string;
  startTime: string;
  endTime: string;
  courseId?: string | Course;
  teacherId?: string | Teacher;
}

export interface TeacherAttendanceRecord {
  id: string;
  teacherId?: string | Teacher;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';
  term?: string;
  remarks?: string;
}
