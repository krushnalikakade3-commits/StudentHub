const Activity = require('../models/Activity');

/**
 * @desc    Get recent activity events for the logged-in user
 * @route   GET /api/activities?limit=10
 * @access  Private
 */
const getActivities = async (req, res) => {
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 12;

  const activities = await Activity.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.status(200).json({
    count: activities.length,
    activities,
  });
};

module.exports = {
  getActivities,
};
