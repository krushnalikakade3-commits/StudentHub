const User = require('../models/User');

/**
 * Formats safe public user fields for API responses (never includes password).
 */
const formatProfileUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  university: user.university || '',
  major: user.major || '',
  academicYear: user.academicYear || '',
  bio: user.bio || '',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * @desc    Get the authenticated student's profile
 * @route   GET /api/profile
 * @access  Private
 */
const getProfile = async (req, res, next) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    return next(new Error('User profile not found'));
  }

  res.status(200).json({ user: formatProfileUser(user) });
};

/**
 * @desc    Update the authenticated student's academic profile
 * @route   PUT /api/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    return next(new Error('User profile not found'));
  }

  const body = req.body || {};

  if (typeof body.fullName !== 'string' || body.fullName.trim().length < 2) {
    res.status(400);
    return next(new Error('Full name is required and must be at least 2 characters'));
  }
  if (body.fullName.trim().length > 80) {
    res.status(400);
    return next(new Error('Full name cannot exceed 80 characters'));
  }

  const optionalStringFields = [
    { key: 'university', label: 'University', max: 120 },
    { key: 'major', label: 'Major / Department', max: 100 },
    { key: 'academicYear', label: 'Academic year', max: 50 },
    { key: 'bio', label: 'Bio', max: 300 },
  ];

  for (const field of optionalStringFields) {
    if (body[field.key] !== undefined && body[field.key] !== null) {
      if (typeof body[field.key] !== 'string') {
        res.status(400);
        return next(new Error(`${field.label} must be text`));
      }
      if (body[field.key].trim().length > field.max) {
        res.status(400);
        return next(new Error(`${field.label} cannot exceed ${field.max} characters`));
      }
    }
  }

  user.fullName = body.fullName.trim();
  if (body.university !== undefined) {
    user.university = body.university === null ? '' : body.university.trim();
  }
  if (body.major !== undefined) {
    user.major = body.major === null ? '' : body.major.trim();
  }
  if (body.academicYear !== undefined) {
    user.academicYear = body.academicYear === null ? '' : body.academicYear.trim();
  }
  if (body.bio !== undefined) {
    user.bio = body.bio === null ? '' : body.bio.trim();
  }

  const updatedUser = await user.save();

  res.status(200).json({
    message: 'Profile updated successfully',
    user: formatProfileUser(updatedUser),
  });
};

/**
 * @desc    Verify current password and update password for the authenticated student
 * @route   PUT /api/profile/change-password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body || {};

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    res.status(400);
    return next(new Error('Please fill in current password, new password, and confirmation'));
  }

  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    typeof confirmNewPassword !== 'string'
  ) {
    res.status(400);
    return next(new Error('Invalid password input format'));
  }

  if (newPassword.length < 6) {
    res.status(400);
    return next(new Error('New password must be at least 6 characters'));
  }

  if (newPassword !== confirmNewPassword) {
    res.status(400);
    return next(new Error('New passwords do not match'));
  }

  if (newPassword === currentPassword) {
    res.status(400);
    return next(new Error('New password must be different from your current password'));
  }

  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    res.status(404);
    return next(new Error('User account not found'));
  }

  const isCurrentPasswordValid = await user.matchPassword(currentPassword);
  if (!isCurrentPasswordValid) {
    res.status(400);
    return next(new Error('Current password is incorrect'));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    message: 'Password updated successfully',
  });
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
