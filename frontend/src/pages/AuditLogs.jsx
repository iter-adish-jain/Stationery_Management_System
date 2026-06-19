import React, { useState, useEffect } from 'react';
import { getAuditLogs } from '../utils/auditLogger';
import { 
  History, 
  Filter, 
  Calendar, 
  User, 
  Hash, 
  Trash2, 
  AlertCircle 
} from 'lucide-react';

const ACTION_TYPES = [
  'ALL',
  'Inventory item added',
  'Inventory item updated',
  'Inventory item deleted',
  'Request approved',
  'Request rejected',
  'Quantity deducted after approval'
];

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [filterType, setFilterType] = useState('ALL');

  const loadLogs = () => {
    const allLogs = getAuditLogs();
    setLogs(allLogs);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    if (filterType === 'ALL') {
      setFilteredLogs(logs);
    } else {
      setFilteredLogs(logs.filter(log => log.actionType === filterType));
    }
  }, [filterType, logs]);

  const handleClearLogs = () => {
    if (window.confirm('Are you sure you want to clear all audit logs? This action cannot be undone.')) {
      localStorage.removeItem('admin_audit_logs');
      loadLogs();
    }
  };

  const getActionBadgeColor = (actionType) => {
    switch (actionType) {
      case 'Inventory item added':
        return 'badge-approved'; // green
      case 'Inventory item updated':
        return 'badge-pending'; // orange/yellow
      case 'Inventory item deleted':
        return 'badge-rejected'; // red
      case 'Request approved':
        return 'badge-approved'; // green
      case 'Request rejected':
        return 'badge-rejected'; // red
      case 'Quantity deducted after approval':
        return 'badge-in-stock'; // standard success/blue
      default:
        return '';
    }
  };

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>Audit Logs / Transaction History</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Track all administrative operations and inventory updates
          </p>
        </div>
        {logs.length > 0 && (
          <button className="btn btn-danger btn-sm" onClick={handleClearLogs}>
            <Trash2 size={16} />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="filter-row card" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem' }}>
        <div className="filter-group" style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginRight: '0.5rem' }}>
            <Filter size={16} /> Filter by Action:
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {ACTION_TYPES.map((type) => (
              <button
                key={type}
                className={`btn btn-sm ${filterType === type ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilterType(type)}
                style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}
              >
                {type === 'ALL' ? 'All Actions' : type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table/Card Layout */}
      {filteredLogs.length === 0 ? (
        <div className="empty-state">
          <History size={48} />
          <h3>No audit logs available yet.</h3>
          <p>
            {filterType === 'ALL' 
              ? 'When admin actions (add, edit, delete, approve, reject) are performed, their logs will appear here.'
              : `No actions found matching category: "${filterType}".`}
          </p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '15%' }}><Calendar size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Date/Time</th>
                <th style={{ width: '22%' }}><Filter size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Action Type</th>
                <th style={{ width: '38%' }}>Description</th>
                <th style={{ width: '10%', textAlign: 'center' }}><Hash size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Related ID</th>
                <th style={{ width: '15%' }}><User size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Performed By</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td style={{ fontSize: '0.85rem' }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td>
                    <span className={`badge ${getActionBadgeColor(log.actionType)}`} style={{ fontSize: '0.7rem' }}>
                      {log.actionType}
                    </span>
                  </td>
                  <td style={{ fontWeight: '500', color: '#fff' }}>
                    {log.description}
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                    {log.relatedId ? `#${log.relatedId}` : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                  </td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {log.performedBy}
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

export default AuditLogs;
