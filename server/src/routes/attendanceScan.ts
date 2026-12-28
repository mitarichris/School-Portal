import { Router } from 'express';
import { getQrSetting, refreshQrToken, updateQrSetting, scanStaffAttendance, scanTeacherAttendance, getMyStaffScanStatus, getMyTeacherScanStatus } from '../controllers/attendanceScanController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);
router.get('/qr', authorize('ADMIN'), getQrSetting);
router.post('/qr/refresh', authorize('ADMIN'), refreshQrToken);
router.put('/qr/settings', authorize('ADMIN'), updateQrSetting);
router.get('/scan/me', authorize('DOS', 'DOD', 'BURSAR', 'TEACHER'), (req, res, next) => {
  const role = (req as any).user?.role;
  if (role === 'TEACHER') return getMyTeacherScanStatus(req as any, res);
  return getMyStaffScanStatus(req as any, res);
});
router.post('/scan', authorize('DOS', 'DOD', 'BURSAR', 'TEACHER'), (req, res, next) => {
  const role = (req as any).user?.role;
  if (role === 'TEACHER') return scanTeacherAttendance(req as any, res);
  return scanStaffAttendance(req as any, res);
});

export default router;
