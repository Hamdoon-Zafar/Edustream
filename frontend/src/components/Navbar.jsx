import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  deleteAccount, 
  getNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead 
} from '../utils/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 30000); // Poll every 30s
      return () => clearInterval(interval);
    }
  }, [user]);

  async function loadNotifications() {
    const data = await getNotifications();
    if (Array.isArray(data)) setNotifications(data);
  }

  async function handleMarkRead(id) {
    await markNotificationAsRead(id);
    loadNotifications();
  }

  async function handleReadAll() {
    await markAllNotificationsAsRead();
    loadNotifications();
  }

  const unreadCount = notifications.filter(n => !n.is_read).length;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  async function handleDelete() {
    if (window.confirm('DANGER: This will permanently delete your account and all your data. This cannot be undone. Continue?')) {
      await deleteAccount();
      logout();
      navigate('/login');
    }
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">🎓 EduStream</Link>

      <div className="navbar-links">
        <Link to="/courses">Courses</Link>
        <Link to="/community">Community</Link>

        {user ? (
          <>
            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <div 
                style={{ fontSize: 22, cursor: 'pointer', position: 'relative' }}
                onClick={() => { setShowNotifs(!showNotifs); setShowDropdown(false); }}
              >
                🔔
                {unreadCount > 0 && (
                  <span style={{ 
                    position: 'absolute', top: -4, right: -4, background: 'var(--danger)', 
                    color: 'white', borderRadius: '50%', width: 18, height: 18, 
                    fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, border: '2px solid white'
                  }}>
                    {unreadCount}
                  </span>
                )}
              </div>

              {showNotifs && (
                <div 
                  style={{
                    position: 'absolute', top: '100%', right: 0, marginTop: 12,
                    width: 300, background: 'white', border: '1px solid var(--border)',
                    borderRadius: 16, boxShadow: 'var(--shadow-lg)',
                    zIndex: 1000, padding: '16px 0', overflow: 'hidden'
                  }}
                  onMouseLeave={() => setShowNotifs(false)}
                >
                  <div style={{ padding: '0 16px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: 16 }}>Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={handleReadAll}
                        style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div style={{ maxHeight: 350, overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                        All caught up! 
                      </div>
                    ) : notifications.map(n => (
                      <div 
                        key={n.notif_id} 
                        onClick={() => {
                          handleMarkRead(n.notif_id);
                          if (n.link_ref) navigate(n.link_ref);
                          setShowNotifs(false);
                        }}
                        style={{ 
                          padding: '12px 16px', borderBottom: '1px solid #f1f5f9', 
                          background: n.is_read ? 'white' : '#eff6ff', cursor: 'pointer',
                          transition: 'var(--transition)'
                        }}
                      >
                        <div style={{ fontSize: 14, color: 'var(--text-main)', marginBottom: 4 }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(n.created_at).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div style={{ position: 'relative' }}>
              <div 
                style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', userSelect: 'none' }}
                onClick={() => { setShowDropdown(!showDropdown); setShowNotifs(false); }}
              >
              <div className="user-initial">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{user.username} ▾</span>
            </div>

            {showDropdown && (
              <div 
                style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: 12,
                  width: 220, background: 'white', border: '1px solid var(--border)',
                  borderRadius: 16, boxShadow: 'var(--shadow-lg)',
                  zIndex: 1000, padding: '12px 0', overflow: 'hidden'
                }}
                onMouseLeave={() => setShowDropdown(false)}
              >
                <div style={{ padding: '0 16px 12px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Signed in as</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{user.email}</div>
                </div>

                {user.role === 'instructor' ? (
                  <Link to="/dashboard/instructor" onClick={() => setShowDropdown(false)} style={{ display: 'block', padding: '10px 16px', fontSize: 14 }}>
                    🎬 Instructor Studio
                  </Link>
                ) : (
                  <Link to="/dashboard/student" onClick={() => setShowDropdown(false)} style={{ display: 'block', padding: '10px 16px', fontSize: 14 }}>
                    📚 My Learning
                  </Link>
                )}

                <div style={{ height: 1, background: 'var(--border)', margin: '8px 0' }} />
                
                <button 
                  style={{ width: '100%', textAlign: 'left', padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: 'var(--danger)' }}
                  onClick={handleDelete}
                >
                  🗑️ Delete Account
                </button>

                <button 
                  style={{ width: '100%', textAlign: 'left', padding: '12px 16px', background: 'var(--bg-body)', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
                  onClick={handleLogout}
                >
                  🚪 Logout
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
          <div style={{ display: 'flex', gap: 12 }}>
            <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
