import api from './api';

/**
 * Fetches recent activity logs for the authenticated student.
 */
export const getRecentActivities = async (limit = 10) => {
  const response = await api.get('/activities', {
    params: { limit },
  });
  return response.data;
};
