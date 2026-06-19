/**
 * Utility to log admin actions locally.
 * Logs are stored in localStorage as a JSON array.
 */

export const logAuditAction = (actionType, description, adminEmail, relatedId = null) => {
  const logEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    actionType,
    description,
    performedBy: adminEmail || 'unknown@admin.com',
    timestamp: new Date().toISOString(),
    relatedId: relatedId ? String(relatedId) : null,
  };

  try {
    const existingLogsJson = localStorage.getItem('admin_audit_logs') || '[]';
    const existingLogs = JSON.parse(existingLogsJson);
    // Unshift to keep latest logs first
    existingLogs.unshift(logEntry);
    localStorage.setItem('admin_audit_logs', JSON.stringify(existingLogs));
  } catch (e) {
    console.error('Failed to save audit log', e);
  }
};

export const getAuditLogs = () => {
  try {
    const logsJson = localStorage.getItem('admin_audit_logs') || '[]';
    return JSON.parse(logsJson);
  } catch (e) {
    console.error('Failed to read audit logs', e);
    return [];
  }
};
