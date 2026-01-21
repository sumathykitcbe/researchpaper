import api from './api';

export const adminService = {
  getUsers: async () => {
    const response = await api.get('/admin/users');
    return response.data;
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
  },

  assignReviewer: async (assignmentData) => {
    const response = await api.post('/admin/assign-reviewer', assignmentData);
    return response.data;
  },

  assignPaper: async (paperId, assignmentData) => {
    const response = await api.post(`/admin/papers/${paperId}/assign`, assignmentData);
    return response.data;
  },

  updatePaperStatus: async (paperId, status) => {
    const response = await api.put(`/admin/papers/${paperId}/status`, { status });
    return response.data;
  },

  getAllPapers: async () => {
    const response = await api.get('/admin/papers');
    return response.data;
  },

  updateUser: async (userId, userData) => {
    const response = await api.put(`/admin/users/${userId}`, userData);
    return response.data;
  },
};
