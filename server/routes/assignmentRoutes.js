const express = require('express');
const {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  toggleAssignmentStatus,
  deleteAssignment,
} = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All assignment endpoints require an authenticated user
router.use(protect);

router.route('/').get(getAssignments).post(createAssignment);

router
  .route('/:id')
  .get(getAssignmentById)
  .put(updateAssignment)
  .delete(deleteAssignment);

router.patch('/:id/toggle', toggleAssignmentStatus);

module.exports = router;
