import api from './api';

/**
 * Fetches the authenticated student's assignments with optional search, filter, and sort params.
 */
export const getAssignments = async ({ search, subject, status, priority, sort } = {}) => {
  const params = {};

  if (search && search.trim()) params.search = search.trim();
  if (subject && subject !== 'All') params.subject = subject;
  if (status && status !== 'All') params.status = status;
  if (priority && priority !== 'All') params.priority = priority;
  if (sort) params.sort = sort;

  const response = await api.get('/assignments', { params });
  return response.data;
};

export const createAssignment = async (payload) => {
  const response = await api.post('/assignments', payload);
  return response.data;
};

export const updateAssignment = async (id, payload) => {
  const response = await api.put(`/assignments/${id}`, payload);
  return response.data;
};

export const toggleAssignmentStatus = async (id) => {
  const response = await api.patch(`/assignments/${id}/toggle`);
  return response.data;
};

export const deleteAssignment = async (id) => {
  const response = await api.delete(`/assignments/${id}`);
  return response.data;
};
