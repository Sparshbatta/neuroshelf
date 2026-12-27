import { create } from 'zustand';
import {
  getStoredToken,
  getStoredUser,
  clearAuthSession,
  login as loginRequest,
  register as registerRequest,
} from '../services/authService';

const initialToken = getStoredToken();
const initialUser = initialToken ? getStoredUser() : null;

export const useAuthStore = create((set) => ({
  token: initialToken,
  user: initialUser,
  isAuthenticated: Boolean(initialToken),
  authError: null,
  isLoading: false,

  clearError: () => set({ authError: null }),

  login: async ({ username, password }) => {
    set({ isLoading: true, authError: null });
    try {
      const { accessToken, userDto } = await loginRequest({ username, password });
      set({
        token: accessToken,
        user: userDto,
        isAuthenticated: true,
        isLoading: false,
        authError: null,
      });
      return { ok: true, user: userDto };
    } catch (err) {
      const message = err?.message || 'Invalid username or password.';
      set({ isLoading: false, authError: message });
      return { ok: false, error: message };
    }
  },

  register: async ({ username, email, password }) => {
    set({ isLoading: true, authError: null });
    try {
      const createdUser = await registerRequest({ username, email, password });

      // Attempt auto-login immediately after successful registration
      try {
        const { accessToken, userDto } = await loginRequest({ username, password });
        set({
          token: accessToken,
          user: userDto || createdUser,
          isAuthenticated: true,
          isLoading: false,
          authError: null,
        });
        return { ok: true, autoLoggedIn: true, user: userDto || createdUser };
      } catch {
        set({ isLoading: false, authError: null });
        return { ok: true, autoLoggedIn: false, user: createdUser };
      }
    } catch (err) {
      const message = err?.message || 'Registration failed. Please try again.';
      set({ isLoading: false, authError: message });
      return { ok: false, autoLoggedIn: false, error: message };
    }
  },

  logout: () => {
    clearAuthSession();
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
      authError: null,
    });
  },

  handleUnauthorized: (message = 'Your session has expired. Please sign in again.') => {
    clearAuthSession();
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
      authError: message,
    });
  },
}));
