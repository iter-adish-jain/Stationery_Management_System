import apiClient from './client';

export const getInventory = async (page = 0, size = 20, sortBy = 'name', direction = 'asc') => {
  const response = await apiClient.get('/api/inventory', {
    params: { page, size, sortBy, direction },
  });
  return response.data; // Returns Spring Data Page object containing content, totalPages, totalElements, etc.
};

export const addInventoryItem = async (itemData) => {
  const response = await apiClient.post('/api/inventory', itemData);
  return response.data;
};

export const updateInventoryItem = async (id, itemData) => {
  const response = await apiClient.put(`/api/inventory/${id}`, itemData);
  return response.data;
};

export const deleteInventoryItem = async (id) => {
  const response = await apiClient.delete(`/api/inventory/${id}`);
  return response.data;
};
