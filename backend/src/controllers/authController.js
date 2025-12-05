import { User, Teacher, Student } from '../models/User.js';
import { hashPassword, comparePasswords } from '../utils/passwordHash.js';
import { generateToken } from '../utils/tokenUtils.js';

// Validation helpers
const validateTeacherEmail = (email) => {
  const regex = /^[A-Z][A-Z]*@cbit\.edu\.in$/;
  return regex.test(email);
};

const validateTeacherPassword = (password, email) => {
  const nameFromEmail = email.split('@')[0];
  return password === nameFromEmail && /^[A-Z]+$/.test(password);
};

const validateStudentEmail = (email) => {
  const regex = /^(242P1A\d{4})@cbit\.edu\.in$/;
  return regex.test(email);
};

const validateStudentPassword = (password, email) => {
  const rollFromEmail = email.split('@')[0];
  return password === rollFromEmail && /^242P1A\d{4}$/.test(password);
};

export const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ error: 'Email, password, and role are required' });
    }

    let isValidEmail = false;
    let isValidPassword = false;

    if (role === 'teacher') {
      isValidEmail = validateTeacherEmail(email);
      isValidPassword = validateTeacherPassword(password, email);
    } else if (role === 'student') {
      isValidEmail = validateStudentEmail(email);
      isValidPassword = validateStudentPassword(password, email);
    } else {
      return res.status(400).json({ error: 'Invalid role' });
    }

    if (!isValidEmail) {
      return res.status(400).json({ error: 'Invalid email format for the selected role' });
    }

    if (!isValidPassword) {
      return res.status(400).json({ error: 'Invalid password format for the selected role' });
    }

    const user = await User.findByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.role !== role) {
      return res.status(401).json({ error: 'Role mismatch' });
    }

    const passwordMatch = await comparePasswords(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await User.updateLastLogin(user.id);

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let profile = {};

    if (user.role === 'teacher') {
      const teacher = await Teacher.findByUserId(user.id);
      profile = teacher;
    } else if (user.role === 'student') {
      const student = await Student.findByUserId(user.id);
      profile = student;
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      profile,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, contact, department, batch, profilePhotoUrl } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'teacher') {
      const teacher = await Teacher.findByUserId(user.id);
      const updates = {};
      if (name) updates.name = name;
      if (contact) updates.contact = contact;
      if (department) updates.department = department;
      if (profilePhotoUrl) updates.profile_photo_url = profilePhotoUrl;

      await Teacher.update(teacher.id, updates);
    } else if (user.role === 'student') {
      const student = await Student.findByUserId(user.id);
      const updates = {};
      if (name) updates.name = name;
      if (batch) updates.batch = batch;
      if (profilePhotoUrl) updates.profile_photo_url = profilePhotoUrl;

      await Student.update(student.id, updates);
    }

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};
