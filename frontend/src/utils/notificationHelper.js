/**
 * Helper utility to manage student notifications locally in localStorage.
 * Notifications are scoped by student email.
 */

export const getNotifications = (email) => {
  if (!email) return [];
  try {
    return JSON.parse(localStorage.getItem(`notifications_${email}`) || '[]');
  } catch (e) {
    console.error('Failed to parse notifications', e);
    return [];
  }
};

export const saveNotifications = (email, notifications) => {
  if (!email) return;
  try {
    localStorage.setItem(`notifications_${email}`, JSON.stringify(notifications));
    // Dispatch event to notify navbar/dropdown to refresh
    window.dispatchEvent(new Event('notifications-updated'));
  } catch (e) {
    console.error('Failed to save notifications', e);
  }
};

export const checkRequestNotifications = (newRequests, email) => {
  if (!email || !newRequests || newRequests.length === 0) return;

  const storageKey = `request_statuses_${email}`;
  const prevStatusesJson = localStorage.getItem(storageKey);
  const prevStatuses = prevStatusesJson ? JSON.parse(prevStatusesJson) : null;

  const currentStatuses = {};
  newRequests.forEach(req => {
    currentStatuses[req.id] = req.status;
  });

  // If there is no previous history, initialize and return (don't show alerts for past stuff)
  if (!prevStatuses) {
    localStorage.setItem(storageKey, JSON.stringify(currentStatuses));
    return;
  }

  const newNotifications = [];

  newRequests.forEach(req => {
    const prevStatus = prevStatuses[req.id];
    const newStatus = req.status;

    // Check if status changed from PENDING to APPROVED or REJECTED
    if (prevStatus === 'PENDING' && (newStatus === 'APPROVED' || newStatus === 'REJECTED')) {
      const message = newStatus === 'APPROVED'
        ? `Your request #${req.id} has been approved.`
        : `Your request #${req.id} has been rejected.`;

      const notification = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        requestId: req.id,
        message,
        type: newStatus,
        timestamp: new Date().toISOString(),
        read: false
      };

      newNotifications.push(notification);

      // Dispatch event to show a toast message
      window.dispatchEvent(new CustomEvent('show-notification-toast', { detail: notification }));
    }
  });

  if (newNotifications.length > 0) {
    const existing = getNotifications(email);
    const updated = [...newNotifications, ...existing]; // Latest notifications first
    saveNotifications(email, updated);
  }

  // Update request statuses in local storage
  localStorage.setItem(storageKey, JSON.stringify(currentStatuses));
};
