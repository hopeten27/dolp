import api from '../api';

export const fetchUsers = async () => {
  const response = await api.get('/users/');
  return response.data;
};

export const createUser = async (userData) => {
  const response = await api.post('/users/', userData);
  return response.data;
};

export const deactivateUser = async (userId) => {
  const response = await api.patch(`/users/${userId}/`, { is_active: false });
  return response.data;
}; 