import api from './api';

/**
 * Fetches the authenticated student's internships with optional search, status filter, and sort params.
 */
export const getInternships = async ({ search, status, sort } = {}) => {
  const params = {};

  if (search && search.trim()) params.search = search.trim();
  if (status && status !== 'All') params.status = status;
  if (sort) params.sort = sort;

  const response = await api.get('/internships', { params });
  return response.data;
};

/**
 * Fetches a single internship record by ID.
 */
export const getInternshipById = async (id) => {
  const response = await api.get(`/internships/${id}`);
  return response.data;
};

/**
 * Creates a new internship application for the authenticated student.
 */
export const createInternship = async (payload) => {
  const response = await api.post('/internships', payload);
  return response.data;
};

/**
 * Updates an existing internship application by ID.
 */
export const updateInternship = async (id, payload) => {
  const response = await api.put(`/internships/${id}`, payload);
  return response.data;
};

/**
 * Deletes an internship application by ID.
 */
export const deleteInternship = async (id) => {
  const response = await api.delete(`/internships/${id}`);
  return response.data;
};
