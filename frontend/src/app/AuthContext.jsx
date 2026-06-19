import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const parseJwt = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error('Failed to parse JWT', e);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const initAuth = () => {
    const token = sessionStorage.getItem('token');
    const role = sessionStorage.getItem('role');

    if (token && role) {
      const decoded = parseJwt(token);
      if (decoded) {
        // Check if token is expired
        const curTime = Date.now() / 1000;
        if (decoded.exp && decoded.exp < curTime) {
          handleLogout();
        } else {
          setUser({
            token,
            role,
            userId: decoded.userId || decoded.id, // Support different formats
            email: decoded.sub || decoded.email,
            name: decoded.name || 'User',
          });
        }
      } else {
        handleLogout();
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    initAuth();
    // sessionStorage is tab-isolated; no cross-tab sync listener needed
  }, []);

  const handleLogin = (token, role) => {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('role', role);
    const decoded = parseJwt(token);
    const userInfo = {
      token,
      role,
      userId: decoded ? (decoded.userId || decoded.id) : null,
      email: decoded ? (decoded.sub || decoded.email) : null,
      name: decoded ? (decoded.name || 'User') : 'User',
    };
    setUser(userInfo);
    return userInfo;
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('role');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login: handleLogin,
    logout: handleLogout,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    isStudent: user?.role === 'STUDENT',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
