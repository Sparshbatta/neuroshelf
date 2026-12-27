import apiClient, { unwrapApiData } from './apiClient';

export const TOKEN_KEY = 'neuroshelf_access_token';
export const USER_KEY = 'neuroshelf_user';
export const UNAUTHORIZED_EVENT = 'neuroshelf:unauthorized';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthSession(accessToken, userDto) {
  try {
    if (accessToken) {
      localStorage.setItem(TOKEN_KEY, accessToken);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }

    if (userDto) {
      localStorage.setItem(USER_KEY, JSON.stringify(userDto));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // Ignore storage quota/access errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function emitUnauthorized(message = 'Session expired. Please sign in again.') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: { message } }));
  }
}

/**
 * POST /api/v1/auth/login -> LoginResponse { accessToken, userDto }
 */
export async function login({ username, password }) {
  const response = await apiClient.post('/api/v1/auth/login', {
    username: username?.trim(),
    password,
  });

  const payload = unwrapApiData(response?.data) || {};
  const accessToken = payload.accessToken || payload.token || null;
  const userDto = payload.userDto || payload.user || null;

  if (!accessToken) {
    throw new Error('Login succeeded but no access token was returned by the server.');
  }

  setAuthSession(accessToken, userDto);
  return { accessToken, userDto };
}

/**
 * POST /api/v1/auth/register -> UserDto (201 Created)
 */
export async function register({ username, email, password }) {
  const response = await apiClient.post('/api/v1/auth/register', {
    username: username?.trim(),
    email: email?.trim(),
    password,
  });

  return unwrapApiData(response?.data) || null;
}

export const authService = {
  TOKEN_KEY,
  USER_KEY,
  UNAUTHORIZED_EVENT,
  getStoredToken,
  getStoredUser,
  setAuthSession,
  clearAuthSession,
  emitUnauthorized,
  login,
  register,
};

export default authService;
