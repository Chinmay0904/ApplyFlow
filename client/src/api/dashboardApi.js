import axiosInstance from './axiosInstance.js';

export const dashboardApi = {
  async getSummary(params = {}) {
    const response = await axiosInstance.get('/dashboard/summary', { params });
    return response.data.data;
  },
  async getFollowUpCount(params = {}) {
    const response = await axiosInstance.get('/dashboard/follow-up-count', { params });
    return response.data.data;
  },
};

export default dashboardApi;
