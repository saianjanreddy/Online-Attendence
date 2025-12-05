import pool from '../config/database.js';
import { hashPassword } from '../utils/passwordHash.js';

export const User = {
  async findByEmail(email) {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0];
  },

  async create(email, role, passwordHash) {
    const result = await pool.query(
      'INSERT INTO users (email, role, password_hash, created_at, last_login) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id, email, role',
      [email, role, passwordHash]
    );
    return result.rows[0];
  },

  async findById(id) {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0];
  },

  async updateLastLogin(id) {
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [id]);
  },

  async updateProfile(id, updates) {
    const keys = Object.keys(updates);
    const values = Object.values(updates);
    const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
    const result = await pool.query(
      `UPDATE users SET ${setClause} WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    return result.rows[0];
  },
};

export const Teacher = {
  async create(userId, name, contact, department) {
    const result = await pool.query(
      'INSERT INTO teachers (user_id, name, contact, department) VALUES ($1, $2, $3, $4) RETURNING *',
      [userId, name, contact, department]
    );
    return result.rows[0];
  },

  async findByUserId(userId) {
    const result = await pool.query('SELECT * FROM teachers WHERE user_id = $1', [userId]);
    return result.rows[0];
  },

  async update(teacherId, updates) {
    const keys = Object.keys(updates);
    const values = Object.values(updates);
    const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
    const result = await pool.query(
      `UPDATE teachers SET ${setClause} WHERE id = $1 RETURNING *`,
      [teacherId, ...values]
    );
    return result.rows[0];
  },
};

export const Student = {
  async create(userId, rollNumber, name, className, batch) {
    const result = await pool.query(
      'INSERT INTO students (user_id, roll_number, name, class_id, batch) VALUES ($1, $2, $3, (SELECT id FROM classes WHERE name = $4), $5) RETURNING *',
      [userId, rollNumber, name, className, batch]
    );
    return result.rows[0];
  },

  async findByUserId(userId) {
    const result = await pool.query('SELECT * FROM students WHERE user_id = $1', [userId]);
    return result.rows[0];
  },

  async findAll() {
    const result = await pool.query('SELECT * FROM students ORDER BY roll_number');
    return result.rows;
  },

  async findByRollNumber(rollNumber) {
    const result = await pool.query('SELECT * FROM students WHERE roll_number = $1', [rollNumber]);
    return result.rows[0];
  },

  async update(studentId, updates) {
    const keys = Object.keys(updates);
    const values = Object.values(updates);
    const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
    const result = await pool.query(
      `UPDATE students SET ${setClause} WHERE id = $1 RETURNING *`,
      [studentId, ...values]
    );
    return result.rows[0];
  },
};
