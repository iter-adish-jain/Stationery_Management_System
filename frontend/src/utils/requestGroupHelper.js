/**
 * requestGroupHelper.js
 *
 * Utilities for frontend grouping of multi-item stationery requests.
 * Groups are stored per-student in localStorage under the key:
 *   request_groups_<email>  →  { [groupId]: { groupId, submittedAt, requestIds: [] } }
 *
 * The admin view merges ALL request_groups_* keys so it can reconstruct groups
 * without knowing which student owns them.
 */

// ─── ID Generation ─────────────────────────────────────────────────────────────

export const generateGroupId = () => {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substr(2, 5).toUpperCase();
  return `GROUP-${datePart}-${rand}`;
};

// ─── Storage helpers ────────────────────────────────────────────────────────────

const storageKey = (email) => `request_groups_${email}`;

export const getAllGroups = (email) => {
  if (!email) return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey(email)) || '{}');
  } catch {
    return {};
  }
};

export const saveRequestGroup = (email, groupId, requestIds, submittedAt) => {
  if (!email || !groupId) return;
  const existing = getAllGroups(email);
  existing[groupId] = {
    groupId,
    submittedAt: submittedAt || new Date().toISOString(),
    requestIds: requestIds.map(String),
  };
  localStorage.setItem(storageKey(email), JSON.stringify(existing));
};

/** Merge all students' group maps (used by admin). */
export const getAllGroupsAllStudents = () => {
  const merged = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('request_groups_')) {
      try {
        const map = JSON.parse(localStorage.getItem(key) || '{}');
        Object.assign(merged, map);
      } catch { /* ignore corrupt entries */ }
    }
  }
  return merged;
};

// ─── Status computation ─────────────────────────────────────────────────────────

export const computeGroupStatus = (statuses) => {
  if (!statuses || statuses.length === 0) return 'PENDING';
  const set = new Set(statuses);
  if (set.size === 1) return [...set][0]; // all same
  if (set.has('PENDING')) return 'PENDING';
  // Mix of APPROVED + REJECTED only
  return 'PARTIALLY PROCESSED';
};

// ─── Group builder ──────────────────────────────────────────────────────────────

/**
 * Builds an array of group objects from:
 *   requests  – flat array of backend StationeryRequest objects
 *   groupMap  – { [groupId]: { groupId, submittedAt, requestIds: [] } }
 *   itemMap   – { [itemId]: itemName }
 *
 * Every request will belong to exactly one group.
 * Requests that have no matching group entry get a synthetic solo group.
 */
export const buildGroupedRequests = (requests, groupMap, itemMap) => {
  // Build a reverse map: requestId (string) → groupId
  const reqIdToGroupId = {};
  Object.values(groupMap).forEach((g) => {
    g.requestIds.forEach((rid) => {
      reqIdToGroupId[String(rid)] = g.groupId;
    });
  });

  // Bucket requests into groups
  const buckets = {}; // groupId → { meta, items[] }

  requests.forEach((req) => {
    const gid = reqIdToGroupId[String(req.id)] || `SOLO-${req.id}`;
    if (!buckets[gid]) {
      const meta = groupMap[gid] || {
        groupId: gid,
        submittedAt: req.createdAt,
        requestIds: [String(req.id)],
      };
      buckets[gid] = { ...meta, items: [] };
    }
    buckets[gid].items.push(req);
  });

  // Convert buckets to an array and compute derived fields
  return Object.values(buckets).map((group) => {
    const statuses = group.items.map((r) => r.status);
    const overallStatus = computeGroupStatus(statuses);

    // Earliest createdAt among items (fallback to group submittedAt)
    const dates = group.items
      .map((r) => (r.createdAt ? new Date(r.createdAt).getTime() : 0))
      .filter(Boolean);
    const submittedAt = dates.length
      ? new Date(Math.min(...dates)).toISOString()
      : group.submittedAt;

    // First item name (for sorting purposes)
    const firstItem = group.items[0];
    const firstItemName = firstItem
      ? (itemMap[firstItem.itemId] || `Item #${firstItem.itemId}`)
      : '';

    // Student id (all items in a group belong to one student)
    const userId = firstItem?.userId ?? null;

    return {
      groupId: group.groupId,
      submittedAt,
      overallStatus,
      items: group.items,
      totalItems: group.items.length,
      firstItemName,
      userId,
    };
  });
};
