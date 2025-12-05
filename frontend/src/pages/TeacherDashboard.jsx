import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { teacherAPI, attendanceAPI } from '../utils/api';
import Toast from '../components/Toast';
import AttendanceChart from '../components/AttendanceChart';

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [attendanceData, setAttendanceData] = useState({});
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [isBroadcast, setIsBroadcast] = useState(true);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await teacherAPI.getClasses();
        setClasses(response.data);
        if (response.data.length > 0) {
          setSelectedClass(response.data[0].id);
        }
      } catch (error) {
        setToast({ type: 'error', message: 'Failed to load classes' });
      }
    };

    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      const fetchStudents = async () => {
        try {
          const response = await teacherAPI.getStudents(selectedClass);
          setStudents(response.data);
          const data = {};
          response.data.forEach((student) => {
            data[student.id] = 'present';
          });
          setAttendanceData(data);
        } catch (error) {
          setToast({ type: 'error', message: 'Failed to load students' });
        }
      };

      fetchStudents();
    }
  }, [selectedClass]);

  const handleMarkAttendance = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      await attendanceAPI.markAttendance(selectedClass, today, attendanceData);
      setToast({ type: 'success', message: 'Attendance marked successfully' });
      // Reset
      const data = {};
      students.forEach((student) => {
        data[student.id] = 'present';
      });
      setAttendanceData(data);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark attendance' });
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageSubject || !messageBody) {
      setToast({ type: 'error', message: 'Please fill all fields' });
      return;
    }

    setLoading(true);
    try {
      await attendanceAPI.sendMessage(null, messageSubject, messageBody, isBroadcast);
      setToast({ type: 'success', message: 'Message sent successfully' });
      setMessageSubject('');
      setMessageBody('');
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to send message' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">Teacher Dashboard</h1>
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="flex space-x-4 mb-8 border-b">
          {[
            { id: 'dashboard', label: '📊 Dashboard' },
            { id: 'attendance', label: '📋 Attendance' },
            { id: 'messages', label: '💬 Messages' },
            { id: 'profile', label: '👤 Profile' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'dashboard' && (
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Classes</h2>
              <div className="space-y-2">
                {classes.map((cls) => (
                  <div
                    key={cls.id}
                    onClick={() => setSelectedClass(cls.id)}
                    className={`p-4 rounded-lg cursor-pointer transition ${
                      selectedClass === cls.id
                        ? 'bg-blue-100 border-2 border-blue-600'
                        : 'bg-gray-50 border-2 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <h3 className="font-semibold">{cls.name}</h3>
                    <p className="text-sm text-gray-600">Semester {cls.semester}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Quick Stats</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-gray-600 text-sm">Total Classes</p>
                  <p className="text-3xl font-bold text-blue-600">{classes.length}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-gray-600 text-sm">Total Students</p>
                  <p className="text-3xl font-bold text-green-600">{students.length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-6">Mark Attendance</h2>
            {selectedClass && (
              <div className="space-y-4">
                <div className="grid md:grid-cols-4 gap-4 mb-6">
                  <button
                    onClick={() => {
                      const data = {};
                      students.forEach((s) => (data[s.id] = 'present'));
                      setAttendanceData(data);
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Mark All Present
                  </button>
                  <button
                    onClick={() => {
                      const data = {};
                      students.forEach((s) => (data[s.id] = 'absent'));
                      setAttendanceData(data);
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Mark All Absent
                  </button>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {students.map((student) => (
                    <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">{student.name} ({student.roll_number})</span>
                      <select
                        value={attendanceData[student.id] || 'present'}
                        onChange={(e) =>
                          setAttendanceData({ ...attendanceData, [student.id]: e.target.value })
                        }
                        className="px-3 py-1 border rounded-lg"
                      >
                        <option value="present">✓ Present</option>
                        <option value="absent">✗ Absent</option>
                        <option value="late">⏱ Late</option>
                      </select>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleMarkAttendance}
                  disabled={loading}
                  className="w-full mt-6 px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition"
                >
                  {loading ? 'Submitting...' : 'Submit Attendance'}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-6">Send Message</h2>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={isBroadcast}
                    onChange={(e) => setIsBroadcast(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span>Send to All Students</span>
                </label>
              </div>

              <input
                type="text"
                placeholder="Subject"
                value={messageSubject}
                onChange={(e) => setMessageSubject(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />

              <textarea
                placeholder="Message body"
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                rows="5"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />

              <button
                onClick={handleSendMessage}
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition"
              >
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="bg-white rounded-lg shadow p-6 max-w-md">
            <h2 className="text-xl font-bold mb-4">Profile</h2>
            <div className="space-y-2 text-gray-700">
              <p><strong>Email:</strong> {user?.email}</p>
              <p><strong>Role:</strong> {user?.role}</p>
            </div>
          </div>
        )}
      </div>

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
