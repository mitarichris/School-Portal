import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Course from '../src/models/Course';
import Student from '../src/models/Student';
import Enrollment from '../src/models/Enrollment';

dotenv.config();

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  await Enrollment.collection.dropIndex('studentId_1_courseId_1').catch(() => {});
  await Enrollment.collection.createIndex({ studentId: 1, courseId: 1 }, { unique: true });

  const courses = await Course.find({ level: { $exists: true, $ne: null }, departmentIds: { $exists: true, $ne: [] } });
  const students = await Student.find({ level: { $exists: true, $ne: null }, departmentId: { $exists: true, $ne: null } });

  let removed = 0;
  let added = 0;

  for (const course of courses) {
    const deptIds = (course.departmentIds || []).map((d: mongoose.Types.ObjectId) => d.toString());
    const matchingStudentIds = new Set(
      students
        .filter((s) => s.level === course.level && s.departmentId && deptIds.includes(s.departmentId.toString()))
        .map((s) => s._id.toString())
    );

    const existingEnrollments = await Enrollment.find({ courseId: course._id });
    for (const enrollment of existingEnrollments) {
      if (!matchingStudentIds.has(enrollment.studentId.toString())) {
        await Enrollment.findByIdAndDelete(enrollment._id);
        removed++;
      }
    }

    const studentsToEnroll = students.filter(
      (s) => s.level === course.level && s.departmentId && deptIds.includes(s.departmentId.toString())
    );
    if (studentsToEnroll.length) {
      const result = await Enrollment.bulkWrite(
        studentsToEnroll.map((s) => ({
          updateOne: {
            filter: { studentId: s._id, courseId: course._id },
            update: { $setOnInsert: { studentId: s._id, courseId: course._id } },
            upsert: true,
          },
        }))
      );
      added += result.upsertedCount;
    }
  }

  console.log(`\nEnrollment sync complete:`);
  console.log(`  Removed ${removed} stale enrollments`);
  console.log(`  Added ${added} missing enrollments`);

  const courseCounts = await Enrollment.aggregate([
    {
      $lookup: { from: 'courses', localField: 'courseId', foreignField: '_id', as: 'course' },
    },
    { $unwind: '$course' },
    { $group: { _id: { code: '$course.code', name: '$course.name', level: '$course.level', dept: '$course.departmentIds' }, count: { $sum: 1 } } },
    { $sort: { '_id.level': 1, '_id.code': 1 } },
  ]);

  console.log('\nEnrollment counts per course:');
  for (const item of courseCounts) {
    console.log(`  ${item._id.code} (${item._id.name}) [${item._id.level || 'N/A'}]: ${item.count} enrollments`);
  }

  await mongoose.disconnect();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
