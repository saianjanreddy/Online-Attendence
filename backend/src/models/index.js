import pool from '../config/database.js';

export const Class = {
  async create(name, teacherId, semester, section) {
    const result = await pool.query(
      'INSERT INTO classes (name, teacher_id, semester, section) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, teacherId, semester, section]
    );
    return result.rows[0];
  },

  async findById(id) {
    const result = await pool.query('SELECT * FROM classes WHERE id = $1', [id]);
    return result.rows[0];
  },

  async findByTeacherId(teacherId) {
    const result = await pool.query('SELECT * FROM classes WHERE teacher_id = $1', [teacherId]);
    return result.rows;
  },

  async findAll() {
    const result = await pool.query('SELECT * FROM classes');
    return result.rows;
  },
};

export const Timetable = {
  async create(classId, uploadedBy, weekDay, startTime, endTime, subject, fileUrl = null) {
    const result = await pool.query(
      'INSERT INTO timetables (class_id, uploaded_by, week_day, start_time, end_time, subject, created_at, file_url) VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7) RETURNING *',
      [classId, uploadedBy, weekDay, startTime, endTime, subject, fileUrl]
    );
    return result.rows[0];
  },

  async findByClassId(classId) {
    const result = await pool.query(
      'SELECT * FROM timetables WHERE class_id = $1 ORDER BY week_day, start_time',
      [classId]
    );
    return result.rows;
  },

  async deleteByClassId(classId) {
    await pool.query('DELETE FROM timetables WHERE class_id = $1', [classId]);
  },
};

export const Attendance = {
  async create(studentId, classId, date, status, markedBy, remarks = null) {
    const result = await pool.query(
      'INSERT INTO attendance_records (student_id, class_id, date, status, marked_by, remarks) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [studentId, classId, date, status, markedBy, remarks]
    );
    return result.rows[0];
  },

  async findByStudentAndMonth(studentId, year, month) {
    const result = await pool.query(
      `SELECT * FROM attendance_records 
       WHERE student_id = $1 AND EXTRACT(YEAR FROM date) = $2 AND EXTRACT(MONTH FROM date) = $3
       ORDER BY date`,
      [studentId, year, month]
    );
    return result.rows;
  },

  async findByClassAndDate(classId, date) {
    const result = await pool.query(
      'SELECT * FROM attendance_records WHERE class_id = $1 AND date = $2',
      [classId, date]
    );
    return result.rows;
  },

  async updateStatus(recordId, status, remarks = null) {
    const result = await pool.query(
      'UPDATE attendance_records SET status = $1, remarks = $2 WHERE id = $3 RETURNING *',
      [status, remarks, recordId]
    );
    return result.rows[0];
  },

  async getMonthlyStats(classId, year, month) {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
        SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
        SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late
       FROM attendance_records 
       WHERE class_id = $1 AND EXTRACT(YEAR FROM date) = $2 AND EXTRACT(MONTH FROM date) = $3`,
      [classId, year, month]
    );
    return result.rows[0];
  },

  async getStudentStats(studentId, year, month) {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
        SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
        SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late,
        ROUND(SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END)::NUMERIC / COUNT(*) * 100, 2) as attendance_percentage
       FROM attendance_records 
       WHERE student_id = $1 AND EXTRACT(YEAR FROM date) = $2 AND EXTRACT(MONTH FROM date) = $3`,
      [studentId, year, month]
    );
    return result.rows[0];
  },
};

export const Message = {
  async create(fromTeacherId, toStudentId, subject, body, isBroadcast = false) {
    const result = await pool.query(
      'INSERT INTO messages (from_teacher_id, to_student_id, subject, body, created_at, is_broadcast) VALUES ($1, $2, $3, $4, NOW(), $5) RETURNING *',
      [fromTeacherId, toStudentId, subject, body, isBroadcast]
    );
    return result.rows[0];
  },

  async findByStudentId(studentId) {
    const result = await pool.query(
      `SELECT m.*, t.name as teacher_name FROM messages m 
       JOIN teachers t ON m.from_teacher_id = t.id 
       WHERE m.to_student_id = $1 OR m.is_broadcast = true
       ORDER BY m.created_at DESC`,
      [studentId]
    );
    return result.rows;
  },

  async findByTeacherId(teacherId) {
    const result = await pool.query(
      'SELECT * FROM messages WHERE from_teacher_id = $1 ORDER BY created_at DESC',
      [teacherId]
    );
    return result.rows;
  },
};
