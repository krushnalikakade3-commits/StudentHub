import api from './api';

/**
 * Fetches productivity analytics dashboard data for the selected date range (7d | 30d | 90d).
 */
export const getDashboardAnalytics = async (range = '30d') => {
  const response = await api.get('/analytics/dashboard', {
    params: { range },
  });
  return response.data;
};
