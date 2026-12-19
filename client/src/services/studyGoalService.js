import api from './api';

/**
 * Fetches the authenticated student's study goals with optional search, filter, and sort params.
 */
export const getStudyGoals = async ({ search, subject, status, sort } = {}) => {
  const params = {};

  if (search && search.trim()) params.search = search.trim();
  if (subject && subject !== 'All') params.subject = subject;
  if (status && status !== 'All') params.status = status;
  if (sort) params.sort = sort;

  const response = await api.get('/study-goals', { params });
  return response.data;
};

/**
 * Creates a new study goal for the authenticated student.
 */
export const createStudyGoal = async (payload) => {
  const response = await api.post('/study-goals', payload);
  return response.data;
};

/**
 * Updates an existing study goal by ID.
 */
export const updateStudyGoal = async (id, payload) => {
  const response = await api.put(`/study-goals/${id}`, payload);
  return response.data;
};

/**
 * Toggles a study goal between Pending and Completed.
 */
export const toggleStudyGoalStatus = async (id) => {
  const response = await api.patch(`/study-goals/${id}/toggle`);
  return response.data;
};

/**
 * Deletes a study goal by ID.
 */
export const deleteStudyGoal = async (id) => {
  const response = await api.delete(`/study-goals/${id}`);
  return response.data;
};
