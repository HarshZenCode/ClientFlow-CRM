import { api } from './client.js';

const data = (response) => response.data.data;
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));

export const authApi = {
  health: () => api.get('/health'),
  login: (body) => api.post('/auth/login', body).then(data),
  me: () => api.get('/auth/me').then(data),
  logout: () => api.post('/auth/logout'),
  changePassword: (body) => api.post('/auth/change-password', body),
  updateProfile: (body) => api.patch('/profile', body).then(data),
};

export const dashboardApi = {
  summary: (p) => api.get('/dashboard/summary', { params: clean(p) }).then(data),
  revenue: (p) => api.get('/dashboard/revenue', { params: clean(p) }).then(data),
  pipeline: (p) => api.get('/dashboard/pipeline', { params: clean(p) }).then(data),
  activities: () => api.get('/dashboard/activities').then(data),
};

export const leadsApi = {
  list: (p) => api.get('/leads', { params: clean(p) }).then((r) => r.data),
  get: (id) => api.get(`/leads/${id}`).then(data),
  create: (body) => api.post('/leads', body).then(data),
  update: (id, body) => api.patch(`/leads/${id}`, body).then(data),
  archive: (id) => api.delete(`/leads/${id}`),
  assign: (id, assignedToId) => api.patch(`/leads/${id}/assign`, { assignedToId }).then(data),
  convert: (id, body) => api.post(`/leads/${id}/convert`, body).then(data),
  importCsv: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/leads/import', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(data);
  },
};

export const customersApi = {
  list: (p) => api.get('/customers', { params: clean(p) }).then((r) => r.data),
  get: (id) => api.get(`/customers/${id}`).then(data),
  create: (body) => api.post('/customers', body).then(data),
  update: (id, body) => api.put(`/customers/${id}`, body).then(data),
  archive: (id) => api.delete(`/customers/${id}`),
};

export const companiesApi = {
  list: (p) => api.get('/companies', { params: clean(p) }).then((r) => r.data),
  industries: () => api.get('/companies/industries').then(data),
  get: (id) => api.get(`/companies/${id}`).then(data),
  create: (body) => api.post('/companies', body).then(data),
  update: (id, body) => api.put(`/companies/${id}`, body).then(data),
  archive: (id) => api.delete(`/companies/${id}`),
};

export const dealsApi = {
  list: (p) => api.get('/deals', { params: clean(p) }).then((r) => r.data),
  board: (p) => api.get('/deals/board', { params: clean(p) }).then(data),
  get: (id) => api.get(`/deals/${id}`).then(data),
  create: (body) => api.post('/deals', body).then(data),
  update: (id, body) => api.patch(`/deals/${id}`, body).then(data),
  changeStage: (id, body) => api.patch(`/deals/${id}/stage`, body).then(data),
};

export const tasksApi = {
  list: (p) => api.get('/tasks', { params: clean(p) }).then((r) => r.data),
  create: (body) => api.post('/tasks', body).then(data),
  update: (id, body) => api.patch(`/tasks/${id}`, body).then(data),
  complete: (id) => api.patch(`/tasks/${id}/complete`).then(data),
  archive: (id) => api.delete(`/tasks/${id}`),
};

export const activityApi = {
  recent: () => api.get('/activities').then(data),
  create: (body) => api.post('/activities', body).then(data),
  createNote: (body) => api.post('/notes', body).then(data),
  deleteNote: (id) => api.delete(`/notes/${id}`),
};

export const reportsApi = {
  sales: (p) => api.get('/reports/sales', { params: clean(p) }).then(data),
  leads: (p) => api.get('/reports/leads', { params: clean(p) }).then(data),
  performance: (p) => api.get('/reports/performance', { params: clean(p) }).then(data),
};

export const usersApi = {
  list: (p) => api.get('/users', { params: clean(p) }).then((r) => r.data),
  options: () => api.get('/users/options').then(data),
  create: (body) => api.post('/users', body).then(data),
  update: (id, body) => api.patch(`/users/${id}`, body).then(data),
  resetPassword: (id) => api.post(`/users/${id}/reset-password`).then(data),
};

export const searchApi = {
  search: (q) => api.get('/search', { params: { q } }).then(data),
};

export const publicApi = {
  stats: () => api.get('/public/stats').then(data),
  submitInquiry: (body) => api.post('/public/inquiries', body).then(data),
};

export const adminApi = {
  overview: () => api.get('/admin/overview').then(data),
  inquiries: (p) => api.get('/admin/inquiries', { params: clean(p) }).then((r) => r.data),
  logCall: (id, body) => api.post(`/admin/inquiries/${id}/calls`, body).then(data),
  assign: (id, assignedToId) => api.patch(`/admin/inquiries/${id}/assign`, { assignedToId }).then(data),
};
