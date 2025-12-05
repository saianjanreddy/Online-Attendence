import axios from 'axios';

const API_URL = process.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (email, password, role) => api.post('/auth/login', { email, password, role }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const teacherAPI = {
  uploadStudents: (classId, file) => {
    const formData = new FormData();
    formData.append('classId', classId);
    formData.append('file', file);
    return api.post('/teacher/upload-students', formData);
  },
  getStudents: (classId) => api.get('/teacher/students', { params: { classId } }),
  createClass: (data) => api.post('/teacher/classes', data),
  getClasses: () => api.get('/teacher/classes'),
  uploadTimetable: (classId, file) => {
    const formData = new FormData();
    formData.append('classId', classId);
    formData.append('file', file);
    return api.post('/teacher/timetable', formData);
  },
  getTimetable: (classId) => api.get('/teacher/timetable', { params: { classId } }),
};

export const attendanceAPI = {
  markAttendance: (classId, date, attendanceData) =>
    api.post('/attendance/mark', { classId, date, attendanceData }),
  editAttendance: (recordId, status, remarks) =>
    api.put(`/attendance/${recordId}`, { status, remarks }),
  getClassAttendance: (classId, month, year) =>
    api.get(`/attendance/class/${classId}`, { params: { month, year } }),
  getStudentAttendance: (month, year) =>
    api.get('/attendance/student', { params: { month, year } }),
  sendMessage: (toStudentId, subject, body, isBroadcast) =>
    api.post('/attendance/messages', { toStudentId, subject, body, isBroadcast }),
  getMessages: () => api.get('/attendance/messages'),
};

export default api;
