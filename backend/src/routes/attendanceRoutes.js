import express from 'express';
import {
  markAttendance,
  editAttendance,
  getClassAttendance,
  getStudentAttendance,
  sendMessage,
  getMessages,
} from '../controllers/attendanceController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.post('/mark', authMiddleware, roleMiddleware(['teacher']), markAttendance);
router.put('/:recordId', authMiddleware, roleMiddleware(['teacher']), editAttendance);
router.get('/class/:classId', authMiddleware, roleMiddleware(['teacher']), getClassAttendance);
router.get('/student', authMiddleware, roleMiddleware(['student']), getStudentAttendance);
router.post('/messages', authMiddleware, roleMiddleware(['teacher']), sendMessage);
router.get('/messages', authMiddleware, roleMiddleware(['student']), getMessages);

export default router;
