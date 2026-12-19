//console.log("REQ BODY:", req.body);
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

/**
 * Formats safe public user fields for API responses (never includes password).
 */
const formatUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  university: user.university,
  major: user.major,
  academicYear: user.academicYear,
  bio: user.bio,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new student account
 * @route   POST /api/auth/register
 * @access  Public
 */
   const registerUser = async (req, res, next) => {

  // Debugging: check what Postman sends
  //console.log("REQ BODY:", req.body);

  const { fullName, email, password, confirmPassword } = req.body || {};

  if (!fullName || !email || !password || !confirmPassword) {
    res.status(400);
    return next(new Error('Please fill in all required fields'));
  }

  if (typeof fullName !== 'string' || fullName.trim().length < 2) {
    res.status(400);
    return next(new Error('Full name must be at least 2 characters'));
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    res.status(400);
    return next(new Error('Please provide a valid email address'));
  }

  if (typeof password !== 'string' || password.length < 6) {
    res.status(400);
    return next(new Error('Password must be at least 6 characters'));
  }

  if (password !== confirmPassword) {
    res.status(400);
    return next(new Error('Passwords do not match'));
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    res.status(400);
    return next(new Error('An account with this email already exists'));
  }

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
  });

  res.status(201).json({
    user: formatUser(user),
    token: generateToken(user._id),
  });
};

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    res.status(400);
    return next(new Error('Please provide both email and password'));
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.matchPassword(String(password)))) {
    res.status(401);
    return next(new Error('Invalid email or password'));
  }

  res.status(200).json({
    user: formatUser(user),
    token: generateToken(user._id),
  });
};

/**
 * @desc    Get currently logged-in user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  res.status(200).json({
    user: formatUser(req.user),
  });
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
};
