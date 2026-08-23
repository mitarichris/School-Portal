import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User';
import Student from './models/Student';
import Teacher from './models/Teacher';
import Parent from './models/Parent';
import Department from './models/Department';
import Course from './models/Course';
import Enrollment from './models/Enrollment';

dotenv.config();

const SUBJECTS = [
  { prefix: 'KIN', name: 'Kinyarwanda', qualification: 'BA in Kinyarwanda' },
  { prefix: 'ENG', name: 'English', qualification: 'BA in English' },
  { prefix: 'MAT', name: 'Mathematics', qualification: 'BSc in Mathematics' },
  { prefix: 'PHY', name: 'Physics', qualification: 'BSc in Physics' },
];

const LEVELS = ['Level 3', 'Level 4', 'Level 5'];
const TRADES = [
  { code: 'SWD', name: 'Software Development' },
  { code: 'NIT', name: 'Networking and Internet Technology' },
  { code: 'CSA', name: 'Computer System and Architecture' },
  { code: 'MUP', name: 'Multimedia and Production' },
];

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  const hashedPassword = await bcrypt.hash('password123', 12);

  const adminUser = await User.findOneAndUpdate(
    { email: 'admin@schoolhub.com' },
    { $setOnInsert: { email: 'admin@schoolhub.com', password: hashedPassword, role: 'ADMIN' }, $set: { firstName: 'Admin', lastName: 'User', phone: '+250788000001' } },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'dos@schoolhub.com' },
    { $setOnInsert: { email: 'dos@schoolhub.com', password: hashedPassword, firstName: 'Dean', lastName: 'Of Studies', role: 'DOS' }, $set: { phone: '+250788000002' } },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'dod@schoolhub.com' },
    { $setOnInsert: { email: 'dod@schoolhub.com', password: hashedPassword, firstName: 'Dean', lastName: 'Of Discipline', role: 'DOD' }, $set: { phone: '+250788000003' } },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'bursar@schoolhub.com' },
    { $setOnInsert: { email: 'bursar@schoolhub.com', password: hashedPassword, firstName: 'Bursar', lastName: 'School', role: 'BURSAR' }, $set: { phone: '+250788000004' } },
    { upsert: true, new: true }
  );

  const studentUser = await User.findOneAndUpdate(
    { email: 'student@schoolhub.com' },
    { $setOnInsert: { email: 'student@schoolhub.com', password: hashedPassword, firstName: 'Jane', lastName: 'Student', role: 'STUDENT' } },
    { upsert: true, new: true }
  );

  const parentUser = await User.findOneAndUpdate(
    { email: 'parent@schoolhub.com' },
    { $setOnInsert: { email: 'parent@schoolhub.com', password: hashedPassword, firstName: 'Bob', lastName: 'Parent', role: 'PARENT' } },
    { upsert: true, new: true }
  );

  const departments: Record<string, any> = {};
  for (const trade of TRADES) {
    departments[trade.code] = await Department.findOneAndUpdate(
      { code: trade.code },
      { $setOnInsert: { name: trade.name, code: trade.code, description: trade.name + ' Trade' } },
      { upsert: true, new: true }
    );
  }

  let teacherCount = 0;
  let courseCount = 0;

  for (const level of LEVELS) {
    const levelNum = level.replace('Level ', '');

    for (const trade of TRADES) {
      for (const subject of SUBJECTS) {
        const courseCode = `${subject.prefix}${levelNum}-${trade.code}`;
        const courseName = `${subject.name} ${level} ${trade.code}`;

        const existingCourse = await Course.findOne({ code: courseCode });
        if (existingCourse) {
          courseCount++;
          continue;
        }

        const userEmail = `${subject.prefix.toLowerCase()}${levelNum}${trade.code.toLowerCase()}@schoolhub.com`;
        const user = await User.findOneAndUpdate(
          { email: userEmail },
          { $setOnInsert: { email: userEmail, password: hashedPassword, firstName: 'Teacher', lastName: `${subject.name} ${level} ${trade.code}`, role: 'TEACHER' } },
          { upsert: true, new: true }
        );

        const teacher = await Teacher.findOneAndUpdate(
          { userId: user._id },
          { $setOnInsert: { userId: user._id, qualification: subject.qualification, departmentId: departments[trade.code]._id } },
          { upsert: true, new: true }
        );

        await Course.findOneAndUpdate(
          { code: courseCode },
          { $setOnInsert: { name: courseName, code: courseCode, level, departmentIds: [departments[trade.code]._id], teacherId: teacher._id } },
          { upsert: true, new: true }
        );

        teacherCount++;
        courseCount++;
      }
    }
  }

  const parent = await Parent.findOneAndUpdate(
    { userId: parentUser._id },
    { $setOnInsert: { userId: parentUser._id, phone: '+1234567890' } },
    { upsert: true, new: true }
  );

  await Student.findOneAndUpdate(
    { userId: studentUser._id },
    { $setOnInsert: { userId: studentUser._id, gender: 'Female', parentId: parent._id } },
    { upsert: true, new: true }
  );

  console.log('Seed data created successfully');
  console.log(`Created ${teacherCount} teachers and ${courseCount} courses`);
  console.log('Admin: admin@schoolhub.com / password123');
  console.log('DOS: dos@schoolhub.com / password123');
  console.log('DOD: dod@schoolhub.com / password123');
  console.log('Bursar: bursar@schoolhub.com / password123');
  console.log('Student: student@schoolhub.com / password123');
  console.log('Parent: parent@schoolhub.com / password123');

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
