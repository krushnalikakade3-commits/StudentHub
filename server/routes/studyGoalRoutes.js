const express = require('express');
const {
  createStudyGoal,
  getStudyGoals,
  getStudyGoalById,
  updateStudyGoal,
  deleteStudyGoal,
  toggleStudyGoalStatus,
} = require('../controllers/studyGoalController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All study goal endpoints require an authenticated user
router.use(protect);

router.route('/').get(getStudyGoals).post(createStudyGoal);

router
  .route('/:id')
  .get(getStudyGoalById)
  .put(updateStudyGoal)
  .delete(deleteStudyGoal);

router.patch('/:id/toggle', toggleStudyGoalStatus);

module.exports = router;
