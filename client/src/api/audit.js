import client from './client';

export const auditApi = {
  list: (params = {}) =>
    client.get('/audit', { params }),

  getById: (id) =>
    client.get(`/audit/${id}`),

  getStats: () =>
    client.get('/audit/stats'),

  exportLogs: (params = {}, format = 'csv') =>
    client.get('/audit/export', {
      params: { ...params, format },
      responseType: 'blob',
    }),
};

export default auditApi;
