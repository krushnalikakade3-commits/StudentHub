const StudyGoal = require('../models/StudyGoal');
const logActivity = require('../utils/logActivity');

const VALID_STATUSES = ['Pending', 'Completed'];

/**
 * Escapes special RegExp characters so search queries like "C++" work safely.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Fetches a study goal by ID and verifies the logged-in user owns it.
 */
const findOwnedStudyGoal = async (goalId, userId, res) => {
  const studyGoal = await StudyGoal.findById(goalId);

  if (!studyGoal) {
    res.status(404);
    throw new Error('Study goal not found');
  }

  if (studyGoal.user.toString() !== userId.toString()) {
    res.status(403);
    throw new Error('Not authorized to access this study goal');
  }

  return studyGoal;
};

/**
 * Validates and normalizes incoming study goal payload for create and update.
 */
const validateStudyGoalPayload = (body = {}, { isUpdate = false } = {}) => {
  const data = {};

  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2) {
      return { error: 'Title is required and must be at least 2 characters' };
    }
    data.title = body.title.trim();
  }

  if (!isUpdate || body.subject !== undefined) {
    if (typeof body.subject !== 'string' || body.subject.trim().length < 2) {
      return { error: 'Subject is required and must be at least 2 characters' };
    }
    data.subject = body.subject.trim();
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { error: 'Description must be text' };
    }
    data.description = body.description.trim();
  }

  if (!isUpdate || body.targetDuration !== undefined) {
    const duration = Number(body.targetDuration);
    if (
      body.targetDuration === '' ||
      body.targetDuration === null ||
      body.targetDuration === undefined ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      return { error: 'Target duration must be a number greater than 0 minutes' };
    }
    if (duration > 1440) {
      return { error: 'Target duration cannot exceed 1440 minutes' };
    }
    data.targetDuration = duration;
  }

  if (!isUpdate || body.studyDate !== undefined) {
    const parsedDate = new Date(body.studyDate);
    if (!body.studyDate || Number.isNaN(parsedDate.getTime())) {
      return { error: 'Please provide a valid study date' };
    }
    data.studyDate = parsedDate;
  }

  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) {
      return { error: 'Status must be Pending or Completed' };
    }
    data.status = body.status;
  }

  return { data };
};

/**
 * @desc    Create a new study goal for the logged-in user
 * @route   POST /api/study-goals
 * @access  Private
 */
const createStudyGoal = async (req, res, next) => {
  const { error, data } = validateStudyGoalPayload(req.body, { isUpdate: false });

  if (error) {
    res.status(400);
    return next(new Error(error));
  }

  if (data.status === 'Completed') {
    data.completedAt = new Date();
  }

  const studyGoal = await StudyGoal.create({
    ...data,
    user: req.user._id,
  });

  await logActivity({
    userId: req.user._id,
    type: studyGoal.status === 'Completed' ? 'study_goal_completed' : 'study_goal_created',
    entityType: 'study_goal',
    entityId: studyGoal._id,
    title: studyGoal.title,
    subject: studyGoal.subject,
    metadata: { targetDuration: studyGoal.targetDuration, studyDate: studyGoal.studyDate },
  });

  res.status(201).json({ studyGoal });
};

/**
 * @desc    Get all study goals for the logged-in user (supports search, filters, and studyDate sort)
 * @route   GET /api/study-goals
 * @access  Private
 */
const getStudyGoals = async (req, res) => {
  const { search, subject, status, sort } = req.query;
  const query = { user: req.user._id };

  if (subject && subject !== 'All') {
    query.subject = new RegExp(`^${escapeRegex(subject.trim())}$`, 'i');
  }

  if (status && status !== 'All' && VALID_STATUSES.includes(status)) {
    query.status = status;
  }

  if (search && search.trim()) {
    const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: searchRegex }, { subject: searchRegex }];
  }

  const sortDirection = sort === 'desc' || sort === 'studyDate_desc' ? -1 : 1;

  const studyGoals = await StudyGoal.find(query).sort({
    studyDate: sortDirection,
    createdAt: -1,
  });

  res.status(200).json({
    count: studyGoals.length,
    studyGoals,
  });
};

/**
 * @desc    Get a single study goal owned by the logged-in user
 * @route   GET /api/study-goals/:id
 * @access  Private
 */
const getStudyGoalById = async (req, res) => {
  const studyGoal = await findOwnedStudyGoal(req.params.id, req.user._id, res);
  res.status(200).json({ studyGoal });
};

/**
 * @desc    Update a study goal owned by the logged-in user
 * @route   PUT /api/study-goals/:id
 * @access  Private
 */
const updateStudyGoal = async (req, res, next) => {
  const studyGoal = await findOwnedStudyGoal(req.params.id, req.user._id, res);
  const { error, data } = validateStudyGoalPayload(req.body, { isUpdate: true });

  if (error) {
    res.status(400);
    return next(new Error(error));
  }

  const previousStatus = studyGoal.status;
  if (data.status && data.status !== studyGoal.status) {
    data.completedAt = data.status === 'Completed' ? new Date() : null;
  }

  Object.assign(studyGoal, data);
  const updatedStudyGoal = await studyGoal.save();

  let activityType = 'study_goal_updated';
  if (data.status && data.status !== previousStatus) {
    activityType =
      data.status === 'Completed' ? 'study_goal_completed' : 'study_goal_reopened';
  }

  await logActivity({
    userId: req.user._id,
    type: activityType,
    entityType: 'study_goal',
    entityId: updatedStudyGoal._id,
    title: updatedStudyGoal.title,
    subject: updatedStudyGoal.subject,
    metadata: {
      targetDuration: updatedStudyGoal.targetDuration,
      status: updatedStudyGoal.status,
    },
  });

  res.status(200).json({ studyGoal: updatedStudyGoal });
};

/**
 * @desc    Delete a study goal owned by the logged-in user
 * @route   DELETE /api/study-goals/:id
 * @access  Private
 */
const deleteStudyGoal = async (req, res) => {
  const studyGoal = await findOwnedStudyGoal(req.params.id, req.user._id, res);
  await studyGoal.deleteOne();

  await logActivity({
    userId: req.user._id,
    type: 'study_goal_deleted',
    entityType: 'study_goal',
    entityId: studyGoal._id,
    title: studyGoal.title,
    subject: studyGoal.subject,
  });

  res.status(200).json({
    message: 'Study goal deleted successfully',
    id: studyGoal._id,
  });
};

/**
 * @desc    Toggle a study goal between Pending and Completed
 * @route   PATCH /api/study-goals/:id/toggle
 * @access  Private
 */
const toggleStudyGoalStatus = async (req, res) => {
  const studyGoal = await findOwnedStudyGoal(req.params.id, req.user._id, res);

  const isNowCompleted = studyGoal.status !== 'Completed';
  studyGoal.status = isNowCompleted ? 'Completed' : 'Pending';
  studyGoal.completedAt = isNowCompleted ? new Date() : null;

  const updatedStudyGoal = await studyGoal.save();

  await logActivity({
    userId: req.user._id,
    type: isNowCompleted ? 'study_goal_completed' : 'study_goal_reopened',
    entityType: 'study_goal',
    entityId: updatedStudyGoal._id,
    title: updatedStudyGoal.title,
    subject: updatedStudyGoal.subject,
    metadata: {
      targetDuration: updatedStudyGoal.targetDuration,
      status: updatedStudyGoal.status,
    },
  });

  res.status(200).json({ studyGoal: updatedStudyGoal });
};

module.exports = {
  createStudyGoal,
  getStudyGoals,
  getStudyGoalById,
  updateStudyGoal,
  deleteStudyGoal,
  toggleStudyGoalStatus,
};
