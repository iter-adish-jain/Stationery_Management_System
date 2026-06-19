import React, { useState, useEffect, useMemo } from 'react';
import {
  getAllRequests,
  approveRequest,
  rejectRequest,
  approveRequestItem,
  rejectRequestItem
} from '../api/request';
import { getInventory } from '../api/inventory';
import { useAuth } from '../app/AuthContext';
import { logAuditAction } from '../utils/auditLogger';
import {
  ClipboardList, AlertCircle, RefreshCw,
  ChevronDown, ChevronRight, CheckCircle, XCircle
} from 'lucide-react';

// ─── Status badge helper ────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const map = {
    PENDING:  { cls: 'badge-pending',  label: 'Pending' },
    APPROVED: { cls: 'badge-approved', label: 'Approved' },
    REJECTED: { cls: 'badge-rejected', label: 'Rejected' },
  };
  const { cls, label } = map[status] || { cls: '', label: status };
  return <span className={`badge ${cls}`}>{label}</span>;
};

// ─── Single Request Card ────────────────────────────────────────────────────────
const AdminRequestCard = ({
  request,
  itemMap,
  actionLoading,
  onApproveRequest,
  onRejectRequest,
  onApproveItem,
  onRejectItem
}) => {
  const [expanded, setExpanded] = useState(false);
  const items = useMemo(() => {
    let list = request.items || [];
    if (list.length === 0 && request.itemId && request.quantity) {
      list = [{
        id: `legacy-${request.id}`,
        itemId: request.itemId,
        quantity: request.quantity,
        status: request.status
      }];
    }
    return list;
  }, [request]);
  const isMulti = items.length > 1;

  return (
    <div className="request-group-card">
      {/* Header */}
      <div className="request-group-header" onClick={() => setExpanded((p) => !p)}>
        <div className="request-group-meta">
          <span className="request-group-id">
            Request #{request.id}
          </span>

          {isMulti && <span className="badge-multi">Multiple Items</span>}

          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Student #{request.userId}
          </span>

          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {new Date(request.createdAt).toLocaleString()}
          </span>

          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {items.length} item{items.length !== 1 ? 's' : ''}
          </span>

          <StatusBadge status={request.status} />
        </div>

        <div className="request-group-actions" onClick={(e) => e.stopPropagation()}>
          {request.status === 'PENDING' && (
            <>
              <button
                className="btn btn-success btn-sm"
                onClick={() => onApproveRequest(request)}
                disabled={actionLoading != null}
              >
                <CheckCircle size={14} />
                <span>Approve Request</span>
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => onRejectRequest(request)}
                disabled={actionLoading != null}
              >
                <XCircle size={14} />
                <span>Reject Request</span>
              </button>
            </>
          )}
          <button className="group-expand-btn">
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </div>

      {/* Expanded item-level table */}
      {expanded && (
        <div className="request-group-body">
          <table className="data-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Item ID</th>
                <th>Item Name</th>
                <th>Qty</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>#{item.id}</td>
                  <td style={{ fontWeight: '600', color: '#fff' }}>
                    {itemMap[item.itemId] || `Item #${item.itemId}`}
                  </td>
                  <td>{item.quantity}</td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
                      {item.status === 'PENDING' && request.status === 'PENDING' ? (
                        <>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => onApproveItem(request, item)}
                            disabled={actionLoading === item.id}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => onRejectItem(request, item)}
                            disabled={actionLoading === item.id}
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Processed</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ─── Main page ──────────────────────────────────────────────────────────────────
const AdminRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests]       = useState([]);
  const [itemMap, setItemMap]         = useState({});
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [actionLoading, setActionLoading] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [reqList, inventoryData] = await Promise.all([
        getAllRequests(),
        getInventory(0, 1000),
      ]);

      const items = inventoryData.content || [];
      const mapping = {};
      items.forEach((item) => { mapping[item.id] = item.name; });
      setItemMap(mapping);

      const sorted = [...reqList].sort((a, b) => b.id - a.id);
      setRequests(sorted);
      setFilterStatus('ALL');
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch request logs. Please verify gateway services.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Filter requests
  const displayRequests = useMemo(() => {
    let list = [...requests];
    if (filterStatus !== 'ALL') {
      list = list.filter((r) => r.status === filterStatus);
    }
    return list;
  }, [requests, filterStatus]);

  // ── Full request approval ───────────────────────────────────────────────
  const handleApproveRequest = async (request) => {
    setActionLoading(request.id);
    try {
      await approveRequest(request.id);

      // Audit Logs
      logAuditAction(
        'Request approved',
        `Approved request #${request.id} for Student #${request.userId} containing ${request.items.length} item(s)`,
        user?.email,
        request.id
      );

      request.items.forEach((item) => {
        if (item.status === 'PENDING') {
          const name = itemMap[item.itemId] || `Item #${item.itemId}`;
          logAuditAction(
            'Quantity deducted after approval',
            `Deducted ${item.quantity} unit(s) of "${name}" after approval of request #${request.id}`,
            user?.email,
            item.itemId
          );
        }
      });

      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve request. Might be out of stock.');
    } finally {
      setActionLoading(null);
    }
  };

  // ── Full request rejection ───────────────────────────────────────────────
  const handleRejectRequest = async (request) => {
    setActionLoading(request.id);
    try {
      await rejectRequest(request.id);

      // Audit Logs
      logAuditAction(
        'Request rejected',
        `Rejected request #${request.id} for Student #${request.userId} containing ${request.items.length} item(s)`,
        user?.email,
        request.id
      );

      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject request.');
    } finally {
      setActionLoading(null);
    }
  };

  // ── Item level approval ──────────────────────────────────────────────────
  const handleApproveItem = async (request, item) => {
    setActionLoading(item.id);
    try {
      await approveRequestItem(item.id);

      const name = itemMap[item.itemId] || `Item #${item.itemId}`;
      
      logAuditAction(
        'Request approved',
        `Approved request item #${item.id} ("${name}") inside request #${request.id} for Student #${request.userId}`,
        user?.email,
        request.id
      );

      logAuditAction(
        'Quantity deducted after approval',
        `Deducted ${item.quantity} unit(s) of "${name}" after approval of request item #${item.id}`,
        user?.email,
        item.itemId
      );

      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve request item. Might be out of stock.');
    } finally {
      setActionLoading(null);
    }
  };

  // ── Item level rejection ──────────────────────────────────────────────────
  const handleRejectItem = async (request, item) => {
    setActionLoading(item.id);
    try {
      await rejectRequestItem(item.id);

      const name = itemMap[item.itemId] || `Item #${item.itemId}`;

      logAuditAction(
        'Request rejected',
        `Rejected request item #${item.id} ("${name}") inside request #${request.id} for Student #${request.userId}`,
        user?.email,
        request.id
      );

      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject request item.');
    } finally {
      setActionLoading(null);
    }
  };

  const statusOptions = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>Student Requests Management</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Review, approve, or reject student stationery orders
          </p>
        </div>
        <button className="btn btn-secondary" onClick={fetchData}>
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="filter-row card" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem' }}>
        <div className="filter-group">
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Filter by Status:</span>
          {statusOptions.map((s) => (
            <button
              key={s}
              className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterStatus(s)}
              style={{ fontSize: '0.75rem' }}
            >
              {s}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Showing: <strong style={{ color: '#fff' }}>{displayRequests.length}</strong> request{displayRequests.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading student request logs…</p>
        </div>
      ) : displayRequests.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={48} />
          <h3>No requests logged</h3>
          <p>
            {filterStatus === 'ALL'
              ? 'There are no request tickets currently logged in the database.'
              : `No requests found with status: ${filterStatus}.`}
          </p>
        </div>
      ) : (
        <div>
          {displayRequests.map((request) => (
            <AdminRequestCard
              key={request.id}
              request={request}
              itemMap={itemMap}
              actionLoading={actionLoading}
              onApproveRequest={handleApproveRequest}
              onRejectRequest={handleRejectRequest}
              onApproveItem={handleApproveItem}
              onRejectItem={handleRejectItem}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminRequests;
