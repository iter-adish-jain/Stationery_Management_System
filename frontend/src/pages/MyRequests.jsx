import React, { useState, useEffect, useMemo } from 'react';
import { getMyRequests } from '../api/request';
import { getInventory } from '../api/inventory';
import { useAuth } from '../app/AuthContext';
import { checkRequestNotifications } from '../utils/notificationHelper';
import {
  ClipboardList, AlertCircle, RefreshCw, ArrowUpDown,
  ChevronDown, ChevronRight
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

// ─── Single request card ────────────────────────────────────────────────────────
const RequestCard = ({ request, itemMap }) => {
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
      {/* Header row */}
      <div className="request-group-header" onClick={() => setExpanded((p) => !p)}>
        <div className="request-group-meta">
          <span className="request-group-id">
            Request #{request.id}
          </span>

          {isMulti && <span className="badge-multi">Multiple Items</span>}

          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {new Date(request.createdAt).toLocaleString()}
          </span>

          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {items.length} item{items.length !== 1 ? 's' : ''}
          </span>

          <StatusBadge status={request.status} />
        </div>

        <button className="group-expand-btn">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {/* Expanded item rows */}
      {expanded && (
        <div className="request-group-body">
          <table className="data-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Item ID</th>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Status</th>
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
const MyRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [itemMap, setItemMap]   = useState({});
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [filterStatus, setFilterStatus]     = useState('ALL');
  const [sortBy, setSortBy]                 = useState('date');
  const [sortDirection, setSortDirection]   = useState('desc');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [reqList, inventoryData] = await Promise.all([
        getMyRequests(),
        getInventory(0, 1000),
      ]);

      // Notifications check (expects request list with id and status)
      checkRequestNotifications(reqList, user?.email);

      // Build item map
      const items = inventoryData.content || [];
      const mapping = {};
      items.forEach((item) => { mapping[item.id] = item.name; });
      setItemMap(mapping);

      setRequests(reqList);
      setFilterStatus('ALL');
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch your requests. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Filter + sort requests
  const displayRequests = useMemo(() => {
    let list = [...requests];

    // Filter by parent status
    if (filterStatus !== 'ALL') {
      list = list.filter((r) => r.status === filterStatus);
    }

    // Sort
    list.sort((a, b) => {
      let valA, valB;
      if (sortBy === 'date') {
        valA = new Date(a.createdAt).getTime();
        valB = new Date(b.createdAt).getTime();
      } else if (sortBy === 'status') {
        valA = a.status || '';
        valB = b.status || '';
      } else if (sortBy === 'itemName') {
        const getItems = (r) => {
          let list = r.items || [];
          if (list.length === 0 && r.itemId && r.quantity) {
            list = [{ itemId: r.itemId }];
          }
          return list;
        };
        const itemsA = getItems(a);
        const itemsB = getItems(b);
        const firstItemA = itemsA[0];
        const firstItemB = itemsB[0];
        valA = firstItemA ? (itemMap[firstItemA.itemId] || `Item #${firstItemA.itemId}`) : '';
        valB = firstItemB ? (itemMap[firstItemB.itemId] || `Item #${firstItemB.itemId}`) : '';
      }
      if (typeof valA === 'string') {
        return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortDirection === 'asc'
        ? (valA > valB ? 1 : valA < valB ? -1 : 0)
        : (valB > valA ? 1 : valB < valA ? -1 : 0);
    });

    return list;
  }, [requests, itemMap, filterStatus, sortBy, sortDirection]);

  const statusOptions = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>My Requests</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Track stationery request tickets and approval status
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

      {/* Filter & Sort Toolbar */}
      <div className="filter-row card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
          {/* Status filter */}
          <div className="filter-group">
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Status:</span>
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

          {/* Sort */}
          <div className="filter-group">
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Sort:</span>
            <select
              className="form-control"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ width: '140px', padding: '0.35rem 0.5rem', fontSize: '0.85rem', height: '32px' }}
            >
              <option value="date">By Date</option>
              <option value="status">By Status</option>
              <option value="itemName">By Item Name</option>
            </select>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSortDirection((p) => (p === 'asc' ? 'desc' : 'asc'))}
              style={{ height: '32px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
            >
              <ArrowUpDown size={13} />
              {sortDirection === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>

        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Showing: <strong style={{ color: '#fff' }}>{displayRequests.length}</strong> request{displayRequests.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading request history…</p>
        </div>
      ) : displayRequests.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={48} />
          <h3>No requests found</h3>
          <p>
            {filterStatus === 'ALL'
              ? "You haven't submitted any stationery requests yet."
              : `No requests with status: ${filterStatus}.`}
          </p>
        </div>
      ) : (
        <div>
          {displayRequests.map((request) => (
            <RequestCard key={request.id} request={request} itemMap={itemMap} />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyRequests;
