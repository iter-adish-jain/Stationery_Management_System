import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyRequests } from '../api/request';
import { useAuth } from '../app/AuthContext';
import { checkRequestNotifications } from '../utils/notificationHelper';
import { 
  ShoppingBag, 
  ClipboardList, 
  Clock, 
  CheckCircle, 
  XCircle, 
  PlusCircle,
  ArrowRight
} from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalRequests: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  const fetchStudentData = async () => {
    try {
      const requests = await getMyRequests();
      checkRequestNotifications(requests, user?.email);

      // Compute statistics
      const pending = requests.filter(req => req.status === 'PENDING').length;
      const approved = requests.filter(req => req.status === 'APPROVED').length;
      const rejected = requests.filter(req => req.status === 'REJECTED').length;

      setStats({
        totalRequests: requests.length,
        pending,
        approved,
        rejected,
      });

      // Keep top 5 recent requests sorted by id desc or date desc (assuming id desc is recent)
      const sorted = [...requests].sort((a, b) => b.id - a.id);
      setRecentRequests(sorted.slice(0, 5));
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to load dashboard statistics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge badge-pending">Pending</span>;
      case 'APPROVED':
        return <span className="badge badge-approved">Approved</span>;
      case 'REJECTED':
        return <span className="badge badge-rejected">Rejected</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading student dashboard...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>Student Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Request stationery items and track your approval status</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/student/catalog')}>
            <PlusCircle size={18} />
            <span>Request Stationery</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <ClipboardList size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalRequests}</span>
            <span className="stat-label">Total Requests</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <Clock size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-label">Pending Approval</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.approved}</span>
            <span className="stat-label">Approved Requests</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon danger">
            <XCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.rejected}</span>
            <span className="stat-label">Rejected Requests</span>
          </div>
        </div>
      </div>

      {/* Recent requests */}
      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-title">
          <h3>Your Recent Requests</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/student/requests')}>
            <span>View All My Requests</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {recentRequests.length === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={48} />
            <h3>No stationery requests yet</h3>
            <p>You haven't requested any items. Head over to the Stationery Catalog to get started!</p>
            <button className="btn btn-primary" onClick={() => navigate('/student/catalog')}>
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Item ID</th>
                  <th>Quantity Requested</th>
                  <th>Submission Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map((req) => (
                  <tr key={req.id}>
                    <td>#{req.id}</td>
                    <td>{req.itemId}</td>
                    <td>{req.quantity}</td>
                    <td>{new Date(req.createdAt).toLocaleString()}</td>
                    <td>{getStatusBadge(req.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
