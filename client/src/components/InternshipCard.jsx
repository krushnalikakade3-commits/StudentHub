import { useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Pencil,
  Trash2,
} from 'lucide-react';
import './InternshipCard.css';

const formatApplicationDate = (dateValue) => {
  if (!dateValue) return 'No application date';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const getSafeExternalUrl = (rawLink) => {
  if (!rawLink) return null;
  try {
    const parsed = new URL(rawLink);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return {
        href: parsed.toString(),
        label: parsed.hostname.replace(/^www\./, '') || 'Application Link',
      };
    }
    return null;
  } catch {
    return null;
  }
};

/**
 * Reusable card displaying an internship application's company, role, status badge,
 * application date, link, notes, edit action, and inline delete confirmation.
 */
function InternshipCard({ internship, onEdit, onDelete, isDeleting }) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const statusValue = internship.status || 'Applied';
  const statusClass = `status-${statusValue.toLowerCase()}`;
  const safeLink = getSafeExternalUrl(internship.link);

  return (
    <article className="internship-card surface-card">
      <div className="internship-card-main">
        <div className="internship-emblem" aria-hidden="true">
          <Briefcase size={19} />
        </div>

        <div className="internship-body">
          <div className="internship-top-row">
            <div className="internship-heading">
              <h3 className="internship-role">{internship.role}</h3>
              <p className="internship-company">
                <Building2 size={14} aria-hidden="true" />
                <span>{internship.company}</span>
              </p>
            </div>

            <span className={`internship-status-badge ${statusClass}`}>
              {statusValue}
            </span>
          </div>

          {internship.notes && (
            <p className="internship-notes">{internship.notes}</p>
          )}

          <div className="internship-meta-row">
            <span className="internship-meta-chip">
              <Calendar size={14} aria-hidden="true" />
              Applied {formatApplicationDate(internship.applicationDate)}
            </span>

            {safeLink && (
              <a
                href={safeLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="internship-link-chip"
                title={safeLink.href}
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>{safeLink.label}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="internship-actions">
        {confirmDelete ? (
          <div className="internship-delete-confirm-group">
            <span className="internship-delete-confirm-label">Delete?</span>
            <button
              type="button"
              className="internship-action-btn internship-action-btn-danger"
              onClick={() => onDelete(internship._id)}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="internship-action-btn internship-action-btn-ghost"
              onClick={() => setConfirmDelete(false)}
              disabled={isDeleting}
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="internship-icon-action-btn"
              onClick={() => onEdit(internship)}
              disabled={isDeleting}
              aria-label={`Edit ${internship.role} at ${internship.company}`}
              title="Edit internship"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              className="internship-icon-action-btn is-delete"
              onClick={() => setConfirmDelete(true)}
              disabled={isDeleting}
              aria-label={`Delete ${internship.role} at ${internship.company}`}
              title="Delete internship"
            >
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default InternshipCard;
