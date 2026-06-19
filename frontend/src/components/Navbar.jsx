import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { getNotifications, saveNotifications } from '../utils/notificationHelper';
import { 
  LogOut, 
  LayoutDashboard, 
  Package, 
  ClipboardList, 
  ShoppingBag, 
  LogIn, 
  UserPlus,
  BookOpen,
  History,
  Bell,
  CheckCircle,
  XCircle,
  X
} from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin, isStudent } = useAuth();
  const navigate = useNavigate();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated && isStudent && user?.email) {
      setNotifications(getNotifications(user.email));
    } else {
      setNotifications([]);
      setIsDropdownOpen(false);
    }
  }, [isAuthenticated, isStudent, user?.email]);

  useEffect(() => {
    const handleNotificationsUpdated = () => {
      if (user?.email) {
        setNotifications(getNotifications(user.email));
      }
    };

    const handleShowToast = (e) => {
      const newToast = {
        id: e.detail.id,
        message: e.detail.message,
        type: e.detail.type // APPROVED or REJECTED
      };
      setToasts((prev) => [...prev, newToast]);

      // Auto dismiss after 5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 5000);
    };

    window.addEventListener('notifications-updated', handleNotificationsUpdated);
    window.addEventListener('show-notification-toast', handleShowToast);

    return () => {
      window.removeEventListener('notifications-updated', handleNotificationsUpdated);
      window.removeEventListener('show-notification-toast', handleShowToast);
    };
  }, [user?.email]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleToggleDropdown = () => {
    setIsDropdownOpen((prev) => !prev);
    if (!isDropdownOpen && unreadCount > 0 && user?.email) {
      const updated = notifications.map((n) => ({ ...n, read: true }));
      saveNotifications(user.email, updated);
    }
  };

  const handleClearAll = (e) => {
    e.stopPropagation();
    if (user?.email && window.confirm('Clear all notifications?')) {
      saveNotifications(user.email, []);
    }
  };

  const handleNotificationClick = (notification) => {
    if (user?.email && !notification.read) {
      const updated = notifications.map((n) => 
        n.id === notification.id ? { ...n, read: true } : n
      );
      saveNotifications(user.email, updated);
    }
    navigate('/student/requests');
    setIsDropdownOpen(false);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleLogoutClick = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <BookOpen size={24} />
        <span>Stationery Management System</span>
      </div>

      <ul className="navbar-nav">
        {isAuthenticated ? (
          <>
            {/* Common Authenticated Links or role specific */}
            {isAdmin && (
              <>
                <li>
                  <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/inventory" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <Package />
                    <span>Inventory</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/requests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <ClipboardList />
                    <span>Requests</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/audit-logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <History />
                    <span>Audit Logs</span>
                  </NavLink>
                </li>
              </>
            )}

            {isStudent && (
              <>
                <li>
                  <NavLink to="/student/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/student/catalog" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <ShoppingBag />
                    <span>Catalog</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/student/requests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <ClipboardList />
                    <span>My Requests</span>
                  </NavLink>
                </li>
              </>
            )}
          </>
        ) : (
          <>
            <li>
              <NavLink to="/login" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <LogIn />
                <span>Login</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/register" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <UserPlus />
                <span>Register</span>
              </NavLink>
            </li>
          </>
        )}
      </ul>

      {isAuthenticated && (
        <div className="navbar-user">
          {isStudent && (
            <div className="notification-bell-container" ref={dropdownRef}>
              <button className="notification-bell-btn" onClick={handleToggleDropdown}>
                <Bell size={18} />
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </button>
              {isDropdownOpen && (
                <div className="notification-dropdown">
                  <div className="notification-dropdown-header">
                    <h4>Notifications</h4>
                    {notifications.length > 0 && (
                      <button className="notification-clear-btn" onClick={handleClearAll}>
                        Clear All
                      </button>
                    )}
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          className={`notification-item ${!n.read ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <div className="notification-item-message">{n.message}</div>
                          <div className="notification-item-time">
                            {new Date(n.timestamp).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="user-badge">
            <span className="user-email">{user.email}</span>
            <span className="role-tag">{user.role}</span>
          </div>
          <button className="btn-logout" onClick={handleLogoutClick}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      )}
      
      {/* Toast Overlay Container */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className={`toast ${toast.type === 'APPROVED' ? 'toast-approved' : 'toast-rejected'}`}
          >
            {toast.type === 'APPROVED' ? (
              <CheckCircle size={20} style={{ color: 'var(--success)' }} />
            ) : (
              <XCircle size={20} style={{ color: 'var(--danger)' }} />
            )}
            <div className="toast-message">{toast.message}</div>
            <button className="toast-close-btn" onClick={() => removeToast(toast.id)}>
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </nav>
  );
};

export default Navbar;
