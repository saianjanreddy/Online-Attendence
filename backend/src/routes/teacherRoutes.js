import express from 'express';
import multer from 'multer';
import {
  uploadStudents,
  getStudents,
  createClass,
  getClasses,
  uploadTimetable,
  getTimetable,
} from '../controllers/teacherController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload-students', authMiddleware, roleMiddleware(['teacher']), upload.single('file'), uploadStudents);
router.get('/students', authMiddleware, roleMiddleware(['teacher']), getStudents);
router.post('/classes', authMiddleware, roleMiddleware(['teacher']), createClass);
router.get('/classes', authMiddleware, roleMiddleware(['teacher']), getClasses);
router.post('/timetable', authMiddleware, roleMiddleware(['teacher']), upload.single('file'), uploadTimetable);
router.get('/timetable', authMiddleware, getTimetable);

export default router;
