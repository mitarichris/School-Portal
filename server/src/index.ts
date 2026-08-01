import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';

mongoose.plugin((schema) => {
  schema.set('toJSON', { virtuals: true });
  schema.set('toObject', { virtuals: true });
});

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import studentRoutes from './routes/students';
import teacherRoutes from './routes/teachers';
import parentRoutes from './routes/parents';
import classRoutes from './routes/classes';
import departmentRoutes from './routes/departments';
import subjectRoutes from './routes/subjects';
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

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'SchoolHub API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/marks', markRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/discipline', disciplineRoutes);
app.use('/api/suggestions', suggestionRoutes);
app.use('/api/announcements', announcementRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : undefined,
  });
});

mongoose
  .connect(process.env.DATABASE_URL!)
  .then(() => {
    console.log('Connected to MongoDB Atlas');
    app.listen(PORT, () => {
      console.log(`SchoolHub API running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});
