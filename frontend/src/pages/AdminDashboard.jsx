import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInventory } from '../api/inventory';
import { getAllRequests, approveRequest, rejectRequest } from '../api/request';
import { useAuth } from '../app/AuthContext';
import { logAuditAction } from '../utils/auditLogger';
import { 
  Package, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  XCircle, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalItems: 0,
    lowStockItems: 0,
    pendingRequests: 0,
    approvedRequests: 0,
  });
  const [lowStockList, setLowStockList] = useState([]);
  const [pendingRequestsList, setPendingRequestsList] = useState([]);
  const [itemMap, setItemMap] = useState({}); // To map itemId -> itemName
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    try {
      // Fetch a large chunk of inventory to compute stats (up to 1000 items)
      const inventoryData = await getInventory(0, 1000);
      const items = inventoryData.content || [];
      
      const mapping = {};
      items.forEach((item) => {
        mapping[item.id] = item.name;
      });
      setItemMap(mapping);

      // Fetch all requests
      const requests = await getAllRequests();

      // Compute statistics
      const lowStock = items.filter(item => item.availableQuantity <= item.minimumQuantity);
      const pending = requests.filter(req => req.status === 'PENDING');
      const approved = requests.filter(req => req.status === 'APPROVED');

      setStats({
        totalItems: items.length,
        lowStockItems: lowStock.length,
        pendingRequests: pending.length,
        approvedRequests: approved.length,
      });

      setLowStockList(lowStock.slice(0, 5)); // Keep top 5 for display
      setPendingRequestsList(pending.slice(0, 5)); // Keep top 5 recent requests
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      const req = pendingRequestsList.find((r) => r.id === id);
      await approveRequest(id);

      logAuditAction(
        'Request approved',
        `Approved request #${id} for Student #${req?.userId ?? 'Unknown'} containing ${req?.items?.length ?? 0} item(s)`,
        user?.email,
        id
      );

      if (req && req.items) {
        req.items.forEach((item) => {
          const name = itemMap[item.itemId] || `Item #${item.itemId}`;
          logAuditAction(
            'Quantity deducted after approval',
            `Deducted ${item.quantity} unit(s) of "${name}" after approval of request #${id}`,
            user?.email,
            item.itemId
          );
        });
      }

      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id) => {
    setActionLoading(id);
    try {
      const req = pendingRequestsList.find((r) => r.id === id);
      await rejectRequest(id);

      logAuditAction(
        'Request rejected',
        `Rejected request #${id} for Student #${req?.userId ?? 'Unknown'} containing ${req?.items?.length ?? 0} item(s)`,
        user?.email,
        id
      );

      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject request');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading administrator dashboard...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>Admin Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Welcome to the Stationery Management Control Center</p>
        </div>
        <button className="btn btn-secondary" onClick={() => fetchDashboardData()}>
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <Package size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalItems}</span>
            <span className="stat-label">Total Items</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon danger">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.lowStockItems}</span>
            <span className="stat-label">Low Stock Items</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <Clock size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.pendingRequests}</span>
            <span className="stat-label">Pending Requests</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.approvedRequests}</span>
            <span className="stat-label">Approved Requests</span>
          </div>
        </div>
      </div>

      {/* Two Column Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
        {/* Left: Pending Requests */}
        <div className="card">
          <div className="card-title">
            <h3>Recent Pending Requests</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/requests')}>
              <span>View All</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {pendingRequestsList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-secondary)' }}>
              <CheckCircle size={36} style={{ color: 'var(--success)', marginBottom: '0.75rem' }} />
              <p>All student requests have been processed!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {pendingRequestsList.map((req) => (
                <div key={req.id} className="request-summary-card">
                  <div>
                    <div style={{ fontWeight: '600', color: '#fff' }}>Request #{req.id}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Student #{req.userId} • {req.items?.map(it => `${itemMap[it.itemId] || `Item #${it.itemId}`} (x${it.quantity})`).join(', ') || 'No items'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Requested: {new Date(req.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      className="btn btn-success btn-sm"
                      onClick={() => handleApprove(req.id)}
                      disabled={actionLoading === req.id}
                    >
                      Approve
                    </button>
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => handleReject(req.id)}
                      disabled={actionLoading === req.id}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Low Stock Alert List */}
        <div className="card">
          <div className="card-title">
            <h3>Low Stock Alerts</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/inventory')}>
              <span>Manage Inventory</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {lowStockList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-secondary)' }}>
              <CheckCircle size={36} style={{ color: 'var(--success)', marginBottom: '0.75rem' }} />
              <p>All items have sufficient stock levels.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {lowStockList.map((item) => (
                <div 
                  key={item.id} 
                  className="request-summary-card" 
                  style={{ borderLeft: '3px solid var(--danger)', background: 'rgba(239, 68, 68, 0.03)' }}
                >
                  <div>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{item.name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Category: {item.category} • Unit: {item.unit}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 'bold', color: 'var(--danger)' }}>
                      {item.availableQuantity} / {item.minimumQuantity}
                    </div>
                    <span className="badge badge-low-stock" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                      Low Stock
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
