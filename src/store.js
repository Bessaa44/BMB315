// Bildiri verisi: backend REST API çağrıları (eski localStorage deposunun yerini aldı).
import { api } from './api.js';

export function fetchPapers({ arama = '', durum = '', konu = '', sayfa = 1, boyut = 5 } = {}) {
  const q = new URLSearchParams({ sayfa, boyut });
  if (arama.trim()) q.set('arama', arama.trim());
  if (durum) q.set('durum', durum);
  if (konu) q.set('konu', konu);
  return api.get(`/papers?${q}`);
}

export const fetchPaper = (id) => api.get(`/papers/${id}`);
export const createPaper = (data) => api.post('/papers', data);
export const updatePaper = (id, data) => api.put(`/papers/${id}`, data);
export const deletePaper = (id) => api.delete(`/papers/${id}`);

export const changeStatus = (id, durum) => api.patch(`/papers/${id}/status`, { durum });
export const assignReviewer = (id, hakemId) => api.post(`/papers/${id}/reviewers`, { hakemId });
export const removeReviewer = (id, hakemId) => api.delete(`/papers/${id}/reviewers/${hakemId}`);
export const addReview = (id, data) => api.post(`/papers/${id}/reviews`, data);

export const fetchReviewers = () => api.get('/users?rol=hakem');
