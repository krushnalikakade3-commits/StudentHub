const express = require('express');
const {
  getProfile,
  updateProfile,
  changePassword,
} = require('../controllers/profileController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All profile endpoints require an authenticated user
router.use(protect);

router.route('/').get(getProfile).put(updateProfile);
router.put('/change-password', changePassword);

module.exports = router;
