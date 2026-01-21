import api from './api';

export const papersService = {
  uploadPaper: async (formData) => {
    const response = await api.post('/papers/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getAllPapers: async () => {
    const response = await api.get('/papers');
    return response.data;
  },

  getApprovedPapers: async () => {
    const response = await api.get('/papers/approved');
    return response.data;
  },

  getMyPapers: async () => {
    const response = await api.get('/papers/my');
    return response.data;
  },

  getAssignedPapers: async () => {
    const response = await api.get('/papers/assigned');
    return response.data;
  },

  getReviewedPapers: async () => {
    const response = await api.get('/papers/reviewed');
    return response.data;
  },

  getPaperById: async (id) => {
    const response = await api.get(`/papers/${id}`);
    return response.data;
  },

  getPaperReviews: async (id) => {
    const response = await api.get(`/papers/${id}/reviews`);
    return response.data;
  },

  submitReview: async (id, reviewData) => {
    const response = await api.post(`/papers/${id}/review`, reviewData);
    return response.data;
  },

  deletePaper: async (id) => {
    const response = await api.delete(`/papers/${id}`);
    return response.data;
  },
  addCollaborators: async (id, collaboratorIds) => {
    const response = await api.put(`/papers/${id}/collaborators`, { collaborators: collaboratorIds });
    return response.data;
  },
  uploadNewVersion: async (id, formData) => {
    const response = await api.post(`/papers/${id}/version`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
};
