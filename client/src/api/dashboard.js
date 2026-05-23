import client from './client';

export const dashboardApi = {
  getStats: () =>
    client.get('/dashboard/stats'),

  getActivity: (limit = 10) =>
    client.get('/dashboard/activity', { params: { limit } }),

  getLoginTrends: (days = 7) =>
    client.get('/dashboard/login-trends', { params: { days } }),

  getSecurityEvents: () =>
    client.get('/dashboard/security-events'),
};

export default dashboardApi;
