import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '../backend/.env' });

const { Pool } = pkg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: 'postgres', // Connect to default db first to create our db
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

const createDatabase = async () => {
  const client = await pool.connect();
  try {
    // Check if database exists
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [process.env.DB_NAME || 'smart_attendance']
    );

    if (result.rows.length === 0) {
      await client.query(`CREATE DATABASE ${process.env.DB_NAME || 'smart_attendance'}`);
      console.log(`Database ${process.env.DB_NAME || 'smart_attendance'} created`);
    } else {
      console.log(`Database ${process.env.DB_NAME || 'smart_attendance'} already exists`);
    }
  } finally {
    client.release();
  }
};

const createTables = async () => {
  const dbPool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'smart_attendance',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  const client = await dbPool.connect();

  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        role VARCHAR(50) NOT NULL CHECK (role IN ('teacher', 'student')),
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP
      )
    `);

    // Classes table
    await client.query(`
      CREATE TABLE IF NOT EXISTS classes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        teacher_id INTEGER,
        semester INTEGER,
        section VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Teachers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS teachers (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        contact VARCHAR(20),
        department VARCHAR(100),
        profile_photo_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add foreign key for classes teacher_id
    await client.query(`
      ALTER TABLE classes ADD CONSTRAINT fk_teacher_id 
      FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
    `).catch(() => {}); // Ignore if constraint already exists

    // Students table
    await client.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        roll_number VARCHAR(20) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        class_id INTEGER REFERENCES classes(id),
        batch VARCHAR(50),
        profile_photo_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Timetables table
    await client.query(`
      CREATE TABLE IF NOT EXISTS timetables (
        id SERIAL PRIMARY KEY,
        class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        uploaded_by INTEGER REFERENCES teachers(id),
        week_day VARCHAR(20),
        start_time VARCHAR(10),
        end_time VARCHAR(10),
        subject VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        file_url VARCHAR(255)
      )
    `);

    // Attendance records table
    await client.query(`
      CREATE TABLE IF NOT EXISTS attendance_records (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        class_id INTEGER REFERENCES classes(id),
        date DATE NOT NULL,
        status VARCHAR(20) NOT NULL CHECK (status IN ('present', 'absent', 'late')),
        marked_by INTEGER REFERENCES teachers(id),
        remarks TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        from_teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        to_student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
        subject VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_broadcast BOOLEAN DEFAULT FALSE
      )
    `);

    // Create indexes for performance
    await client.query('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_students_roll ON students(roll_number)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance_records(student_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance_records(date)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_messages_student ON messages(to_student_id)');

    await client.query('COMMIT');
    console.log('All tables created successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    client.release();
    dbPool.end();
  }
};

const migrate = async () => {
  try {
    console.log('Starting migration...');
    await createDatabase();
    await createTables();
    console.log('Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    pool.end();
  }
};

migrate();
