import axiosInstance from './axiosInstance.js';

export const dashboardApi = {
  async getSummary() {
    const response = await axiosInstance.get('/dashboard/summary');
    return response.data.data;
  },
};

export default dashboardApi;
