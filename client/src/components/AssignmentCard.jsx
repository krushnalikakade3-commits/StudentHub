import { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
} from 'lucide-react';
import './AssignmentCard.css';

const formatDueDate = (dateValue) => {
  if (!dateValue) return 'No due date';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const isAssignmentOverdue = (dueDateValue, status) => {
  if (status === 'Completed' || !dueDateValue) return false;
  const dueKey = String(dueDateValue).slice(0, 10);
  const todayKey = new Date().toISOString().slice(0, 10);
  return dueKey < todayKey;
};

/**
 * Reusable card displaying an assignment's details, priority/status badges,
 * completion toggle, edit button, and inline delete confirmation.
 */
function AssignmentCard({
  assignment,
  onToggle,
  onEdit,
  onDelete,
  isToggling,
  isDeleting,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isCompleted = assignment.status === 'Completed';
  const overdue = isAssignmentOverdue(assignment.dueDate, assignment.status);
  const priorityClass = `priority-${(assignment.priority || 'Medium').toLowerCase()}`;

  return (
    <article className={`assignment-card surface-card ${isCompleted ? 'is-completed' : ''}`}>
      <div className="assignment-card-main">
        <button
          type="button"
          className={`assignment-toggle-btn ${isCompleted ? 'is-checked' : ''}`}
          onClick={() => onToggle(assignment._id)}
          disabled={isToggling || isDeleting}
          aria-label={isCompleted ? 'Mark assignment as pending' : 'Mark assignment as completed'}
          title={isCompleted ? 'Mark as Pending' : 'Mark as Completed'}
        >
          {isCompleted ? <CheckCircle2 size={21} /> : <Circle size={21} />}
        </button>

        <div className="assignment-body">
          <div className="assignment-top-row">
            <h3 className="assignment-title">{assignment.title}</h3>

            <div className="assignment-badges">
              <span className={`assignment-badge ${priorityClass}`}>
                {assignment.priority} Priority
              </span>
              <span
                className={`assignment-badge ${
                  isCompleted ? 'status-completed' : overdue ? 'status-overdue' : 'status-pending'
                }`}
              >
                {isCompleted ? 'Completed' : overdue ? 'Overdue' : 'Pending'}
              </span>
            </div>
          </div>

          {assignment.description && (
            <p className="assignment-description">{assignment.description}</p>
          )}

          <div className="assignment-meta-row">
            <span className="assignment-meta-chip">
              <BookOpen size={14} />
              {assignment.subject}
            </span>

            <span className={`assignment-meta-chip ${overdue ? 'is-overdue-text' : ''}`}>
              <Calendar size={14} />
              Due {formatDueDate(assignment.dueDate)}
            </span>
          </div>
        </div>
      </div>

      <div className="assignment-actions">
        {confirmDelete ? (
          <div className="delete-confirm-group">
            <span className="delete-confirm-label">Delete?</span>
            <button
              type="button"
              className="action-btn action-btn-danger"
              onClick={() => onDelete(assignment._id)}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="action-btn action-btn-ghost"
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
              className="icon-action-btn"
              onClick={() => onEdit(assignment)}
              disabled={isToggling || isDeleting}
              aria-label={`Edit ${assignment.title}`}
              title="Edit assignment"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              className="icon-action-btn is-delete"
              onClick={() => setConfirmDelete(true)}
              disabled={isToggling || isDeleting}
              aria-label={`Delete ${assignment.title}`}
              title="Delete assignment"
            >
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default AssignmentCard;
