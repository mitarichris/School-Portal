export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
  createdAt?: string;
  student?: Student;
  teacher?: Teacher;
  parent?: Parent;
}

export interface Student {
  id: string;
  userId?: string | { id: string; email: string; firstName: string; lastName: string };
  gender?: string;
  dateOfBirth?: string;
  phone?: string;
  address?: string;
  departmentId?: string | Department;
  classId?: string | Class;
  parentId?: string | Parent;
  class?: Class;
  parent?: Parent;
}

export interface Teacher {
  id: string;
  userId?: string | { id: string; email: string; firstName: string; lastName: string };
  qualification?: string;
  phone?: string;
  address?: string;
  hireDate?: string;
  departmentId?: number;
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
  description?: string;
  _count?: { teachers: number; subjects: number };
}

export interface Class {
  id: string;
  name: string;
  section?: string;
  room?: string;
  capacity?: number;
  departmentId?: string | Department;
  department?: Department;
  _count?: { students: number };
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description?: string;
  credits?: number;
  departmentId?: number;
  department?: Department;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  description?: string;
  credits?: number;
  semester?: string;
  teacherId?: string | Teacher;
  subjectId?: number;
  departmentIds?: string[] | Department[];
  teacher?: Teacher;
  subject?: Subject;
  _count?: { enrollments: number; notes: number; assignments: number };
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId?: string;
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
  subjectId?: string;
  teacher?: Teacher;
  course?: Course;
  subject?: Subject;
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

export interface Exam {
  id: string;
  title: string;
  description?: string;
  examDate?: string;
  duration?: number;
  maxScore?: number;
  type?: string;
  teacherId?: string;
  courseId?: string | Course;
  subjectId?: string;
  teacher?: Teacher;
  course?: Course;
  subject?: Subject;
}

export interface Mark {
  id: string;
  score: number;
  totalScore?: number;
  grade?: string;
  remarks?: string;
  term?: string;
  academicYear?: string;
  studentId: string;
  subjectId?: string;
  examId?: number;
  student?: Student;
  subject?: Subject;
  exam?: Exam;
}

export interface Attendance {
  id: string;
  status: string;
  date: string;
  remarks?: string;
  studentId?: string | Student;
  student?: Student;
}

export interface Discipline {
  id: string;
  incident: string;
  description?: string;
  severity?: string;
  action?: string;
  date: string;
  studentId: string;
  student?: Student;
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
