import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import './StudyGoalModal.css';

const buildInitialForm = (studyGoal) => {
  if (!studyGoal) {
    return {
      title: '',
      subject: '',
      studyDate: '',
      targetDuration: '',
      status: 'Pending',
      description: '',
    };
  }

  return {
    title: studyGoal.title || '',
    subject: studyGoal.subject || '',
    studyDate: studyGoal.studyDate ? String(studyGoal.studyDate).slice(0, 10) : '',
    targetDuration:
      studyGoal.targetDuration !== undefined && studyGoal.targetDuration !== null
        ? String(studyGoal.targetDuration)
        : '',
    status: studyGoal.status || 'Pending',
    description: studyGoal.description || '',
  };
};

/**
 * Reusable modal dialog for creating and editing study goals.
 * Mount conditionally with a key so form state initializes cleanly each time it opens.
 */
function StudyGoalModal({ initialGoal, onClose, onSubmit, isSubmitting }) {
  const [formData, setFormData] = useState(() => buildInitialForm(initialGoal));
  const [error, setError] = useState('');

  const isEditMode = Boolean(initialGoal);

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
    if (!formData.studyDate || Number.isNaN(new Date(formData.studyDate).getTime())) {
      return 'Please select a valid study date.';
    }

    const duration = Number(formData.targetDuration);
    if (formData.targetDuration === '' || !Number.isFinite(duration) || duration <= 0) {
      return 'Target duration must be greater than 0 minutes.';
    }
    if (duration > 1440) {
      return 'Target duration cannot exceed 1440 minutes.';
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
        studyDate: formData.studyDate,
        targetDuration: Number(formData.targetDuration),
        status: formData.status,
        description: formData.description.trim(),
      });
    } catch (err) {
      setError(err.message || 'Unable to save study goal.');
    }
  };

  return (
    <div
      className="study-modal-backdrop"
      onClick={() => !isSubmitting && onClose()}
      role="presentation"
    >
      <div
        className="study-modal-card surface-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-goal-modal-title"
      >
        <div className="study-modal-header">
          <div>
            <h2 id="study-goal-modal-title">
              {isEditMode ? 'Edit Study Goal' : 'New Study Goal'}
            </h2>
            <p>
              {isEditMode
                ? 'Update your planned session details and save changes.'
                : 'Schedule a focused study goal with target minutes and date.'}
            </p>
          </div>
          <button
            type="button"
            className="study-modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="study-modal-form" onSubmit={handleFormSubmit} noValidate>
          <ErrorMessage message={error} />

          <div className="study-modal-field">
            <label htmlFor="study-goal-title">Title *</label>
            <input
              id="study-goal-title"
              name="title"
              type="text"
              maxLength={120}
              placeholder="e.g., Dynamic Programming Practice"
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          <div className="study-modal-row">
            <div className="study-modal-field">
              <label htmlFor="study-goal-subject">Subject *</label>
              <input
                id="study-goal-subject"
                name="subject"
                type="text"
                maxLength={80}
                placeholder="e.g., Algorithms"
                value={formData.subject}
                onChange={handleChange}
              />
            </div>

            <div className="study-modal-field">
              <label htmlFor="study-goal-date">Study Date *</label>
              <input
                id="study-goal-date"
                name="studyDate"
                type="date"
                value={formData.studyDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="study-modal-row">
            <div className="study-modal-field">
              <label htmlFor="study-goal-duration">Target Duration (minutes) *</label>
              <input
                id="study-goal-duration"
                name="targetDuration"
                type="number"
                min={1}
                max={1440}
                step={1}
                placeholder="e.g., 60"
                value={formData.targetDuration}
                onChange={handleChange}
              />
            </div>

            <div className="study-modal-field">
              <label htmlFor="study-goal-status">Status</label>
              <select
                id="study-goal-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="study-modal-field">
            <label htmlFor="study-goal-description">Description</label>
            <textarea
              id="study-goal-description"
              name="description"
              rows={3}
              maxLength={1000}
              placeholder="Optional study topics, chapters, or session notes..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="study-modal-footer">
            <button
              type="button"
              className="study-btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="study-btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Creating...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Create Study Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudyGoalModal;
