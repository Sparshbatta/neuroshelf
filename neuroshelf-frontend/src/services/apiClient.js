import axios from 'axios';
import { getStoredToken, clearAuthSession, emitUnauthorized } from './authService';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8090';

/**
 * Unwraps CustomApiResponse<T> ({ success, message, data, timestamp }) when present.
 */
export function unwrapApiData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload && 'success' in payload) {
    return payload.data;
  }
  return payload;
}

function extractErrorMessage(error) {
  const responseData = error?.response?.data;

  if (responseData && typeof responseData === 'object') {
    // Validation errors from GlobalExceptionHandler return { message, data: { field: msg } }
    if (
      responseData.data &&
      typeof responseData.data === 'object' &&
      !Array.isArray(responseData.data)
    ) {
      const fieldMessages = Object.values(responseData.data).filter(Boolean);
      if (fieldMessages.length > 0) {
        return fieldMessages.join(' · ');
      }
    }
    if (responseData.message) {
      return responseData.message;
    }
    if (typeof responseData.error === 'string' && responseData.error) {
      return responseData.error;
    }
  }

  if (typeof responseData === 'string' && responseData.trim()) {
    return responseData;
  }

  return error?.message || `Unable to reach NeuroShelf backend on ${API_BASE_URL}`;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint = requestUrl.includes('/api/v1/auth/');
    const message = extractErrorMessage(error);

    if (status === 401 && !isAuthEndpoint) {
      clearAuthSession();
      emitUnauthorized(message || 'Your session has expired. Please sign in again.');
    }

    const normalizedError = new Error(message);
    normalizedError.status = status;
    return Promise.reject(normalizedError);
  }
);

export default apiClient;
