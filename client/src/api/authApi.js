import axiosInstance from './axiosInstance.js';

export const authApi = {
  register(payload) {
    return axiosInstance.post('/auth/register', payload).then((response) => response.data);
  },
  login(payload) {
    return axiosInstance.post('/auth/login', payload).then((response) => response.data);
  },
  logout() {
    return axiosInstance.post('/auth/logout').then((response) => response.data);
  },
  logoutAll() {
    return axiosInstance.post('/auth/logout-all').then((response) => response.data);
  },
  forgotPassword(payload) {
    return axiosInstance.post('/auth/forgot-password', payload).then((response) => response.data);
  },
  resetPassword(payload) {
    return axiosInstance.post('/auth/reset-password', payload).then((response) => response.data);
  },
  updateProfile(payload) {
    return axiosInstance.patch('/auth/profile', payload).then((response) => response.data);
  },
  changePassword(payload) {
    return axiosInstance.post('/auth/change-password', payload).then((response) => response.data);
  },
  deleteAccount() {
    return axiosInstance.delete('/auth/account').then((response) => response.data);
  },
  me() {
    return axiosInstance.get('/auth/me').then((response) => response.data);
  },
};

export default authApi;
