const express = require('express');
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All analytics endpoints require an authenticated user
router.use(protect);

router.get('/dashboard', getDashboardAnalytics);

module.exports = router;
