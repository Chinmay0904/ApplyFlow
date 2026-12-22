import axiosInstance from './axiosInstance.js';

export const resourceApi = {
  async list() {
    const response = await axiosInstance.get('/resources');
    return response.data.data;
  },
  async create(payload) {
    const response = await axiosInstance.post('/resources', payload);
    return response.data;
  },
  async update(id, payload) {
    const response = await axiosInstance.patch(`/resources/${id}`, payload);
    return response.data;
  },
  async remove(id) {
    const response = await axiosInstance.delete(`/resources/${id}`);
    return response.data;
  },
};

export default resourceApi;
