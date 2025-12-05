import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

export default function RoleSelection() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setEmail('');
    setPassword('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await login(email, password, selectedRole);
      navigate(selectedRole === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
    } catch (error) {
      setToast({
        type: 'error',
        message: error.response?.data?.error || 'Login failed',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!selectedRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-800 mb-3">
              📚 Smart Student Attendance
            </h1>
            <p className="text-gray-600 text-lg">Select your role to continue</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Teacher Card */}
            <div
              onClick={() => handleRoleSelect('teacher')}
              className="bg-white rounded-lg shadow-lg p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-transparent hover:border-blue-500"
            >
              <div className="text-5xl mb-4">👨‍🏫</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Teacher</h2>
              <p className="text-gray-600">
                Manage students, mark attendance, upload timetables, and send messages
              </p>
              <div className="mt-6 text-sm text-blue-600 font-semibold">Click to login as Teacher →</div>
            </div>

            {/* Student Card */}
            <div
              onClick={() => handleRoleSelect('student')}
              className="bg-white rounded-lg shadow-lg p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-transparent hover:border-green-500"
            >
              <div className="text-5xl mb-4">👨‍🎓</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Student</h2>
              <p className="text-gray-600">
                View attendance, timetable, and messages from your teachers
              </p>
              <div className="mt-6 text-sm text-green-600 font-semibold">Click to login as Student →</div>
            </div>
          </div>
        </div>
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-2xl p-8">
          <div className="flex items-center justify-center mb-8">
            <button
              onClick={() => setSelectedRole(null)}
              className="absolute left-4 top-4 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            >
              ← Back
            </button>
            <div className="text-center">
              <div className="text-4xl mb-2">{selectedRole === 'teacher' ? '👨‍🏫' : '👨‍🎓'}</div>
              <h2 className="text-2xl font-bold text-gray-800">
                {selectedRole === 'teacher' ? 'Teacher' : 'Student'} Login
              </h2>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  selectedRole === 'teacher'
                    ? 'TEACHERNAME@cbit.edu.in'
                    : '242P1A0501@cbit.edu.in'
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                {selectedRole === 'teacher'
                  ? 'Format: TEACHERNAME@cbit.edu.in'
                  : 'Format: 242P1A0501@cbit.edu.in'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  selectedRole === 'teacher' ? 'TEACHERNAME' : '242P1A0501'
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                {selectedRole === 'teacher'
                  ? 'Password: Your name in UPPERCASE'
                  : 'Password: Your roll number in UPPERCASE'}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 rounded-lg transition-colors"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-700">
              <strong>Demo Credentials:</strong>
              <br />
              {selectedRole === 'teacher' ? (
                <>
                  Email: NARASHIMA@cbit.edu.in
                  <br />
                  Password: NARASHIMA
                </>
              ) : (
                <>
                  Email: 242P1A0001@cbit.edu.in
                  <br />
                  Password: 242P1A0001
                </>
              )}
            </p>
          </div>
        </div>
      </div>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
