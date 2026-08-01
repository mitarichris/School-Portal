import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User';
import Student from './models/Student';
import Teacher from './models/Teacher';
import Parent from './models/Parent';
import Department from './models/Department';
import Class from './models/Class';
import Subject from './models/Subject';
import Course from './models/Course';
import Enrollment from './models/Enrollment';

dotenv.config();

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  console.log('Connected to MongoDB');

  const hashedPassword = await bcrypt.hash('password123', 12);

  const adminUser = await User.findOneAndUpdate(
    { email: 'admin@schoolhub.com' },
    { $setOnInsert: { email: 'admin@schoolhub.com', password: hashedPassword, firstName: 'System', lastName: 'Admin', role: 'ADMIN' } },
    { upsert: true, new: true }
  );

  const teacherUser = await User.findOneAndUpdate(
    { email: 'teacher@schoolhub.com' },
    { $setOnInsert: { email: 'teacher@schoolhub.com', password: hashedPassword, firstName: 'John', lastName: 'Teacher', role: 'TEACHER' } },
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

  const scienceDept = await Department.findOneAndUpdate(
    { code: 'SCI' },
    { $setOnInsert: { name: 'Science', code: 'SCI', description: 'Science Department' } },
    { upsert: true, new: true }
  );

  const mathDept = await Department.findOneAndUpdate(
    { code: 'MATH' },
    { $setOnInsert: { name: 'Mathematics', code: 'MATH', description: 'Mathematics Department' } },
    { upsert: true, new: true }
  );

  const class10 = await Class.findOneAndUpdate(
    { name: 'Grade 10' },
    { $setOnInsert: { name: 'Grade 10', section: 'A', capacity: 40 } },
    { upsert: true, new: true }
  );

  const class11 = await Class.findOneAndUpdate(
    { name: 'Grade 11' },
    { $setOnInsert: { name: 'Grade 11', section: 'A', capacity: 35 } },
    { upsert: true, new: true }
  );

  const physics = await Subject.findOneAndUpdate(
    { code: 'PHY' },
    { $setOnInsert: { name: 'Physics', code: 'PHY', description: 'Physics', credits: 4, departmentId: scienceDept._id } },
    { upsert: true, new: true }
  );

  const chemistry = await Subject.findOneAndUpdate(
    { code: 'CHEM' },
    { $setOnInsert: { name: 'Chemistry', code: 'CHEM', description: 'Chemistry', credits: 4, departmentId: scienceDept._id } },
    { upsert: true, new: true }
  );

  const algebra = await Subject.findOneAndUpdate(
    { code: 'ALG' },
    { $setOnInsert: { name: 'Algebra', code: 'ALG', description: 'Algebra', credits: 3, departmentId: mathDept._id } },
    { upsert: true, new: true }
  );

  await Teacher.findOneAndUpdate(
    { userId: teacherUser._id },
    { $setOnInsert: { userId: teacherUser._id, qualification: 'PhD in Physics', departmentId: scienceDept._id } },
    { upsert: true, new: true }
  );

  await Student.findOneAndUpdate(
    { userId: studentUser._id },
    { $setOnInsert: { userId: studentUser._id, classId: class10._id, gender: 'Female' } },
    { upsert: true, new: true }
  );

  const parent = await Parent.findOneAndUpdate(
    { userId: parentUser._id },
    { $setOnInsert: { userId: parentUser._id, phone: '+1234567890' } },
    { upsert: true, new: true }
  );

  await Student.findOneAndUpdate(
    { userId: studentUser._id },
    { parentId: parent._id }
  );

  const course1 = await Course.create({
    name: 'Physics 101', code: 'PHY101', description: 'Intro to Physics', credits: 4,
    semester: 'Semester 1', teacherId: (await Teacher.findOne({ userId: teacherUser._id }))!._id, subjectId: physics._id,
  });

  const course2 = await Course.create({
    name: 'Chemistry 101', code: 'CHEM101', description: 'Intro to Chemistry', credits: 4,
    semester: 'Semester 1', teacherId: (await Teacher.findOne({ userId: teacherUser._id }))!._id, subjectId: chemistry._id,
  });

  await Enrollment.create({
    studentId: (await Student.findOne({ userId: studentUser._id }))!._id,
    courseId: course1._id,
  });

  console.log('Seed data created successfully');
  console.log('Admin: admin@schoolhub.com / password123');
  console.log('Teacher: teacher@schoolhub.com / password123');
  console.log('Student: student@schoolhub.com / password123');
  console.log('Parent: parent@schoolhub.com / password123');

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
