import mongoose from 'mongoose';
import User from '../models/User';
import Student from '../models/Student';
import Teacher from '../models/Teacher';
import Parent from '../models/Parent';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import Mark from '../models/Mark';
import Attendance from '../models/Attendance';
import Timetable from '../models/Timetable';
import Exam from '../models/Exam';
import Assignment from '../models/Assignment';
import Announcement from '../models/Announcement';
import Submission from '../models/Submission';
import Transaction from '../models/Transaction';
import Discipline from '../models/Discipline';
import StudentPayment from '../models/StudentPayment';
import ExamSubmission from '../models/ExamSubmission';
import Note from '../models/Note';
import StaffAttendance from '../models/StaffAttendance';
import TeacherAttendance from '../models/TeacherAttendance';
import StaffPayment from '../models/StaffPayment';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Only the administrator may look up ANY person's full records.
export const PERSON_LOOKUP_ROLES = ['ADMIN'];

// Role keywords (staff roles only) so the admin can ask e.g. "did DOS attend work today?".
const ROLE_KEYWORDS: Record<string, string[]> = {
  ADMIN: ['admin', 'administrator', 'headmaster', 'principal'],
  DOS: ['dos', 'dean of studies', 'dean of study'],
  DOD: ['dod', 'dean of discipline'],
  BURSAR: ['bursar', 'accountant', 'finance officer'],
};

const fmtDate = (d?: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : 'n/a');
const today = () => DAYS[new Date().getDay()];
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

const fullNameOf = (user?: { firstName?: string; lastName?: string } | null) =>
  `${user?.firstName || ''} ${user?.lastName || ''}`.trim();

const listAnnouncements = async (limit = 3): Promise<string> => {
  const items = await Announcement.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('title content priority createdAt');
  if (items.length === 0) return 'No announcements.';
  return items
    .map((a) => `- [${fmtDate(a.createdAt)}] ${a.title}${a.priority ? ` (${a.priority})` : ''}: ${a.content.slice(0, 160)}`)
    .join('\n');
};

const attendanceSummary = async (studentId: mongoose.Types.ObjectId): Promise<string> => {
  const rows: { _id: string; count: number }[] = await Attendance.aggregate([
    { $match: { studentId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  if (rows.length === 0) return 'No attendance records.';
  return rows.map((r) => `${r._id}: ${r.count}`).join(', ');
};

const marksFor = async (studentId: mongoose.Types.ObjectId, limit = 15): Promise<string> => {
  const marks = await Mark.find({ studentId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('courseId', 'name code');
  if (marks.length === 0) return 'No marks recorded yet.';
  return marks
    .map((m) => {
      const course = m.courseId as unknown as { name?: string; code?: string } | null;
      const max = m.totalScore ? `/${m.totalScore}` : '';
      const grade = m.grade ? ` [${m.grade}]` : '';
      const term = m.term ? ` (${m.term}${m.academicYear ? ` ${m.academicYear}` : ''})` : '';
      return `- ${course?.code || 'Course'} ${course?.name || ''}: ${m.score}${max}${grade}${term}`;
    })
    .join('\n');
};

const studentContext = async (userId: string): Promise<string> => {
  const student = await Student.findOne({ userId }).populate('departmentId', 'name');
  if (!student) return 'The logged-in user has no student profile linked.';

  const department = (student.departmentId as unknown as { name?: string } | null)?.name || 'n/a';
  const enrollments = await Enrollment.find({ studentId: student._id }).populate('courseId', 'name code level');
  const courseIds = enrollments.map((e) => e.courseId._id);
  const courses =
    enrollments.length === 0
      ? 'No enrolled courses.'
      : enrollments
          .map((e) => {
            const c = e.courseId as unknown as { code?: string; name?: string };
            return `- ${c.code} ${c.name}`;
          })
          .join('\n');

  const timetable = await Timetable.find({
    departmentId: student.departmentId,
    level: student.level,
  })
    .populate('courseId', 'name code')
    .populate({ path: 'teacherId', populate: { path: 'userId', select: 'firstName lastName' } });
  const dayTimetable = timetable.filter((t) => t.day === today());
  const schedule =
    dayTimetable.length === 0
      ? `No classes scheduled for ${today()}.`
      : dayTimetable
          .map((t) => {
            const c = t.courseId as unknown as { code?: string; name?: string };
            const teacherUser = (t.teacherId as unknown as { userId?: { firstName?: string; lastName?: string } } | null)?.userId;
            const teacherName = teacherUser ? `${teacherUser.firstName || ''} ${teacherUser.lastName || ''}`.trim() : '';
            return `- ${t.startTime}-${t.endTime} ${c.code || ''} ${c.name || ''}${teacherName ? ` with ${teacherName}` : ''}`;
          })
          .join('\n');

  const upcomingExams = await Exam.find({ courseId: { $in: courseIds }, examDate: { $gte: startOfToday() } })
    .sort({ examDate: 1 })
    .limit(5)
    .populate('courseId', 'name code');
  const exams =
    upcomingExams.length === 0
      ? 'No upcoming exams.'
      : upcomingExams
          .map((ex) => {
            const c = ex.courseId as unknown as { code?: string };
            return `- ${fmtDate(ex.examDate)} ${ex.title}${c?.code ? ` (${c.code})` : ''}`;
          })
          .join('\n');

  const submissions = await Submission.find({ studentId: student._id }).select('assignmentId');
  const submittedIds = submissions.map((s) => s.assignmentId);
  const pending = await Assignment.find({
    courseId: { $in: courseIds },
    _id: { $nin: submittedIds },
  })
    .sort({ dueDate: 1 })
    .limit(5)
    .populate('courseId', 'name code');
  const assignments =
    pending.length === 0
      ? 'No pending assignments.'
      : pending
          .map((a) => {
            const c = a.courseId as unknown as { code?: string };
            return `- Due ${fmtDate(a.dueDate)}: ${a.title}${c?.code ? ` (${c.code})` : ''}`;
          })
          .join('\n');

  return [
    `Student profile: level ${student.level || 'n/a'}, department: ${department}.`,
    `Enrolled courses:\n${courses}`,
    `Today's (${today()}) classes:\n${schedule}`,
    `Marks:\n${await marksFor(student._id)}`,
    `Attendance totals: ${await attendanceSummary(student._id)}`,
    `Upcoming exams:\n${exams}`,
    `Pending assignments:\n${assignments}`,
    `Latest announcements:\n${await listAnnouncements(3)}`,
  ].join('\n\n');
};

const teacherContext = async (userId: string): Promise<string> => {
  const teacher = await Teacher.findOne({ userId }).populate('departmentId', 'name');
  if (!teacher) return 'The logged-in user has no teacher profile linked.';

  const department = (teacher.departmentId as unknown as { name?: string } | null)?.name || 'n/a';
  const courses = await Course.find({ teacherId: teacher._id }).select('name code level term');
  const courseList =
    courses.length === 0
      ? 'No courses assigned.'
      : courses.map((c) => `- ${c.code} ${c.name} (level ${c.level || 'n/a'}, ${c.term || 'term n/a'})`).join('\n');

  const timetable = await Timetable.find({ teacherId: teacher._id }).populate('courseId', 'name code');
  const dayTimetable = timetable.filter((t) => t.day === today());
  const schedule =
    dayTimetable.length === 0
      ? `No classes scheduled for ${today()}.`
      : dayTimetable
          .map((t) => {
            const c = t.courseId as unknown as { code?: string };
            return `- ${t.startTime}-${t.endTime} ${c.code || ''} (${t.day}, level ${t.level})`;
          })
          .join('\n');

  const counts = await Promise.all([
    Enrollment.countDocuments({ courseId: { $in: courses.map((c) => c._id) } }),
    Exam.countDocuments({ teacherId: teacher._id }),
    Assignment.countDocuments({ teacherId: teacher._id }),
  ]);

  const upcomingExams = await Exam.find({ teacherId: teacher._id, examDate: { $gte: startOfToday() } })
    .sort({ examDate: 1 })
    .limit(5);
  const exams =
    upcomingExams.length === 0
      ? 'No upcoming exams created.'
      : upcomingExams.map((e) => `- ${fmtDate(e.examDate)}: ${e.title}`).join('\n');

  const upcomingAssignments = await Assignment.find({ teacherId: teacher._id })
    .sort({ dueDate: -1 })
    .limit(5);
  const assignments =
    upcomingAssignments.length === 0
      ? 'No assignments created.'
      : upcomingAssignments.map((a) => `- Due ${fmtDate(a.dueDate)}: ${a.title}`).join('\n');

  return [
    `Teacher profile: department: ${department}, qualification: ${teacher.qualification || 'n/a'}.`,
    `Assigned courses:\n${courseList}`,
    `Today's (${today()}) classes:\n${schedule}`,
    `Totals: ${counts[0]} student enrollments across your courses, ${counts[1]} exams created, ${counts[2]} assignments created.`,
    `Upcoming exams:\n${exams}`,
    `Recent assignments:\n${assignments}`,
    `Latest announcements:\n${await listAnnouncements(3)}`,
  ].join('\n\n');
};

const parentContext = async (userId: string): Promise<string> => {
  const parent = await Parent.findOne({ userId });
  if (!parent) return 'The logged-in user has no parent profile linked.';

  const children = await Student.find({ parentId: parent._id })
    .populate('userId', 'firstName lastName')
    .populate('departmentId', 'name');
  if (children.length === 0) return 'No children linked to this parent account.';

  const blocks: string[] = [];
  for (const child of children) {
    const user = child.userId as unknown as { firstName?: string; lastName?: string };
    const name = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Unnamed child';
    const department = (child.departmentId as unknown as { name?: string } | null)?.name || 'n/a';
    blocks.push(
      [
        `Child: ${name} (level ${child.level || 'n/a'}, department: ${department})`,
        `Marks:\n${await marksFor(child._id, 5)}`,
        `Attendance totals: ${await attendanceSummary(child._id)}`,
      ].join('\n')
    );
  }

  return [...blocks, `Latest announcements:\n${await listAnnouncements(3)}`].join('\n\n');
};

const parentSummary = async (parentId: mongoose.Types.ObjectId): Promise<string> => {
  const parent = await Parent.findById(parentId).populate('userId', 'firstName lastName email phone');
  if (!parent) return 'No parent record.';
  const u = parent.userId as unknown as { firstName?: string; lastName?: string; email?: string; phone?: string } | null;
  const name = `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || 'Unnamed parent';
  const contact = [u?.email, u?.phone || parent.phone].filter(Boolean).join(', ');
  return `${name}${contact ? ` (${contact})` : ''}${parent.occupation ? ` | occupation: ${parent.occupation}` : ''}`;
};

interface PersonRef {
  userId: string;
  name: string;
  email?: string;
  role: string;
}

const loadPeopleIndex = async (): Promise<PersonRef[]> => {
  const users = await User.find().limit(5000).select('firstName lastName email role');
  return users
    .map((u) => ({
      userId: u._id.toString(),
      name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
      email: u.email,
      role: u.role,
    }))
    .filter((p) => p.name.length >= 2);
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchPeople = (people: PersonRef[], message: string): PersonRef[] => {
  const lower = message.toLowerCase();
  const matches = new Map<string, PersonRef>();

  // 1) Exact full-name mention.
  for (const p of people) {
    if (p.name && lower.includes(p.name.toLowerCase())) matches.set(p.userId, p);
  }

  // 2) Fall back to proper nouns only (capitalised words), to avoid matching common words.
  if (matches.size === 0) {
    const properNouns = new Set(
      message
        .split(/[^A-Za-z0-9]+/)
        .filter((word) => word.length >= 3 && /^[A-Z]/.test(word))
        .map((word) => word.toLowerCase())
    );
    if (properNouns.size > 0) {
      for (const p of people) {
        if (p.name.toLowerCase().split(/\s+/).some((part) => part.length >= 3 && properNouns.has(part))) {
          matches.set(p.userId, p);
        }
      }
    }
  }

  // 3) Staff role keywords, e.g. "did DOS attend work today?".
  for (const [role, keywords] of Object.entries(ROLE_KEYWORDS)) {
    if (keywords.some((keyword) => new RegExp(`\\b${escapeRegExp(keyword)}\\b`, 'i').test(lower))) {
      for (const p of people) if (p.role === role) matches.set(p.userId, p);
    }
  }

  return [...matches.values()];
};

const describePersonRef = (p: PersonRef) => `- ${p.name || 'Unnamed'} (${p.role})${p.email ? ` - ${p.email}` : ''}`;

const staffAttendanceToday = async (userId: string | mongoose.Types.ObjectId): Promise<string> => {
  const record = await StaffAttendance.findOne({ userId, date: { $gte: startOfToday(), $lte: endOfToday() } });
  return record ? `${record.status}${record.remarks ? ` (${record.remarks})` : ''}` : 'No attendance marked today.';
};

const teacherAttendanceToday = async (teacherId: mongoose.Types.ObjectId): Promise<string> => {
  const record = await TeacherAttendance.findOne({ teacherId, date: { $gte: startOfToday(), $lte: endOfToday() } });
  return record ? `${record.status}${record.remarks ? ` (${record.remarks})` : ''}` : 'No attendance marked today.';
};

const paymentsForUser = async (userId: mongoose.Types.ObjectId): Promise<string> => {
  const payments = await StaffPayment.find({ userId }).sort({ year: -1, month: -1 }).limit(6);
  if (payments.length === 0) return 'No staff payment records.';
  return payments
    .map((p) => `- ${p.year}-${String(p.month).padStart(2, '0')} ${p.type}: ${p.amount} (${p.paid ? 'paid' : 'pending'})`)
    .join('\n');
};

const teacherDossier = async (teacherId: mongoose.Types.ObjectId): Promise<string> => {
  const teacher = await Teacher.findById(teacherId)
    .populate('userId', 'firstName lastName email phone')
    .populate('departmentId', 'name code');
  if (!teacher) return 'Teacher not found.';

  const u = teacher.userId as unknown as { firstName?: string; lastName?: string; email?: string; phone?: string } | null;
  const dept = teacher.departmentId as unknown as { name?: string; code?: string } | null;

  const courses = await Course.find({ teacherId }).select('name code level term');
  const courseList =
    courses.length === 0
      ? 'No courses assigned.'
      : courses.map((c) => `- ${c.code} ${c.name} (level ${c.level || 'n/a'}, ${c.term || 'term n/a'})`).join('\n');

  const timetable = await Timetable.find({ teacherId }).populate('courseId', 'name code');
  const daySessions = timetable.filter((t) => t.day === today());
  const scheduleList =
    daySessions.length === 0
      ? `No classes scheduled for ${today()}.`
      : daySessions
          .map((t) => `- ${t.startTime}-${t.endTime} ${(t.courseId as unknown as { code?: string }).code || ''}`)
          .join('\n');

  const attendanceHistory = await TeacherAttendance.find({ teacherId }).sort({ date: -1 }).limit(10);
  const historyList =
    attendanceHistory.length === 0
      ? 'No attendance records.'
      : attendanceHistory.map((a) => `- ${fmtDate(a.date)}: ${a.status}`).join('\n');

  const [examCount, assignmentCount] = await Promise.all([
    Exam.countDocuments({ teacherId }),
    Assignment.countDocuments({ teacherId }),
  ]);

  return [
    `TEACHER DOSSIER (full record)`,
    `Name: ${fullNameOf(u)}${u?.email ? ` | email: ${u.email}` : ''}${teacher.phone || u?.phone ? ` | phone: ${teacher.phone || u?.phone}` : ''}`,
    `Department: ${dept?.name || 'n/a'}${dept?.code ? ` (${dept.code})` : ''} | qualification: ${teacher.qualification || 'n/a'} | hired: ${fmtDate(teacher.hireDate)}`,
    `Work attendance today (${today()}): ${await teacherAttendanceToday(teacher._id)}`,
    `Assigned courses:\n${courseList}`,
    `Today's classes:\n${scheduleList}`,
    `Totals: ${examCount} exams and ${assignmentCount} assignments created.`,
    `Recent attendance:\n${historyList}`,
    `Payments:\n${await paymentsForUser(teacher.userId as mongoose.Types.ObjectId)}`,
  ].join('\n\n');
};

const staffDossier = async (userId: mongoose.Types.ObjectId): Promise<string> => {
  const user = await User.findById(userId).select('firstName lastName email phone role createdAt');
  if (!user) return 'User not found.';

  const history = await StaffAttendance.find({ userId }).sort({ date: -1 }).limit(10);
  const historyList =
    history.length === 0
      ? 'No attendance records.'
      : history.map((a) => `- ${fmtDate(a.date)}: ${a.status}${a.remarks ? ` (${a.remarks})` : ''}`).join('\n');

  return [
    `STAFF DOSSIER (full record)`,
    `Name: ${fullNameOf(user)} | role: ${user.role}${user.email ? ` | email: ${user.email}` : ''}${user.phone ? ` | phone: ${user.phone}` : ''}`,
    `Work attendance today (${today()}): ${await staffAttendanceToday(userId)}`,
    `Recent attendance:\n${historyList}`,
    `Payments:\n${await paymentsForUser(userId)}`,
  ].join('\n\n');
};

const parentDossier = async (parentId: mongoose.Types.ObjectId): Promise<string> => {
  const parent = await Parent.findById(parentId).populate('userId', 'firstName lastName email phone');
  if (!parent) return 'Parent not found.';

  const u = parent.userId as unknown as { firstName?: string; lastName?: string; email?: string; phone?: string } | null;
  const children = await Student.find({ parentId: parent._id })
    .populate('userId', 'firstName lastName')
    .populate('departmentId', 'name');

  const childBlocks: string[] = [];
  for (const child of children) {
    const cu = child.userId as unknown as { firstName?: string; lastName?: string } | null;
    const dept = (child.departmentId as unknown as { name?: string } | null)?.name || 'n/a';
    childBlocks.push(
      [
        `Child: ${fullNameOf(cu)} (level ${child.level || 'n/a'}, department: ${dept})`,
        `Marks:\n${await marksFor(child._id, 5)}`,
        `Attendance totals: ${await attendanceSummary(child._id)}`,
      ].join('\n')
    );
  }

  return [
    `PARENT DOSSIER (full record)`,
    `Name: ${fullNameOf(u)}${u?.email ? ` | email: ${u.email}` : ''}${parent.phone || u?.phone ? ` | phone: ${parent.phone || u?.phone}` : ''}`,
    `Occupation: ${parent.occupation || 'n/a'} | address: ${parent.address || 'n/a'}`,
    `Children (${children.length}):\n${childBlocks.length ? childBlocks.join('\n\n') : 'No children linked.'}`,
  ].join('\n\n');
};

const personDossier = async (person: PersonRef): Promise<string> => {
  switch (person.role) {
    case 'STUDENT': {
      const student = await Student.findOne({ userId: person.userId });
      return student ? await studentDossier(student._id) : 'No student profile linked.';
    }
    case 'TEACHER': {
      const teacher = await Teacher.findOne({ userId: person.userId });
      return teacher ? await teacherDossier(teacher._id) : 'No teacher profile linked.';
    }
    case 'PARENT': {
      const parent = await Parent.findOne({ userId: person.userId });
      return parent ? await parentDossier(parent._id) : 'No parent profile linked.';
    }
    default:
      return staffDossier(new mongoose.Types.ObjectId(person.userId));
  }
};

const studentDossier = async (studentId: mongoose.Types.ObjectId): Promise<string> => {
  const student = await Student.findById(studentId)
    .populate('userId', 'firstName lastName email phone')
    .populate('departmentId', 'name code');
  if (!student) return 'Student not found.';

  const u = student.userId as unknown as { firstName?: string; lastName?: string; email?: string; phone?: string } | null;
  const name = `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || 'Unknown student';
  const dept = student.departmentId as unknown as { name?: string; code?: string } | null;

  const enrollments = await Enrollment.find({ studentId }).populate({
    path: 'courseId',
    select: 'name code level term teacherId',
    populate: { path: 'teacherId', populate: { path: 'userId', select: 'firstName lastName' } },
  });
  const courseIds = enrollments
    .map((e) => (e.courseId as unknown as { _id?: mongoose.Types.ObjectId } | null)?._id)
    .filter((id): id is mongoose.Types.ObjectId => !!id);

  const courses =
    enrollments.length === 0
      ? 'No enrolled courses.'
      : enrollments
          .map((e) => {
            const c = e.courseId as unknown as {
              code?: string; name?: string; level?: string; term?: string;
              teacherId?: { userId?: { firstName?: string; lastName?: string } };
            };
            const t = c?.teacherId?.userId;
            const teacher = t ? ` | teacher: ${`${t.firstName || ''} ${t.lastName || ''}`.trim()}` : '';
            return `- ${c?.code || 'Course'} ${c?.name || ''} (level ${c?.level || 'n/a'}, ${c?.term || 'term n/a'})${teacher}`;
          })
          .join('\n');

  const marks = await Mark.find({ studentId }).sort({ term: 1, createdAt: 1 }).populate('courseId', 'name code');
  const marksList =
    marks.length === 0
      ? 'No marks recorded.'
      : marks
          .map((m) => {
            const c = m.courseId as unknown as { code?: string; name?: string };
            const max = m.totalScore ? `/${m.totalScore}` : '';
            const pct = m.totalScore ? ` (${Math.round((m.score / m.totalScore) * 100)}%)` : '';
            const grade = m.grade ? ` grade ${m.grade}` : '';
            const term = m.term ? ` [${m.term}${m.academicYear ? ` ${m.academicYear}` : ''}]` : '';
            return `- ${c?.code || 'Course'} ${c?.name || ''}: ${m.score}${max}${pct}${grade}${term}`;
          })
          .join('\n');

  const graded = marks.filter((m) => typeof m.totalScore === 'number' && m.totalScore > 0);
  const average =
    graded.length === 0
      ? 'No graded marks to average.'
      : `${Math.round((graded.reduce((sum, m) => sum + m.score / (m.totalScore as number), 0) / graded.length) * 100)}% across ${graded.length} graded mark(s)`;

  const discipline = await Discipline.find({ studentId }).sort({ date: -1 });
  const disciplineList =
    discipline.length === 0
      ? 'No discipline records.'
      : discipline
          .map((d) => {
            const detail = [d.severity ? `severity ${d.severity}` : '', d.action ? `action: ${d.action}` : '', d.marksDeducted ? `-${d.marksDeducted} marks` : '']
              .filter(Boolean)
              .join(', ');
            return `- ${fmtDate(d.date)}: ${d.incident}${detail ? ` (${detail})` : ''}`;
          })
          .join('\n');

  const submissions = await Submission.find({ studentId })
    .populate({ path: 'assignmentId', select: 'title dueDate courseId', populate: { path: 'courseId', select: 'code' } })
    .sort({ submittedAt: -1 });
  const submissionList =
    submissions.length === 0
      ? 'No assignment submissions.'
      : submissions
          .map((s) => {
            const a = s.assignmentId as unknown as { title?: string; dueDate?: Date; courseId?: { code?: string } } | null;
            const gradedText = s.score != null ? `scored ${s.score}` : 'not graded';
            return `- ${fmtDate(s.submittedAt)} ${a?.title || 'Assignment'}${a?.courseId?.code ? ` (${a.courseId.code})` : ''}: ${gradedText}`;
          })
          .join('\n');

  const examSubmissions = await ExamSubmission.find({ studentId })
    .populate({ path: 'examId', select: 'title examDate courseId', populate: { path: 'courseId', select: 'code' } })
    .sort({ submittedAt: -1 });
  const examList =
    examSubmissions.length === 0
      ? 'No exam submissions.'
      : examSubmissions
          .map((s) => {
            const e = s.examId as unknown as { title?: string; examDate?: Date; courseId?: { code?: string } } | null;
            const gradedText = s.score != null ? `scored ${s.score}` : 'not graded';
            return `- ${fmtDate(e?.examDate)} ${e?.title || 'Exam'}${e?.courseId?.code ? ` (${e.courseId.code})` : ''}: ${gradedText}`;
          })
          .join('\n');

  const payments = await StudentPayment.find({ studentId }).sort({ year: -1, createdAt: -1 });
  const paymentList =
    payments.length === 0
      ? 'No fee/payment records.'
      : payments
          .map((p) => `- ${p.year} ${p.term} ${p.type}: paid ${p.amountPaid}/${p.amount}${p.paidAt ? ` on ${fmtDate(p.paidAt)}` : ''}`)
          .join('\n');

  const notes = await Note.find({ courseId: { $in: courseIds } }).sort({ createdAt: -1 }).limit(8).populate('courseId', 'code');
  const noteList =
    notes.length === 0
      ? 'No course notes.'
      : notes.map((n) => `- ${(n.courseId as unknown as { code?: string } | null)?.code || ''} ${n.title}`.trim()).join('\n');

  const parentInfo = student.parentId ? await parentSummary(student.parentId as mongoose.Types.ObjectId) : 'Not linked to a parent record.';

  return [
    `STUDENT DOSSIER (full record)`,
    `Name: ${name}${u?.email ? ` | email: ${u.email}` : ''}${student.phone || u?.phone ? ` | phone: ${student.phone || u?.phone}` : ''}`,
    `Level: ${student.level || 'n/a'} | department: ${dept?.name || 'n/a'}${dept?.code ? ` (${dept.code})` : ''} | gender: ${student.gender || 'n/a'} | date of birth: ${fmtDate(student.dateOfBirth)} | passed level: ${student.passedLevel ? 'yes' : 'no'}`,
    `Address: ${student.address || 'n/a'}`,
    `Parent/guardian: ${parentInfo}`,
    `Enrolled courses:\n${courses}`,
    `Overall academic average: ${average}`,
    `All marks:\n${marksList}`,
    `Attendance totals: ${await attendanceSummary(student._id)}`,
    `Discipline:\n${disciplineList}`,
    `Assignment submissions:\n${submissionList}`,
    `Exam submissions:\n${examList}`,
    `Fees/payments:\n${paymentList}`,
    `Course notes available:\n${noteList}`,
    `Latest announcements:\n${await listAnnouncements(3)}`,
  ].join('\n\n');
};

const staffContext = async (role: string, message = ''): Promise<string> => {
  const counts = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    Course.countDocuments(),
    Announcement.countDocuments(),
  ]);

  const todayAttendance: { _id: string; count: number }[] = await Attendance.aggregate([
    { $match: { date: { $gte: startOfToday() } } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const attendance =
    todayAttendance.length === 0 ? 'No attendance recorded today.' : todayAttendance.map((r) => `${r._id}: ${r.count}`).join(', ');

  const canLookupPeople = PERSON_LOOKUP_ROLES.includes(role);

  const lines = [
    `Role: ${role} (school staff).`,
    `Totals: ${counts[0]} students, ${counts[1]} teachers, ${counts[2]} courses, ${counts[3]} announcements.`,
    `Today's attendance: ${attendance}`,
    `Latest announcements:\n${await listAnnouncements(5)}`,
  ];

  if (role === 'BURSAR') {
    const transactions = await Transaction.find().sort({ date: -1 }).limit(5).select('type amount category description date');
    const txList =
      transactions.length === 0
        ? 'No transactions recorded.'
        : transactions.map((t) => `- ${fmtDate(t.date)} ${t.type} ${t.amount} (${t.category || 'n/a'}): ${t.description || ''}`).join('\n');
    lines.push(`Recent transactions:\n${txList}`);
  }

  if (canLookupPeople) {
    lines.push(
      `Person lookup: ENABLED for your role (administrator). You may request full details about ANY person in the system - student, teacher, parent or staff member (including their work attendance). Matched records are attached below. If the user names someone and no record is attached, ask for the full name; if several people match, ask which one is meant.`
    );

    if (message.trim()) {
      const matches = matchPeople(await loadPeopleIndex(), message);
      if (matches.length === 1) {
        lines.push(await personDossier(matches[0]));
      } else if (matches.length > 1 && matches.length <= 3) {
        for (const match of matches) lines.push(await personDossier(match));
      } else if (matches.length > 3) {
        lines.push(
          `Several people match the request. Ask the user which one they mean before answering:\n${matches
            .slice(0, 15)
            .map(describePersonRef)
            .join('\n')}`
        );
      }
    }
  }

  return lines.join('\n\n');
};

export const buildAgentContext = async (userId: string, role: string, message = ''): Promise<string> => {
  switch (role) {
    case 'STUDENT':
      return studentContext(userId);
    case 'TEACHER':
      return teacherContext(userId);
    case 'PARENT':
      return parentContext(userId);
    default:
      return staffContext(role, message);
  }
};
