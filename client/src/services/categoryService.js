import api from './api.js';

export const getCategories = () => api.get('/categories').then((res) => res.data);

export const createCategory = (name) =>
  api.post('/categories', { name }).then((res) => res.data);

export const deleteCategory = (id) =>
  api.delete(`/categories/${id}`).then((res) => res.data);
