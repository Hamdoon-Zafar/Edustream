// src/pages/Login.js

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser, resetPasswordOnFailure } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResetOption, setShowResetOption] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    document.title = "Log In | EduStream";
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setShowResetOption(false);
    setLoading(true);
    try {
      const data = await loginUser(form);
      if (data.error) {
        setError(data.error);
        if (data.showResetOption) {
          setShowResetOption(true);
        }
      } else {
        login(data.token, data.user);
        if (data.user.role === 'instructor') navigate('/dashboard/instructor');
        else navigate('/dashboard/student');
      }
    } catch {
      setError('Something went wrong. Is the backend running?');
    }
    setLoading(false);
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setResetLoading(true);
    try {
      const data = await resetPasswordOnFailure(form.email, newPassword);
      if (data.error) {
        setError(data.error);
      } else {
        setSuccess(data.message);
        setShowResetForm(false);
        setShowResetOption(false);
        setForm({ ...form, password: '' });
        setNewPassword('');
      }
    } catch {
      setError('Failed to reset password. Please try again.');
    }
    setResetLoading(false);
  }

  return (
    <div className="auth-page">
      <div className="auth-box">
        <h2>🎓 EduStream Login</h2>
        
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {showResetOption && !showResetForm && (
          <div className="alert alert-info" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10, marginBottom: 15 }}>
            <span>🔑 Incorrect password! Would you like to change your password for this account?</span>
            <button 
              type="button" 
              className="btn btn-secondary btn-sm" 
              onClick={() => setShowResetForm(true)}
              style={{ alignSelf: 'flex-start', background: '#3b82f6', color: '#fff', border: 'none' }}
            >
              🔄 Yes, Change Password
            </button>
          </div>
        )}

        {!showResetForm ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input
                className="form-control"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                className="form-control"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Your password"
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px', marginTop: 10 }}
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            <p style={{ fontSize: 14, color: '#64748b', marginBottom: 15 }}>
              Resetting password for: <strong>{form.email}</strong>
            </p>
            <div className="form-group">
              <label>New Unique Password</label>
              <input
                className="form-control"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Type new password"
                required
              />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 15 }}>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flex: 1, padding: '10px' }}
                disabled={resetLoading}
              >
                {resetLoading ? 'Resetting...' : 'Save New Password'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '10px' }}
                onClick={() => { setShowResetForm(false); setError(''); }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#64748b' }}>
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
