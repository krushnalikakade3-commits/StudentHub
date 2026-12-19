import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import './AssignmentModal.css';

const buildInitialForm = (assignment) => {
  if (!assignment) {
    return {
      title: '',
      subject: '',
      dueDate: '',
      priority: 'Medium',
      status: 'Pending',
      description: '',
    };
  }

  return {
    title: assignment.title || '',
    subject: assignment.subject || '',
    dueDate: assignment.dueDate ? String(assignment.dueDate).slice(0, 10) : '',
    priority: assignment.priority || 'Medium',
    status: assignment.status || 'Pending',
    description: assignment.description || '',
  };
};

/**
 * Reusable modal dialog for creating and editing assignments.
 * Mount conditionally with a key so form state initializes cleanly each time it opens.
 */
function AssignmentModal({ initialAssignment, onClose, onSubmit, isSubmitting }) {
  const [formData, setFormData] = useState(() => buildInitialForm(initialAssignment));
  const [error, setError] = useState('');

  const isEditMode = Boolean(initialAssignment);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const validateForm = () => {
    if (formData.title.trim().length < 2) {
      return 'Title is required and must be at least 2 characters.';
    }
    if (formData.subject.trim().length < 2) {
      return 'Subject is required and must be at least 2 characters.';
    }
    if (!formData.dueDate) {
      return 'Please select a valid due date.';
    }
    return '';
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      await onSubmit({
        title: formData.title.trim(),
        subject: formData.subject.trim(),
        dueDate: formData.dueDate,
        priority: formData.priority,
        status: formData.status,
        description: formData.description.trim(),
      });
    } catch (err) {
      setError(err.message || 'Unable to save assignment.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => !isSubmitting && onClose()}
      role="presentation"
    >
      <div
        className="modal-card surface-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assignment-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="assignment-modal-title">
              {isEditMode ? 'Edit Assignment' : 'New Assignment'}
            </h2>
            <p>
              {isEditMode
                ? 'Update coursework details and save changes.'
                : 'Add a coursework task to track your deadline.'}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleFormSubmit} noValidate>
          <ErrorMessage message={error} />

          <div className="modal-field">
            <label htmlFor="assignment-title">Title *</label>
            <input
              id="assignment-title"
              name="title"
              type="text"
              maxLength={120}
              placeholder="e.g., DBMS Normalization Lab"
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          <div className="modal-row">
            <div className="modal-field">
              <label htmlFor="assignment-subject">Subject *</label>
              <input
                id="assignment-subject"
                name="subject"
                type="text"
                maxLength={80}
                placeholder="e.g., Database Systems"
                value={formData.subject}
                onChange={handleChange}
              />
            </div>

            <div className="modal-field">
              <label htmlFor="assignment-dueDate">Due Date *</label>
              <input
                id="assignment-dueDate"
                name="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="modal-row">
            <div className="modal-field">
              <label htmlFor="assignment-priority">Priority</label>
              <select
                id="assignment-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="modal-field">
              <label htmlFor="assignment-status">Status</label>
              <select
                id="assignment-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="modal-field">
            <label htmlFor="assignment-description">Description</label>
            <textarea
              id="assignment-description"
              name="description"
              rows={3}
              maxLength={1000}
              placeholder="Optional notes, deliverables, or submission instructions..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Creating...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssignmentModal;
