import client from './client';

export const rolesApi = {
  list: () =>
    client.get('/roles'),

  getById: (id) =>
    client.get(`/roles/${id}`),

  create: (data) =>
    client.post('/roles', data),

  update: (id, data) =>
    client.put(`/roles/${id}`, data),

  remove: (id) =>
    client.delete(`/roles/${id}`),

  getHierarchy: () =>
    client.get('/roles/hierarchy'),

  addPermission: (roleId, permissionId) =>
    client.post(`/roles/${roleId}/permissions`, { permissionId }),

  removePermission: (roleId, permissionId) =>
    client.delete(`/roles/${roleId}/permissions/${permissionId}`),

  getPermissions: (roleId) =>
    client.get(`/roles/${roleId}/permissions`),
};

export default rolesApi;
