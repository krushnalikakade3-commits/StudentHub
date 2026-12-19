import api from './api';

/**
 * Fetches the authenticated student's profile details.
 */
export const getProfile = async () => {
  const response = await api.get('/profile');
  return response.data;
};

/**
 * Updates the authenticated student's academic profile.
 */
export const updateProfile = async (payload) => {
  const response = await api.put('/profile', payload);
  return response.data;
};

/**
 * Verifies the current password and updates the password securely.
 */
export const changePassword = async (payload) => {
  const response = await api.put('/profile/change-password', payload);
  return response.data;
};
