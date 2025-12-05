import { Student, Class, Timetable, Attendance, Message } from '../models/index.js';
import { Teacher } from '../models/User.js';
import pool from '../config/database.js';
import fs from 'fs';

export const uploadStudents = async (req, res) => {
  try {
    const { classId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const students = [];
    const fileContent = file.buffer.toString('utf-8');
    const lines = fileContent.split('\n').filter((line) => line.trim());

    // Skip header if present
    const startIndex = lines[0].toLowerCase().includes('roll_number') ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim());
      if (parts.length >= 3) {
        students.push({
          rollNumber: parts[0],
          name: parts[1],
          email: parts[2],
        });
      }
    }

    // Insert students into database
    for (const student of students) {
      const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [student.email]);

      let userId;
      if (existingUser.rows.length === 0) {
        const userResult = await pool.query(
          'INSERT INTO users (email, role, password_hash, created_at, last_login) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id',
          [student.email, 'student', '$2b$10$dummyhash'] // Placeholder hash
        );
        userId = userResult.rows[0].id;
      } else {
        userId = existingUser.rows[0].id;
      }

      await pool.query(
        'INSERT INTO students (user_id, roll_number, name, class_id, batch) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
        [userId, student.rollNumber, student.name, classId, 'batch-1']
      );
    }

    res.json({
      message: `${students.length} students uploaded successfully`,
      count: students.length,
    });
  } catch (error) {
    console.error('Upload students error:', error);
    res.status(500).json({ error: 'Failed to upload students' });
  }
};

export const getStudents = async (req, res) => {
  try {
    const { classId } = req.query;

    let query = 'SELECT s.*, u.email FROM students s JOIN users u ON s.user_id = u.id';
    const params = [];

    if (classId) {
      query += ' WHERE s.class_id = $1';
      params.push(classId);
    }

    query += ' ORDER BY s.roll_number';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
};

export const createClass = async (req, res) => {
  try {
    const { name, semester, section } = req.body;
    const teacher = await Teacher.findByUserId(req.user.id);

    if (!teacher) {
      return res.status(404).json({ error: 'Teacher profile not found' });
    }

    const classRecord = await Class.create(name, teacher.id, semester, section);
    res.json(classRecord);
  } catch (error) {
    console.error('Create class error:', error);
    res.status(500).json({ error: 'Failed to create class' });
  }
};

export const getClasses = async (req, res) => {
  try {
    const teacher = await Teacher.findByUserId(req.user.id);

    if (!teacher) {
      return res.status(404).json({ error: 'Teacher profile not found' });
    }

    const classes = await Class.findByTeacherId(teacher.id);
    res.json(classes);
  } catch (error) {
    console.error('Get classes error:', error);
    res.status(500).json({ error: 'Failed to fetch classes' });
  }
};

export const uploadTimetable = async (req, res) => {
  try {
    const { classId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const teacher = await Teacher.findByUserId(req.user.id);
    const fileUrl = `/uploads/timetables/${file.filename}`;

    // Delete existing timetable
    await Timetable.deleteByClassId(classId);

    // Parse and insert timetable entries
    const fileContent = file.buffer.toString('utf-8');
    const lines = fileContent.split('\n').filter((line) => line.trim());
    const startIndex = lines[0].toLowerCase().includes('day') ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim());
      if (parts.length >= 5) {
        await Timetable.create(
          classId,
          teacher.id,
          parts[0], // weekDay
          parts[1], // startTime
          parts[2], // endTime
          parts[3], // subject
          fileUrl
        );
      }
    }

    res.json({ message: 'Timetable uploaded successfully', fileUrl });
  } catch (error) {
    console.error('Upload timetable error:', error);
    res.status(500).json({ error: 'Failed to upload timetable' });
  }
};

export const getTimetable = async (req, res) => {
  try {
    const { classId } = req.query;

    if (!classId) {
      return res.status(400).json({ error: 'Class ID is required' });
    }

    const timetable = await Timetable.findByClassId(classId);
    res.json(timetable);
  } catch (error) {
    console.error('Get timetable error:', error);
    res.status(500).json({ error: 'Failed to fetch timetable' });
  }
};
