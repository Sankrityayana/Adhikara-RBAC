import client from './client';

export const usersApi = {
  list: (params = {}) =>
    client.get('/users', { params }),

  getById: (id) =>
    client.get(`/users/${id}`),

  create: (data) =>
    client.post('/users', data),

  update: (id, data) =>
    client.put(`/users/${id}`, data),

  remove: (id) =>
    client.delete(`/users/${id}`),

  updateStatus: (id, status) =>
    client.patch(`/users/${id}/status`, { status }),

  assignRole: (userId, roleId) =>
    client.post(`/users/${userId}/roles`, { roleId }),

  revokeRole: (userId, roleId) =>
    client.delete(`/users/${userId}/roles/${roleId}`),

  getUserRoles: (id) =>
    client.get(`/users/${id}/roles`),

  getUserSessions: (id) =>
    client.get(`/users/${id}/sessions`),

  revokeSession: (userId, sessionId) =>
    client.delete(`/users/${userId}/sessions/${sessionId}`),
};

export default usersApi;
