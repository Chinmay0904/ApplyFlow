import axiosInstance from './axiosInstance.js';

export const applicationApi = {
  async list(params = {}) {
    const response = await axiosInstance.get('/applications', { params });
    return {
      items: response.data.data,
      pagination: response.data.pagination,
    };
  },
  async getById(id) {
    const response = await axiosInstance.get(`/applications/${id}`);
    return response.data.data;
  },
  async create(payload) {
    const response = await axiosInstance.post('/applications', payload);
    return response.data;
  },
  async update(id, payload) {
    const response = await axiosInstance.patch(`/applications/${id}`, payload);
    return response.data;
  },
  async remove(id) {
    const response = await axiosInstance.delete(`/applications/${id}`);
    return response.data;
  },
  async downloadCalendar(id, tz) {
    const response = await axiosInstance.get(`/applications/${id}/calendar`, {
      params: tz ? { tz } : undefined,
      responseType: 'blob',
    });
    return response.data;
  },
  async exportCsv() {
    const response = await axiosInstance.get('/applications/export', {
      responseType: 'blob',
    });
    return response.data;
  },
  async importCsv(csv) {
    const response = await axiosInstance.post('/applications/import', { csv });
    return response.data;
  },
};

export default applicationApi;
