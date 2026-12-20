import axios from 'axios';

/**
 * One shared Axios instance for the whole app.
 * - Sends cookies (HTTP-only JWT cookie) with every request.
 * - Turns backend errors into Error objects with a readable message.
 */
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    let message = data?.message;

    if (!message) {
      if (error.code === 'ERR_NETWORK') {
        message = 'Cannot reach the server. Check that the backend is running and try again.';
      } else {
        message = 'Something went wrong. Please try again.';
      }
    }

    const apiError = new Error(message);
    apiError.status = error.response?.status;
    apiError.fieldErrors = Array.isArray(data?.errors) ? data.errors : [];
    return Promise.reject(apiError);
  }
);

export default axiosInstance;
