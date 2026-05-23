import client from './client';

export const permissionsApi = {
  list: () =>
    client.get('/permissions'),

  getMatrix: () =>
    client.get('/permissions/matrix'),
};

export default permissionsApi;
