import { Attendance, Message, Class } from '../models/index.js';
import { Student, Teacher } from '../models/User.js';
import pool from '../config/database.js';

export const markAttendance = async (req, res) => {
  try {
    const { classId, date, attendanceData } = req.body;

    const teacher = await Teacher.findByUserId(req.user.id);

    if (!teacher) {
      return res.status(404).json({ error: 'Teacher profile not found' });
    }

    const records = [];

    for (const [studentId, status] of Object.entries(attendanceData)) {
      const record = await Attendance.create(studentId, classId, date, status, teacher.id);
      records.push(record);
    }

    res.json({
      message: 'Attendance marked successfully',
      count: records.length,
      records,
    });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ error: 'Failed to mark attendance' });
  }
};

export const editAttendance = async (req, res) => {
  try {
    const { recordId } = req.params;
    const { status, remarks } = req.body;

    const record = await Attendance.updateStatus(recordId, status, remarks);

    res.json({
      message: 'Attendance updated successfully',
      record,
    });
  } catch (error) {
    console.error('Edit attendance error:', error);
    res.status(500).json({ error: 'Failed to update attendance' });
  }
};

export const getClassAttendance = async (req, res) => {
  try {
    const { classId, month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;

    if (!classId) {
      return res.status(400).json({ error: 'Class ID is required' });
    }

    const stats = await Attendance.getMonthlyStats(classId, year, month);

    // Get all students in class
    const students = await pool.query('SELECT * FROM students WHERE class_id = $1', [classId]);

    // Get attendance details for each student
    const studentAttendance = [];
    for (const student of students.rows) {
      const records = await Attendance.findByStudentAndMonth(student.id, year, month);
      const present = records.filter((r) => r.status === 'present').length;
      const total = records.length;
      const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

      studentAttendance.push({
        studentId: student.id,
        rollNumber: student.roll_number,
        name: student.name,
        present,
        absent: records.filter((r) => r.status === 'absent').length,
        late: records.filter((r) => r.status === 'late').length,
        total,
        percentage,
      });
    }

    res.json({
      month,
      year,
      classStats: stats,
      studentAttendance,
    });
  } catch (error) {
    console.error('Get class attendance error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
};

export const getStudentAttendance = async (req, res) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;

    const student = await Student.findByUserId(req.user.id);

    if (!student) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    const stats = await Attendance.getStudentStats(student.id, year, month);
    const records = await Attendance.findByStudentAndMonth(student.id, year, month);

    res.json({
      month,
      year,
      stats,
      records,
    });
  } catch (error) {
    console.error('Get student attendance error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { toStudentId, subject, body, isBroadcast } = req.body;

    const teacher = await Teacher.findByUserId(req.user.id);

    if (!teacher) {
      return res.status(404).json({ error: 'Teacher profile not found' });
    }

    let messages = [];

    if (isBroadcast) {
      // Send to all students
      const students = await pool.query('SELECT id FROM students');
      for (const student of students.rows) {
        const message = await Message.create(teacher.id, student.id, subject, body, true);
        messages.push(message);
      }
    } else {
      // Send to specific student
      const message = await Message.create(teacher.id, toStudentId, subject, body, false);
      messages.push(message);
    }

    res.json({
      message: 'Message sent successfully',
      count: messages.length,
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
};

export const getMessages = async (req, res) => {
  try {
    const student = await Student.findByUserId(req.user.id);

    if (!student) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    const messages = await Message.findByStudentId(student.id);
    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
};
