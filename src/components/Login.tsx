import React, { useState } from 'react';
import { BookOpen, GraduationCap, UserRoundCog, Eye, EyeOff } from 'lucide-react';

interface LoginProps {
  onLogin: (userId: string, password: string, role: 'student' | 'admin') => Promise<void>;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [role, setRole] = useState<'student' | 'admin'>('student');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!userId.trim() || !password) {
      setError('Please enter your ID and password.');
      return;
    }

    try {
      setLoading(true);
      await onLogin(userId.trim(), password, role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 p-5">

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">

        {/* SmartLib Logo */}
        <div className="text-center mb-8">
          <div className="flex justify-center items-center gap-3 mb-3">
            <div className="bg-blue-600 p-3 rounded-2xl">
              <BookOpen className="text-white" size={32} />
            </div>
            <h1 className="text-4xl font-bold text-slate-800">
              Smart<span className="text-blue-600">Lib</span>
            </h1>
          </div>

          <p className="text-sm tracking-widest text-slate-400 font-semibold">
            READ • LEARN • GROW
          </p>

          <h2 className="text-2xl font-bold text-slate-800 mt-7">
            Welcome Back!
          </h2>

          <p className="text-slate-500 mt-2">
            Login to access your library
          </p>
        </div>

        {/* Role Selection */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-slate-700 mb-3">
            Select your role
          </label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition ${
                role === 'student'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              <GraduationCap size={26} />
              <span className="font-semibold">Student</span>
            </button>

            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition ${
                role === 'admin'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              <UserRoundCog size={26} />
              <span className="font-semibold">Librarian</span>
            </button>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div className="mb-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              {role === 'student' ? 'Student ID' : 'Librarian ID'}
            </label>

            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder={`Enter your ${role === 'student' ? 'Student' : 'Librarian'} ID`}
              className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3.5 text-slate-400"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-red-600 text-sm mb-4">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl shadow-lg transition"
          >
            {loading ? 'Signing in...' : 'LOGIN'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-8">
          SmartLib – AI-Powered Library Management System
        </p>

      </div>
    </div>
  );
};

export default Login;