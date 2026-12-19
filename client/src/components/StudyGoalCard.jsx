import { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react';
import './StudyGoalCard.css';

const formatStudyDate = (dateValue) => {
  if (!dateValue) return 'No study date';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const formatDuration = (minutes) => {
  const total = Number(minutes) || 0;
  if (total < 60) {
    return `${total} ${total === 1 ? 'min' : 'mins'}`;
  }
  const hours = Math.floor(total / 60);
  const rem = total % 60;
  return rem > 0 ? `${total} mins (${hours}h ${rem}m)` : `${total} mins (${hours}h)`;
};

/**
 * Reusable card displaying a study goal's details, duration and status badges,
 * completion toggle, edit button, and inline delete confirmation.
 */
function StudyGoalCard({
  studyGoal,
  onToggle,
  onEdit,
  onDelete,
  isToggling,
  isDeleting,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isCompleted = studyGoal.status === 'Completed';

  return (
    <article className={`study-goal-card surface-card ${isCompleted ? 'is-completed' : ''}`}>
      <div className="study-goal-card-main">
        <button
          type="button"
          className={`study-goal-toggle-btn ${isCompleted ? 'is-checked' : ''}`}
          onClick={() => onToggle(studyGoal._id)}
          disabled={isToggling || isDeleting}
          aria-label={isCompleted ? 'Mark study goal as pending' : 'Mark study goal as completed'}
          title={isCompleted ? 'Mark as Pending' : 'Mark as Completed'}
        >
          {isCompleted ? <CheckCircle2 size={21} /> : <Circle size={21} />}
        </button>

        <div className="study-goal-body">
          <div className="study-goal-top-row">
            <h3 className="study-goal-title">{studyGoal.title}</h3>

            <div className="study-goal-badges">
              <span className="study-goal-badge duration-badge">
                <Clock size={12} aria-hidden="true" />
                {formatDuration(studyGoal.targetDuration)}
              </span>
              <span
                className={`study-goal-badge ${
                  isCompleted ? 'status-completed' : 'status-pending'
                }`}
              >
                {isCompleted ? 'Completed' : 'Pending'}
              </span>
            </div>
          </div>

          {studyGoal.description && (
            <p className="study-goal-description">{studyGoal.description}</p>
          )}

          <div className="study-goal-meta-row">
            <span className="study-goal-meta-chip">
              <BookOpen size={14} aria-hidden="true" />
              {studyGoal.subject}
            </span>

            <span className="study-goal-meta-chip">
              <Calendar size={14} aria-hidden="true" />
              Planned {formatStudyDate(studyGoal.studyDate)}
            </span>
          </div>
        </div>
      </div>

      <div className="study-goal-actions">
        {confirmDelete ? (
          <div className="study-delete-confirm-group">
            <span className="study-delete-confirm-label">Delete?</span>
            <button
              type="button"
              className="study-action-btn study-action-btn-danger"
              onClick={() => onDelete(studyGoal._id)}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="study-action-btn study-action-btn-ghost"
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
              className="study-icon-action-btn"
              onClick={() => onEdit(studyGoal)}
              disabled={isToggling || isDeleting}
              aria-label={`Edit ${studyGoal.title}`}
              title="Edit study goal"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              className="study-icon-action-btn is-delete"
              onClick={() => setConfirmDelete(true)}
              disabled={isToggling || isDeleting}
              aria-label={`Delete ${studyGoal.title}`}
              title="Delete study goal"
            >
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default StudyGoalCard;
