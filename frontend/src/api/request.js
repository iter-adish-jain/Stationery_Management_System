import apiClient from './client';

export const createStationeryRequest = async (userId, items) => {
  // items should be an array of { itemId, quantity }
  const response = await apiClient.post('/api/request', {
    userId: userId,
    items: items,
  });
  return response.data; // Returns created StationeryRequest (parent object)
};

export const getAllRequests = async () => {
  const response = await apiClient.get('/api/request');
  return response.data; // Returns a list of all requests
};

export const getMyRequests = async () => {
  const response = await apiClient.get('/api/request/my');
  return response.data; // Returns a list of requests for the logged-in student
};

export const approveRequest = async (id) => {
  const response = await apiClient.put(`/api/request/approve/${id}`);
  return response.data; // Returns updated StationeryRequest
};

export const rejectRequest = async (id) => {
  const response = await apiClient.put(`/api/request/reject/${id}`);
  return response.data; // Returns updated StationeryRequest
};

export const approveRequestItem = async (itemId) => {
  const response = await apiClient.put(`/api/request/items/approve/${itemId}`);
  return response.data; // Returns updated RequestItem
};

export const rejectRequestItem = async (itemId) => {
  const response = await apiClient.put(`/api/request/items/reject/${itemId}`);
  return response.data; // Returns updated RequestItem
};

