import pkg from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config({ path: '../backend/.env' });

const { Pool } = pkg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'smart_attendance',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

const seedDatabase = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Clear existing data
    await client.query('DELETE FROM messages');
    await client.query('DELETE FROM attendance_records');
    await client.query('DELETE FROM timetables');
    await client.query('DELETE FROM students');
    await client.query('DELETE FROM teachers');
    await client.query('DELETE FROM classes');
    await client.query('DELETE FROM users');

    // Create teacher users and profiles
    const teachers = [
      { email: 'NARASHIMA@cbit.edu.in', name: 'NARASHIMA', contact: '9876543210', department: 'CSE' },
      { email: 'RAMIREDDY@cbit.edu.in', name: 'RAMIREDDY', contact: '9876543211', department: 'CSE' },
      { email: 'PAVANI@cbit.edu.in', name: 'PAVANI', contact: '9876543212', department: 'IT' },
    ];

    const teacherIds = [];

    for (const teacher of teachers) {
      const passwordHash = await hashPassword(teacher.name);
      const userResult = await client.query(
        'INSERT INTO users (email, role, password_hash, created_at, last_login) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id',
        [teacher.email, 'teacher', passwordHash]
      );

      const userId = userResult.rows[0].id;

      const teacherResult = await client.query(
        'INSERT INTO teachers (user_id, name, contact, department) VALUES ($1, $2, $3, $4) RETURNING id',
        [userId, teacher.name, teacher.contact, teacher.department]
      );

      teacherIds.push(teacherResult.rows[0].id);
      console.log(`✓ Created teacher: ${teacher.email}`);
    }

    // Create classes
    const classResult = await client.query(
      "INSERT INTO classes (name, teacher_id, semester, section) VALUES ($1, $2, $3, $4) RETURNING id",
      ['CSE-II-A', teacherIds[0], 2, 'A']
    );

    const classId = classResult.rows[0].id;
    console.log(`✓ Created class: CSE-II-A`);

    // Create 60 students
    console.log('\nCreating 60 students...');

    for (let i = 1; i <= 60; i++) {
      const rollNumber = `242P1A${String(i).padStart(4, '0')}`;
      const email = `${rollNumber}@cbit.edu.in`;
      const studentName = `Student ${i}`;

      const passwordHash = await hashPassword(rollNumber);

      const userResult = await client.query(
        'INSERT INTO users (email, role, password_hash, created_at, last_login) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id',
        [email, 'student', passwordHash]
      );

      const userId = userResult.rows[0].id;

      await client.query(
        'INSERT INTO students (user_id, roll_number, name, class_id, batch) VALUES ($1, $2, $3, $4, $5)',
        [userId, rollNumber, studentName, classId, 'batch-2024']
      );

      if (i % 10 === 0) {
        console.log(`  - Created ${i} students...`);
      }
    }

    console.log('✓ All 60 students created');

    // Create sample timetable
    const timetableEntries = [
      { day: 'Monday', startTime: '09:00', endTime: '10:00', subject: 'Data Structures' },
      { day: 'Monday', startTime: '10:00', endTime: '11:00', subject: 'Algorithms' },
      { day: 'Tuesday', startTime: '09:00', endTime: '10:00', subject: 'Database Systems' },
      { day: 'Tuesday', startTime: '10:00', endTime: '11:00', subject: 'Web Development' },
      { day: 'Wednesday', startTime: '09:00', endTime: '10:00', subject: 'Operating Systems' },
      { day: 'Thursday', startTime: '09:00', endTime: '10:00', subject: 'Computer Networks' },
      { day: 'Friday', startTime: '09:00', endTime: '10:00', subject: 'Software Engineering' },
    ];

    for (const entry of timetableEntries) {
      await client.query(
        'INSERT INTO timetables (class_id, uploaded_by, week_day, start_time, end_time, subject, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW())',
        [classId, teacherIds[0], entry.day, entry.startTime, entry.endTime, entry.subject]
      );
    }

    console.log('✓ Created sample timetable');

    // Create sample attendance records for the last month
    console.log('\nCreating sample attendance records...');

    const studentsResult = await client.query('SELECT id FROM students LIMIT 60');
    const studentIds = studentsResult.rows.map((r) => r.id);

    const today = new Date();
    for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
      const date = new Date(today);
      date.setDate(date.getDate() - daysAgo);

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      for (const studentId of studentIds) {
        const status = Math.random() > 0.1 ? 'present' : 'absent'; // 90% attendance
        await client.query(
          'INSERT INTO attendance_records (student_id, class_id, date, status, marked_by, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
          [studentId, classId, date.toISOString().split('T')[0], status, teacherIds[0]]
        );
      }
    }

    console.log('✓ Created sample attendance records');

    // Create sample messages
    const messages = [
      { subject: 'Welcome to Class', body: 'Welcome everyone! This is our CSE II-A class.' },
      { subject: 'Assignment Due', body: 'Please submit your assignments by Friday EOD.' },
      { subject: 'Midterm Exam', body: 'Midterm exam will be held on the 15th of this month.' },
    ];

    for (const message of messages) {
      await client.query(
        'INSERT INTO messages (from_teacher_id, to_student_id, subject, body, created_at, is_broadcast) VALUES ($1, $2, $3, $4, NOW(), $5)',
        [teacherIds[0], null, message.subject, message.body, true]
      );
    }

    console.log('✓ Created sample messages');

    await client.query('COMMIT');
    console.log('\n✓ Database seeding completed successfully!');
    console.log('\n📝 Sample Credentials:');
    console.log('\nTeachers:');
    teachers.forEach((t) => {
      console.log(`  Email: ${t.email} | Password: ${t.name}`);
    });
    console.log('\nStudents (sample):');
    console.log(`  Email: 242P1A0001@cbit.edu.in | Password: 242P1A0001`);
    console.log(`  Email: 242P1A0002@cbit.edu.in | Password: 242P1A0002`);
    console.log(`  ... (up to 242P1A0060@cbit.edu.in)`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error seeding database:', error);
    throw error;
  } finally {
    client.release();
    pool.end();
  }
};

seedDatabase()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });
