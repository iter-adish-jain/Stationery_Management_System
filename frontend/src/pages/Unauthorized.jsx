import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { ShieldAlert, Home } from 'lucide-react';

const Unauthorized = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleGoBack = () => {
    if (!isAuthenticated) {
      navigate('/login');
    } else if (user.role === 'ADMIN') {
      navigate('/admin/dashboard');
    } else {
      navigate('/student/dashboard');
    }
  };

  return (
    <div className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 200px)' }}>
      <div className="card text-center" style={{ maxWidth: '500px', width: '100%', padding: '3rem 2rem', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--danger)' }}>
          <ShieldAlert size={64} />
        </div>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Access Denied</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          You do not have permission to access this page, or the resource you are looking for does not exist.
        </p>
        <button className="btn btn-primary" onClick={handleGoBack} style={{ margin: '0 auto' }}>
          <Home size={18} />
          <span>Go to Home Dashboard</span>
        </button>
      </div>
    </div>
  );
};

export default Unauthorized;
