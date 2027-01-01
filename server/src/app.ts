import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { BRAND } from './brand';

// Global JSON defaults: include virtuals (adds `id` alongside `_id`) on every
// document, independent of schema/plugin registration order.
mongoose.set('toJSON', { virtuals: true });
mongoose.set('toObject', { virtuals: true });

mongoose.plugin((schema) => {
  schema.set('toJSON', { virtuals: true });
  schema.set('toObject', { virtuals: true });
});

import authRoutes from './routes/auth';
import agentRoutes from './routes/agent';
import userRoutes from './routes/users';
import studentRoutes from './routes/students';
import teacherRoutes from './routes/teachers';
import parentRoutes from './routes/parents';
import departmentRoutes from './routes/departments';
import courseRoutes from './routes/courses';
import enrollmentRoutes from './routes/enrollments';
import noteRoutes from './routes/notes';
import assignmentRoutes from './routes/assignments';
import examRoutes from './routes/exams';
import markRoutes from './routes/marks';
import attendanceRoutes from './routes/attendance';
import disciplineRoutes from './routes/discipline';
import suggestionRoutes from './routes/suggestions';
import announcementRoutes from './routes/announcements';
import timetableRoutes from './routes/timetables';
import teacherAttendanceRoutes from './routes/teacherAttendance';
import staffAttendanceRoutes from './routes/staffAttendance';
import attendanceScanRoutes from './routes/attendanceScan';
import leaveRequestRoutes from './routes/leaveRequests';
import transactionRoutes from './routes/transactions';
import budgetRoutes from './routes/budgets';
import staffPaymentRoutes from './routes/staffPayments';
import studentPaymentRoutes from './routes/studentPayments';
import Teacher from './models/Teacher';
import { generateUniquePhone } from './utils/phone';
import { ensureRwandaHolidays } from './utils/holidays';
import calendarRoutes from './routes/calendar';

export const schoolhubApp = express();

schoolhubApp.use(cors());
schoolhubApp.use(express.json({ limit: '50mb' }));
schoolhubApp.use(express.urlencoded({ extended: true, limit: '50mb' }));

schoolhubApp.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: `${BRAND.name} API is running` });
});

schoolhubApp.use('/auth', authRoutes);
schoolhubApp.use('/agent', agentRoutes);
schoolhubApp.use('/users', userRoutes);
schoolhubApp.use('/students', studentRoutes);
schoolhubApp.use('/teachers', teacherRoutes);
schoolhubApp.use('/parents', parentRoutes);
schoolhubApp.use('/departments', departmentRoutes);
schoolhubApp.use('/courses', courseRoutes);
schoolhubApp.use('/enrollments', enrollmentRoutes);
schoolhubApp.use('/notes', noteRoutes);
schoolhubApp.use('/assignments', assignmentRoutes);
schoolhubApp.use('/exams', examRoutes);
schoolhubApp.use('/marks', markRoutes);
schoolhubApp.use('/attendance', attendanceRoutes);
schoolhubApp.use('/discipline', disciplineRoutes);
schoolhubApp.use('/suggestions', suggestionRoutes);
schoolhubApp.use('/announcements', announcementRoutes);
schoolhubApp.use('/timetables', timetableRoutes);
schoolhubApp.use('/teacher-attendance', teacherAttendanceRoutes);
schoolhubApp.use('/staff-attendance', staffAttendanceRoutes);
schoolhubApp.use('/attendance-scan', attendanceScanRoutes);
schoolhubApp.use('/leave-requests', leaveRequestRoutes);
schoolhubApp.use('/calendar', calendarRoutes);
schoolhubApp.use('/transactions', transactionRoutes);
schoolhubApp.use('/budgets', budgetRoutes);
schoolhubApp.use('/staff-payments', staffPaymentRoutes);
schoolhubApp.use('/student-payments', studentPaymentRoutes);

schoolhubApp.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : undefined,
  });
});

let dbPromise: Promise<typeof mongoose> | null = null;
let maintenanceStarted = false;

// Runs once per process in the background so login/API requests never wait on it.
const runPostConnectMaintenance = (): void => {
  if (maintenanceStarted) return;
  maintenanceStarted = true;

  void (async () => {
    try {
      await ensureRwandaHolidays();
    } catch (e) { console.log('Rwanda holidays seed skipped:', (e as Error).message); }
    try {
      const col = mongoose.connection.db!.collection('staffpayments');
      const result = await col.updateMany(
        { teacherId: { $exists: true } },
        [{ $set: { userId: '$teacherId' } }, { $unset: 'teacherId' }]
      );
      if (result.modifiedCount > 0) console.log(`Migrated ${result.modifiedCount} staff payments from teacherId to userId`);
    } catch (e) { console.log('Staff payment migration skipped:', (e as Error).message); }
    try {
      const missing = await Teacher.find({
        $or: [{ phone: null }, { phone: '' }, { phone: { $regex: '^\\+267' } }],
      });
      for (const t of missing) {
        // eslint-disable-next-line no-await-in-loop
        t.phone = await generateUniquePhone();
        // eslint-disable-next-line no-await-in-loop
        await t.save();
      }
      if (missing.length > 0) console.log(`Assigned unique phone numbers to ${missing.length} teachers`);
    } catch (e) { console.log('Teacher phone migration skipped:', (e as Error).message); }
  })().catch((e) => console.log('Post-connect maintenance error:', (e as Error).message));
};

export const connectDB = (): Promise<typeof mongoose> => {
  if (!dbPromise) {
    dbPromise = mongoose
      .connect(process.env.DATABASE_URL!)
      .then(() => {
        console.log('Connected to MongoDB');
        runPostConnectMaintenance();
        return mongoose;
      })
      .catch((err) => {
        dbPromise = null;
        throw err;
      });
  }
  return dbPromise;
};
