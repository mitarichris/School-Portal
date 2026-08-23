import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { schoolhubApp, connectDB } from './app';

dotenv.config();

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    const server = express();
    server.use('/uploads', express.static(path.join(__dirname, '../uploads')));
    server.use('/api', schoolhubApp);
    server.listen(PORT, () => {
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
