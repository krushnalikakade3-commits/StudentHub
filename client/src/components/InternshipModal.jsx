import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import './InternshipModal.css';

const STATUS_OPTIONS = ['Applied', 'Interview', 'Selected', 'Rejected'];

const buildInitialForm = (internship) => {
  if (!internship) {
    return {
      company: '',
      role: '',
      applicationDate: '',
      status: 'Applied',
      link: '',
      notes: '',
    };
  }

  return {
    company: internship.company || '',
    role: internship.role || '',
    applicationDate: internship.applicationDate
      ? String(internship.applicationDate).slice(0, 10)
      : '',
    status: internship.status || 'Applied',
    link: internship.link || '',
    notes: internship.notes || '',
  };
};

/**
 * Reusable modal dialog for creating and editing internship applications.
 * Mount conditionally with a key so form state initializes cleanly each time it opens.
 */
function InternshipModal({ initialInternship, onClose, onSubmit, isSubmitting }) {
  const [formData, setFormData] = useState(() => buildInitialForm(initialInternship));
  const [error, setError] = useState('');

  const isEditMode = Boolean(initialInternship);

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
    if (formData.company.trim().length < 2) {
      return 'Company name is required and must be at least 2 characters.';
    }
    if (formData.company.trim().length > 100) {
      return 'Company name cannot exceed 100 characters.';
    }
    if (formData.role.trim().length < 2) {
      return 'Role is required and must be at least 2 characters.';
    }
    if (formData.role.trim().length > 100) {
      return 'Role cannot exceed 100 characters.';
    }
    if (
      !formData.applicationDate ||
      Number.isNaN(new Date(formData.applicationDate).getTime())
    ) {
      return 'Please select a valid application date.';
    }

    const trimmedLink = formData.link.trim();
    if (trimmedLink) {
      if (trimmedLink.length > 500) {
        return 'Application link cannot exceed 500 characters.';
      }
      try {
        const parsed = new URL(trimmedLink);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return 'Please provide a valid URL starting with http:// or https://.';
        }
      } catch {
        return 'Please provide a valid URL starting with http:// or https://.';
      }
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
        company: formData.company.trim(),
        role: formData.role.trim(),
        applicationDate: formData.applicationDate,
        status: formData.status,
        link: formData.link.trim(),
        notes: formData.notes.trim(),
      });
    } catch (err) {
      setError(err.message || 'Unable to save internship application.');
    }
  };

  return (
    <div
      className="internship-modal-backdrop"
      onClick={() => !isSubmitting && onClose()}
      role="presentation"
    >
      <div
        className="internship-modal-card surface-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="internship-modal-title"
      >
        <div className="internship-modal-header">
          <div>
            <h2 id="internship-modal-title">
              {isEditMode ? 'Edit Internship Application' : 'New Internship Application'}
            </h2>
            <p>
              {isEditMode
                ? 'Update application details, interview stage, or notes.'
                : 'Log an internship opportunity to track your application progress.'}
            </p>
          </div>
          <button
            type="button"
            className="internship-modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="internship-modal-form" onSubmit={handleFormSubmit} noValidate>
          <ErrorMessage message={error} />

          <div className="internship-modal-row">
            <div className="internship-modal-field">
              <label htmlFor="internship-company">Company *</label>
              <input
                id="internship-company"
                name="company"
                type="text"
                maxLength={100}
                placeholder="e.g., Google"
                value={formData.company}
                onChange={handleChange}
              />
            </div>

            <div className="internship-modal-field">
              <label htmlFor="internship-role">Role *</label>
              <input
                id="internship-role"
                name="role"
                type="text"
                maxLength={100}
                placeholder="e.g., Software Engineer Intern"
                value={formData.role}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="internship-modal-row">
            <div className="internship-modal-field">
              <label htmlFor="internship-application-date">Application Date *</label>
              <input
                id="internship-application-date"
                name="applicationDate"
                type="date"
                value={formData.applicationDate}
                onChange={handleChange}
              />
            </div>

            <div className="internship-modal-field">
              <label htmlFor="internship-status">Status</label>
              <select
                id="internship-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {STATUS_OPTIONS.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="internship-modal-field">
            <label htmlFor="internship-link">Application Link</label>
            <input
              id="internship-link"
              name="link"
              type="url"
              maxLength={500}
              placeholder="https://careers.company.com/jobs/..."
              value={formData.link}
              onChange={handleChange}
            />
          </div>

          <div className="internship-modal-field">
            <label htmlFor="internship-notes">Notes</label>
            <textarea
              id="internship-notes"
              name="notes"
              rows={3}
              maxLength={1000}
              placeholder="Optional interview dates, referral contacts, or follow-up notes..."
              value={formData.notes}
              onChange={handleChange}
            />
          </div>

          <div className="internship-modal-footer">
            <button
              type="button"
              className="internship-btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="internship-btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Creating...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default InternshipModal;
