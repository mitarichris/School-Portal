import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Course from '../src/models/Course';
import Department from '../src/models/Department';
import Teacher from '../src/models/Teacher';
import Student from '../src/models/Student';
import Enrollment from '../src/models/Enrollment';

dotenv.config();

const LEVELS = ['Level 3', 'Level 4', 'Level 5'];
const TRADES = ['SWD', 'NIT', 'CSA', 'MUP'];
const SUBJECTS = [
  { abbr: 'ENG', name: 'ENGLISH', teacherEmail: 'english@schoolhub.com' },
  { abbr: 'KIN', name: 'KINYARWANDA', teacherEmail: 'kinyarwanda@schoolhub.com' },
  { abbr: 'PHY', name: 'PHYSICS', teacherEmail: 'physics@schoolhub.com' },
  { abbr: 'MAT', name: 'MATHEMATICS', teacherEmail: 'math@schoolhub.com' },
];

const codeFor = (abbr: string, level: string, trade: string) =>
  `${abbr}${level.replace('Level ', '')}-${trade}`;

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  const departments = await Department.find({});
  const deptByCode = new Map<string, mongoose.Types.ObjectId>(
    departments.map((d) => [d.code, d._id])
  );

  const db = mongoose.connection.db;
  const subjectTeachers = new Map<string, mongoose.Types.ObjectId>();
  for (const s of SUBJECTS) {
    const user = await db!.collection('users').findOne({ email: s.teacherEmail });
    if (!user) throw new Error(`No user found for ${s.teacherEmail}`);
    const teacher = await Teacher.findOne({ userId: user._id });
    if (!teacher) throw new Error(`No teacher found for ${s.teacherEmail}`);
    subjectTeachers.set(s.name, teacher._id);
  }

  const sharedAbbr = SUBJECTS.map((s) => s.abbr).join('|');
  const sharedPattern = new RegExp(`^(${sharedAbbr})[345]$`);

  const sharedCourses = await Course.find({ code: sharedPattern });
  for (const course of sharedCourses) {
    const lvl = course.level?.replace('Level ', '') || '';
    const abbr = course.code.slice(0, 3);
    const newCode = codeFor(abbr, lvl, 'SWD');
    await Course.updateOne({ _id: course._id }, { $set: { code: newCode, departmentIds: [deptByCode.get('SWD')!] } });
  }

  let created = 0;
  let updated = 0;
  for (const level of LEVELS) {
    for (const trade of TRADES) {
      for (const s of SUBJECTS) {
        const code = codeFor(s.abbr, level, trade);
        const course = await Course.findOneAndUpdate(
          { code },
          {
            $set: {
              name: s.name,
              code,
              description: `${s.name} (Compulsory)`,
              credits: 3,
              level,
              departmentIds: [deptByCode.get(trade)!],
              teacherId: subjectTeachers.get(s.name)!,
            },
          },
          { upsert: true, new: true }
        );
        if (!course) throw new Error(`Failed to upsert course ${code}`);
        if (course.createdAt && Date.now() - new Date(course.createdAt).getTime() < 60_000) {
          created++;
        } else {
          updated++;
        }
        await Teacher.updateOne(
          { _id: subjectTeachers.get(s.name)! },
          { $addToSet: { courseIds: course._id } }
        );
      }
    }
  }

  const courses = await Course.find({ code: { $in: LEVELS.flatMap((l) => TRADES.flatMap((t) => SUBJECTS.map((s) => codeFor(s.abbr, l, t)))) } });
  const courseByCode = new Map(courses.map((c) => [c.code, c._id]));

  const students = await Student.find({ level: { $in: LEVELS }, departmentId: { $exists: true } });
  const enrollmentOps = [];
  for (const st of students) {
    const tradeCode = [...deptByCode.entries()].find(([, id]) => id.toString() === st.departmentId!.toString())?.[0];
    if (!tradeCode) continue;
    for (const s of SUBJECTS) {
      const courseId = courseByCode.get(codeFor(s.abbr, st.level!, tradeCode));
      if (!courseId) continue;
      enrollmentOps.push({
        updateOne: {
          filter: { studentId: st._id, courseId },
          update: { $setOnInsert: { studentId: st._id, courseId } },
          upsert: true,
        },
      });
    }
  }
  if (enrollmentOps.length) await Enrollment.bulkWrite(enrollmentOps);

  console.log(`Common courses ready: ${LEVELS.length * TRADES.length * SUBJECTS.length} courses (${TRADES.length} trades x ${LEVELS.length} levels x ${SUBJECTS.length} subjects)`);
  console.log(`Enrolled ${students.length} students (${enrollmentOps.length} enrollments)`);

  await mongoose.disconnect();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
