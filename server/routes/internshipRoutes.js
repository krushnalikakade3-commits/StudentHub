const express = require('express');
const {
  createInternship,
  getInternships,
  getInternshipById,
  updateInternship,
  deleteInternship,
} = require('../controllers/internshipController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All internship endpoints require an authenticated user
router.use(protect);

router.route('/').get(getInternships).post(createInternship);

router
  .route('/:id')
  .get(getInternshipById)
  .put(updateInternship)
  .delete(deleteInternship);

module.exports = router;
