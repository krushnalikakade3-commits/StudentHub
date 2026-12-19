import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'studenthub_token';

/**
 * Reusable Axios instance pre-configured for the StudentHub backend API.
 */
const api = axios.create({
 // baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
 baseURL: 'http://127.0.0.1:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach stored JWT automatically to outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Extracts a clean, user-friendly error message from an Axios error response.
 */
export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message === 'Network Error') {
    return 'Unable to connect to the server. Make sure the backend is running on port 5000.';
  }
  return error?.message || fallback;
};

export default api;
