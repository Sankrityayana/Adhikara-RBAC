import client from './client';

export const authApi = {
  login: (email, password, tenantSlug) =>
    client.post('/auth/login', { email, password, tenantSlug }),

  register: (data) =>
    client.post('/auth/register', data),

  refreshToken: () => {
    const refreshToken = localStorage.getItem('sentinel_refresh_token');
    return client.post('/auth/refresh', { refreshToken });
  },

  logout: () =>
    client.post('/auth/logout'),

  getProfile: () =>
    client.get('/auth/me'),

  forgotPassword: (email) =>
    client.post('/auth/forgot-password', { email }),

  resetPassword: (token, password) =>
    client.post('/auth/reset-password', { token, password }),
};

export default authApi;
