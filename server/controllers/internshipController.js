const Internship = require('../models/Internship');

const VALID_STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

/**
 * Escapes special RegExp characters so search queries like "C++" work safely.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Checks whether a string is a valid HTTP or HTTPS URL.
 */
const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Fetches an internship record by ID and verifies the logged-in user owns it.
 */
const findOwnedInternship = async (internshipId, userId, res) => {
  const internship = await Internship.findById(internshipId);

  if (!internship) {
    res.status(404);
    throw new Error('Internship not found');
  }

  if (internship.user.toString() !== userId.toString()) {
    res.status(403);
    throw new Error('Not authorized to access this internship');
  }

  return internship;
};

/**
 * Validates and normalizes incoming internship payload for create and update.
 */
const validateInternshipPayload = (body = {}, { isUpdate = false } = {}) => {
  const data = {};

  if (!isUpdate || body.company !== undefined) {
    if (typeof body.company !== 'string' || body.company.trim().length < 2) {
      return { error: 'Company name is required and must be at least 2 characters' };
    }
    if (body.company.trim().length > 100) {
      return { error: 'Company name cannot exceed 100 characters' };
    }
    data.company = body.company.trim();
  }

  if (!isUpdate || body.role !== undefined) {
    if (typeof body.role !== 'string' || body.role.trim().length < 2) {
      return { error: 'Role is required and must be at least 2 characters' };
    }
    if (body.role.trim().length > 100) {
      return { error: 'Role cannot exceed 100 characters' };
    }
    data.role = body.role.trim();
  }

  if (!isUpdate || body.applicationDate !== undefined) {
    const isStringOrDate =
      typeof body.applicationDate === 'string' || body.applicationDate instanceof Date;
    const parsedDate = isStringOrDate ? new Date(body.applicationDate) : null;
    if (!body.applicationDate || !parsedDate || Number.isNaN(parsedDate.getTime())) {
      return { error: 'Please provide a valid application date' };
    }
    data.applicationDate = parsedDate;
  }

  if (body.link !== undefined && body.link !== null) {
    if (typeof body.link !== 'string') {
      return { error: 'Application link must be a valid URL string' };
    }
    const trimmedLink = body.link.trim();
    if (trimmedLink.length > 500) {
      return { error: 'Application link cannot exceed 500 characters' };
    }
    if (trimmedLink && !isValidHttpUrl(trimmedLink)) {
      return { error: 'Please provide a valid URL starting with http:// or https://' };
    }
    data.link = trimmedLink;
  } else if (body.link === null) {
    data.link = '';
  }

  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) {
      return { error: 'Status must be Applied, Interview, Selected, or Rejected' };
    }
    data.status = body.status;
  }

  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string') {
      return { error: 'Notes must be text' };
    }
    const trimmedNotes = body.notes.trim();
    if (trimmedNotes.length > 1000) {
      return { error: 'Notes cannot exceed 1000 characters' };
    }
    data.notes = trimmedNotes;
  } else if (body.notes === null) {
    data.notes = '';
  }

  return { data };
};

/**
 * @desc    Create a new internship application for the logged-in user
 * @route   POST /api/internships
 * @access  Private
 */
const createInternship = async (req, res, next) => {
  const { error, data } = validateInternshipPayload(req.body, { isUpdate: false });

  if (error) {
    res.status(400);
    return next(new Error(error));
  }

  const internship = await Internship.create({
    ...data,
    user: req.user._id,
  });

  res.status(201).json({ internship });
};

/**
 * @desc    Get all internships for the logged-in user (supports search, status filter, and applicationDate sort)
 * @route   GET /api/internships
 * @access  Private
 */
const getInternships = async (req, res) => {
  const { search, status, sort } = req.query;
  const query = { user: req.user._id };

  if (status && status !== 'All' && VALID_STATUSES.includes(status)) {
    query.status = status;
  }

  if (search && typeof search === 'string' && search.trim()) {
    const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ company: searchRegex }, { role: searchRegex }];
  }

  const sortDirection = sort === 'asc' || sort === 'applicationDate_asc' ? 1 : -1;

  const internships = await Internship.find(query).sort({
    applicationDate: sortDirection,
    createdAt: -1,
  });

  res.status(200).json({
    count: internships.length,
    internships,
  });
};

/**
 * @desc    Get a single internship owned by the logged-in user
 * @route   GET /api/internships/:id
 * @access  Private
 */
const getInternshipById = async (req, res) => {
  const internship = await findOwnedInternship(req.params.id, req.user._id, res);
  res.status(200).json({ internship });
};

/**
 * @desc    Update an internship owned by the logged-in user
 * @route   PUT /api/internships/:id
 * @access  Private
 */
const updateInternship = async (req, res, next) => {
  const internship = await findOwnedInternship(req.params.id, req.user._id, res);
  const { error, data } = validateInternshipPayload(req.body, { isUpdate: true });

  if (error) {
    res.status(400);
    return next(new Error(error));
  }

  Object.assign(internship, data);
  const updatedInternship = await internship.save();

  res.status(200).json({ internship: updatedInternship });
};

/**
 * @desc    Delete an internship owned by the logged-in user
 * @route   DELETE /api/internships/:id
 * @access  Private
 */
const deleteInternship = async (req, res) => {
  const internship = await findOwnedInternship(req.params.id, req.user._id, res);
  await internship.deleteOne();

  res.status(200).json({
    message: 'Internship deleted successfully',
    id: internship._id,
  });
};

module.exports = {
  createInternship,
  getInternships,
  getInternshipById,
  updateInternship,
  deleteInternship,
};
