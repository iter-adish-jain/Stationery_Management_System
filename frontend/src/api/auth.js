import apiClient from './client';

export const login = async (email, password) => {
  const response = await apiClient.post('/api/auth/login', { email, password });
  return response.data; // returns { token, role }
};

export const register = async (name, email, password, role) => {
  const response = await apiClient.post('/api/auth/register', { name, email, password, role });
  return response.data; // returns message string (e.g. "User registered successfully")
};
