const Assignment = require('../models/Assignment');
const logActivity = require('../utils/logActivity');

const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
const VALID_STATUSES = ['Pending', 'Completed'];

/**
 * Escapes special RegExp characters so searches like "C++" work safely.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Fetches an assignment by ID and verifies the logged-in user owns it.
 */
const findOwnedAssignment = async (assignmentId, userId, res) => {
  const assignment = await Assignment.findById(assignmentId);

  if (!assignment) {
    res.status(404);
    throw new Error('Assignment not found');
  }

  if (assignment.user.toString() !== userId.toString()) {
    res.status(403);
    throw new Error('Not authorized to access this assignment');
  }

  return assignment;
};

/**
 * Validates and normalizes incoming assignment payload for create and update.
 */
const validateAssignmentPayload = (body = {}, { isUpdate = false } = {}) => {
  const data = {};

  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2) {
      return { error: 'Title is required and must be at least 2 characters' };
    }
    data.title = body.title.trim();
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { error: 'Description must be text' };
    }
    data.description = body.description.trim();
  }

  if (!isUpdate || body.subject !== undefined) {
    if (typeof body.subject !== 'string' || body.subject.trim().length < 2) {
      return { error: 'Subject is required and must be at least 2 characters' };
    }
    data.subject = body.subject.trim();
  }

  if (!isUpdate || body.dueDate !== undefined) {
    const parsedDate = new Date(body.dueDate);
    if (!body.dueDate || Number.isNaN(parsedDate.getTime())) {
      return { error: 'Please provide a valid due date' };
    }
    data.dueDate = parsedDate;
  }

  if (body.priority !== undefined) {
    if (!VALID_PRIORITIES.includes(body.priority)) {
      return { error: 'Priority must be High, Medium, or Low' };
    }
    data.priority = body.priority;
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
 * @desc    Get all assignments for the logged-in user (supports search, filters, and dueDate sort)
 * @route   GET /api/assignments
 * @access  Private
 */
const getAssignments = async (req, res) => {
  const { search, subject, status, priority, sort } = req.query;
  const query = { user: req.user._id };

  if (subject && subject !== 'All') {
    query.subject = new RegExp(`^${escapeRegex(subject.trim())}$`, 'i');
  }

  if (status && status !== 'All' && VALID_STATUSES.includes(status)) {
    query.status = status;
  }

  if (priority && priority !== 'All' && VALID_PRIORITIES.includes(priority)) {
    query.priority = priority;
  }

  if (search && search.trim()) {
    const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { subject: searchRegex },
    ];
  }

  const sortDirection = sort === 'desc' || sort === 'dueDate_desc' ? -1 : 1;

  const assignments = await Assignment.find(query).sort({
    dueDate: sortDirection,
    createdAt: -1,
  });

  res.status(200).json({
    count: assignments.length,
    assignments,
  });
};

/**
 * @desc    Get a single assignment owned by the logged-in user
 * @route   GET /api/assignments/:id
 * @access  Private
 */
const getAssignmentById = async (req, res) => {
  const assignment = await findOwnedAssignment(req.params.id, req.user._id, res);
  res.status(200).json({ assignment });
};

/**
 * @desc    Create a new assignment for the logged-in user
 * @route   POST /api/assignments
 * @access  Private
 */
const createAssignment = async (req, res, next) => {
  const { error, data } = validateAssignmentPayload(req.body, { isUpdate: false });

  if (error) {
    res.status(400);
    return next(new Error(error));
  }

  if (data.status === 'Completed') {
    data.completedAt = new Date();
  }

  const assignment = await Assignment.create({
    ...data,
    user: req.user._id,
  });

  await logActivity({
    userId: req.user._id,
    type: assignment.status === 'Completed' ? 'assignment_completed' : 'assignment_created',
    entityType: 'assignment',
    entityId: assignment._id,
    title: assignment.title,
    subject: assignment.subject,
    metadata: { priority: assignment.priority, dueDate: assignment.dueDate },
  });

  res.status(201).json({ assignment });
};

/**
 * @desc    Update an assignment owned by the logged-in user
 * @route   PUT /api/assignments/:id
 * @access  Private
 */
const updateAssignment = async (req, res, next) => {
  const assignment = await findOwnedAssignment(req.params.id, req.user._id, res);
  const { error, data } = validateAssignmentPayload(req.body, { isUpdate: true });

  if (error) {
    res.status(400);
    return next(new Error(error));
  }

  const previousStatus = assignment.status;
  if (data.status && data.status !== assignment.status) {
    data.completedAt = data.status === 'Completed' ? new Date() : null;
  }

  Object.assign(assignment, data);
  const updatedAssignment = await assignment.save();

  let activityType = 'assignment_updated';
  if (data.status && data.status !== previousStatus) {
    activityType =
      data.status === 'Completed' ? 'assignment_completed' : 'assignment_reopened';
  }

  await logActivity({
    userId: req.user._id,
    type: activityType,
    entityType: 'assignment',
    entityId: updatedAssignment._id,
    title: updatedAssignment.title,
    subject: updatedAssignment.subject,
    metadata: { priority: updatedAssignment.priority, status: updatedAssignment.status },
  });

  res.status(200).json({ assignment: updatedAssignment });
};

/**
 * @desc    Toggle an assignment between Pending and Completed
 * @route   PATCH /api/assignments/:id/toggle
 * @access  Private
 */
const toggleAssignmentStatus = async (req, res) => {
  const assignment = await findOwnedAssignment(req.params.id, req.user._id, res);

  const isNowCompleted = assignment.status !== 'Completed';
  assignment.status = isNowCompleted ? 'Completed' : 'Pending';
  assignment.completedAt = isNowCompleted ? new Date() : null;

  const updatedAssignment = await assignment.save();

  await logActivity({
    userId: req.user._id,
    type: isNowCompleted ? 'assignment_completed' : 'assignment_reopened',
    entityType: 'assignment',
    entityId: updatedAssignment._id,
    title: updatedAssignment.title,
    subject: updatedAssignment.subject,
    metadata: { priority: updatedAssignment.priority, status: updatedAssignment.status },
  });

  res.status(200).json({ assignment: updatedAssignment });
};

/**
 * @desc    Delete an assignment owned by the logged-in user
 * @route   DELETE /api/assignments/:id
 * @access  Private
 */
const deleteAssignment = async (req, res) => {
  const assignment = await findOwnedAssignment(req.params.id, req.user._id, res);
  await assignment.deleteOne();

  await logActivity({
    userId: req.user._id,
    type: 'assignment_deleted',
    entityType: 'assignment',
    entityId: assignment._id,
    title: assignment.title,
    subject: assignment.subject,
  });

  res.status(200).json({
    message: 'Assignment deleted successfully',
    id: assignment._id,
  });
};

module.exports = {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  toggleAssignmentStatus,
  deleteAssignment,
};
