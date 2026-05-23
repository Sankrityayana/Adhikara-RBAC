import { create } from 'zustand';
import { authApi } from '../api/auth';

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('adhikara_token') || null,
  refreshToken: localStorage.getItem('adhikara_refresh_token') || null,
  isAuthenticated: !!localStorage.getItem('adhikara_token'),
  isLoading: false,
  error: null,
  tenant: null,

  login: async (email, password, tenantSlug) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await authApi.login(email, password, tenantSlug);
      const response = data.data || data;
      const token = response.token || response.accessToken;
      const refreshToken = response.refreshToken;
      const user = response.user;
      const tenant = response.tenant;

      if (token) {
        localStorage.setItem('adhikara_token', token);
      }
      if (refreshToken) {
        localStorage.setItem('adhikara_refresh_token', refreshToken);
      }
      if (user) {
        localStorage.setItem('adhikara_user', JSON.stringify(user));
      }

      set({
        user,
        token,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
        tenant,
        error: null,
      });

      return data;
    } catch (error) {
      const message = error?.message || error?.response?.data?.message || 'Login failed. Please check your credentials.';
      set({
        isLoading: false,
        error: message,
      });
      throw error;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.register(data);
      set({ isLoading: false });
      return response.data;
    } catch (error) {
      set({
        isLoading: false,
        error: error.message || 'Registration failed',
      });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Proceed with logout even if API call fails
    }
    localStorage.removeItem('adhikara_token');
    localStorage.removeItem('adhikara_refresh_token');
    localStorage.removeItem('adhikara_user');
    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      tenant: null,
      error: null,
    });
  },

  refreshTokenAction: async () => {
    try {
      const { data } = await authApi.refreshToken();
      const token = data.data?.accessToken || data.data?.token;
      localStorage.setItem('adhikara_token', token);
      if (data.data?.refreshToken) {
        localStorage.setItem('adhikara_refresh_token', data.data.refreshToken);
      }
      set({ token });
      return token;
    } catch {
      get().logout();
      throw new Error('Session expired');
    }
  },

  loadUser: async () => {
    const token = localStorage.getItem('adhikara_token');
    if (!token) {
      set({ isAuthenticated: false, isLoading: false });
      return;
    }

    set({ isLoading: true });
    try {
      const { data } = await authApi.getProfile();
      const user = data.data.user || data.data;
      const tenant = data.data.tenant || null;

      localStorage.setItem('adhikara_user', JSON.stringify(user));

      set({
        user,
        tenant,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch {
      // If profile load fails, try cached user
      const cached = localStorage.getItem('adhikara_user');
      if (cached) {
        try {
          set({
            user: JSON.parse(cached),
            isAuthenticated: true,
            isLoading: false,
          });
          return;
        } catch {
          // Invalid cache
        }
      }
      set({ isLoading: false, isAuthenticated: false });
    }
  },

  hasPermission: (resource, action) => {
    const { user } = get();
    if (!user) return false;

    if (user.role === 'super_admin' || user.isSuperAdmin) return true;

    const permissions = user.permissions || [];
    return permissions.some(
      (p) =>
        (p.resource === resource && p.action === action) ||
        (p.resource === resource && p.action === '*') ||
        (p.resource === '*' && p.action === '*')
    );
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
