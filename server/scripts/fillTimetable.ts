import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Teacher from '../src/models/Teacher';
import Course from '../src/models/Course';
import Timetable from '../src/models/Timetable';

dotenv.config();

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const TIME_SLOTS = [
  { startTime: '08:00', endTime: '09:00' },
  { startTime: '09:00', endTime: '10:00' },
  { startTime: '10:00', endTime: '11:00' },
  { startTime: '11:00', endTime: '12:00' },
  { startTime: '13:00', endTime: '14:00' },
  { startTime: '14:00', endTime: '15:00' },
  { startTime: '15:00', endTime: '16:00' },
];

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  const teachers = await Teacher.find({}).populate('userId', 'firstName lastName');
  console.log(`Found ${teachers.length} teachers`);

  const existingEntries = await Timetable.find({});
  const teacherScheduledCourses = new Map<string, Set<string>>();
  const usedSlots = new Set<string>();

  for (const e of existingEntries) {
    const tid = e.teacherId.toString();
    if (!teacherScheduledCourses.has(tid)) teacherScheduledCourses.set(tid, new Set());
    teacherScheduledCourses.get(tid)!.add(e.courseId.toString());
    usedSlots.add(`${e.day}-${e.startTime}`);
  }

  let slotIndex = 0;
  let dayIndex = 0;

  const nextSlot = () => {
    for (let tries = 0; tries < 500; tries++) {
      const day = DAYS[dayIndex % DAYS.length];
      const slot = TIME_SLOTS[slotIndex % TIME_SLOTS.length];
      const key = `${day}-${slot.startTime}`;
      if (!usedSlots.has(key)) {
        usedSlots.add(key);
        return { day, ...slot };
      }
      dayIndex++;
      if (dayIndex % DAYS.length === 0) slotIndex++;
    }
    return null;
  };

  let created = 0;
  let teachersWithSessions = 0;
  let teachersSkipped = 0;

  for (const teacher of teachers) {
    const name = teacher.userId && typeof teacher.userId === 'object'
      ? `${(teacher.userId as any).firstName} ${(teacher.userId as any).lastName}`
      : teacher._id.toString();

    let courses = await Course.find({ teacherId: teacher._id });
    if (courses.length === 0 && teacher.courseIds && teacher.courseIds.length > 0) {
      courses = await Course.find({ _id: { $in: teacher.courseIds } });
    }

    if (courses.length === 0) {
      console.log(`SKIP ${name}: no courses assigned`);
      teachersSkipped++;
      continue;
    }

    const scheduled = teacherScheduledCourses.get(teacher._id.toString()) || new Set();
    const unscheduled = courses.filter((c) => !scheduled.has(c._id.toString()));

    if (unscheduled.length === 0) {
      teachersWithSessions++;
      continue;
    }

    console.log(`${name}: ${unscheduled.length} unscheduled course(s) -> ${unscheduled.map((c) => c.code).join(', ')}`);

    for (const course of unscheduled) {
      const deptIds: mongoose.Types.ObjectId[] = course.departmentIds && course.departmentIds.length > 0
        ? course.departmentIds
        : teacher.departmentId
          ? [teacher.departmentId]
          : [];

      if (deptIds.length === 0) {
        console.log(`  SKIP ${course.code}: no department`);
        continue;
      }

      const slot = nextSlot();
      if (!slot) {
        console.log(`  SKIP ${course.code}: no available slot`);
        continue;
      }

      try {
        await Timetable.create({
          departmentId: deptIds[0],
          level: course.level || 'Level 3',
          day: slot.day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          courseId: course._id,
          teacherId: teacher._id,
        });
        console.log(`  CREATED ${course.code} -> ${slot.day} ${slot.startTime}-${slot.endTime}`);
        created++;
      } catch (err: any) {
        if (err.code === 11000) {
          console.log(`  SKIP ${course.code}: slot already taken`);
        } else {
          console.log(`  ERROR ${course.code}: ${err.message}`);
        }
      }
    }

    teachersWithSessions++;
  }

  console.log(`\nDone. Created ${created} new entries.`);
  console.log(`${teachersWithSessions} teachers now have sessions.`);
  console.log(`${teachersSkipped} teachers skipped (no courses).`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
