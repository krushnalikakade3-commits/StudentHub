const Activity = require('../models/Activity');

/**
 * Persists a user-scoped activity event without failing the primary request if logging errors.
 */
const logActivity = async ({
  userId,
  type,
  entityType,
  entityId,
  title,
  subject = '',
  metadata = {},
}) => {
  try {
    await Activity.create({
      user: userId,
      type,
      entityType,
      entityId,
      title,
      subject,
      metadata,
    });
  } catch (err) {
    // Activity logging should not break core CRUD operations
    console.error('Activity log error:', err.message);
  }
};

module.exports = logActivity;
