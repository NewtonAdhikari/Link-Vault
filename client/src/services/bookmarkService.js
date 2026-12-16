import api from './api.js';

// All bookmark API calls in one place. Each function resolves with the
// response body ({ success, count?, data?, message? }) so components stay clean.
export const getBookmarks = (params = {}) =>
  api.get('/bookmarks', { params }).then((res) => res.data);

export const getBookmarkStats = () => api.get('/bookmarks/stats').then((res) => res.data);

export const createBookmark = (payload) =>
  api.post('/bookmarks', payload).then((res) => res.data);

export const updateBookmark = (id, payload) =>
  api.put(`/bookmarks/${id}`, payload).then((res) => res.data);

export const deleteBookmark = (id) =>
  api.delete(`/bookmarks/${id}`).then((res) => res.data);

export const toggleFavorite = (id) =>
  api.patch(`/bookmarks/${id}/favorite`).then((res) => res.data);
