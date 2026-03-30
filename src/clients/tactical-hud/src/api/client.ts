import axios from 'axios';

/**
 * Central API client for the frontend.
 *
 * BEGINNER OVERVIEW:
 * - We create a single axios instance with the backend base URL.
 * - A "request interceptor" automatically attaches the access token (if present).
 * - A "response interceptor" watches for 401 errors and tries to refresh the token.
 *
 * This keeps token logic in ONE place instead of repeating it in every component.
 */
const api = axios.create({
  baseURL: 'http://localhost:8000', // Change this if your backend runs on a different host/port
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token before every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      // Standard way the backend expects the JWT, see app/core/dependencies.py
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor to handle token refresh on 401 (Unauthorized)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as any;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Call refresh endpoint.
        const response = await axios.post('http://localhost:8000/auth/refresh', {
          refresh_token: refreshToken,
        });

        const { access_token, refresh_token: newRefreshToken } = response.data;

        // Update tokens in localStorage
        localStorage.setItem('access_token', access_token);
        if (newRefreshToken) {
          localStorage.setItem('refresh_token', newRefreshToken);
        }

        // Retry original tactical request
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return api(originalRequest);
      } catch (refreshError) {
        // If refresh fails, clear node tokens and redirect to login
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
