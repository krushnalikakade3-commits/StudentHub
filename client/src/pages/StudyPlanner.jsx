import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Plus,
  RotateCcw,
  Search,
  Target,
  Timer,
} from 'lucide-react';
import DashboardCard from '../components/DashboardCard';
import ErrorMessage from '../components/ErrorMessage';
import StudyGoalCard from '../components/StudyGoalCard';
import StudyGoalModal from '../components/StudyGoalModal';
import { getApiErrorMessage } from '../services/api';
import {
  createStudyGoal,
  deleteStudyGoal,
  getStudyGoals,
  toggleStudyGoalStatus,
  updateStudyGoal,
} from '../services/studyGoalService';
import './StudyPlanner.css';

const formatPlannedMinutesSubtitle = (totalMinutes) => {
  if (totalMinutes <= 0) {
    return 'No study minutes scheduled yet';
  }
  if (totalMinutes < 60) {
    return `${totalMinutes} ${totalMinutes === 1 ? 'minute' : 'minutes'} of planned focus`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0
    ? `${hours}h ${mins}m of planned focus time`
    : `${hours}h of planned focus time`;
};

/**
 * Complete Study Planner page connected to /api/study-goals CRUD endpoints.
 */
function StudyPlanner() {
  const [studyGoals, setStudyGoals] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState('');

  // Search, filter, and sort state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('asc');

  // Modal & per-item action states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Debounce search input so API requests wait briefly while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const applyFetchedGoals = useCallback(
    (list) => {
      setStudyGoals(list);
      setHasLoadedOnce(true);

      const isUnfiltered =
        !debouncedSearch.trim() && subjectFilter === 'All' && statusFilter === 'All';

      const extracted = list.map((item) => item.subject).filter(Boolean);
      setSubjects((prev) => {
        const source = isUnfiltered ? extracted : [...prev, ...extracted];
        return Array.from(new Set(source)).sort((a, b) => a.localeCompare(b));
      });
    },
    [debouncedSearch, subjectFilter, statusFilter]
  );

  const refreshStudyGoals = useCallback(
    async ({ showSpinner = true } = {}) => {
      if (showSpinner) {
        setIsLoading(true);
      }
      setError('');

      try {
        const data = await getStudyGoals({
          search: debouncedSearch,
          subject: subjectFilter,
          status: statusFilter,
          sort: sortOrder,
        });
        applyFetchedGoals(data.studyGoals || []);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load study goals.'));
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, subjectFilter, statusFilter, sortOrder, applyFetchedGoals]
  );

  useEffect(() => {
    let isCancelled = false;

    const loadStudyGoals = async () => {
      try {
        const data = await getStudyGoals({
          search: debouncedSearch,
          subject: subjectFilter,
          status: statusFilter,
          sort: sortOrder,
        });
        if (!isCancelled) {
          applyFetchedGoals(data.studyGoals || []);
          setError('');
        }
      } catch (err) {
        if (!isCancelled) {
          setError(getApiErrorMessage(err, 'Failed to load study goals.'));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadStudyGoals();

    return () => {
      isCancelled = true;
    };
  }, [debouncedSearch, subjectFilter, statusFilter, sortOrder, applyFetchedGoals]);

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    subjectFilter !== 'All' ||
    statusFilter !== 'All' ||
    sortOrder !== 'asc';

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSubjectFilter('All');
    setStatusFilter('All');
    setSortOrder('asc');
  };

  const handleOpenCreateModal = () => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (goal) => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditingGoal(null);
  };

  const handleSaveGoal = async (payload) => {
    setIsSubmitting(true);
    try {
      if (editingGoal) {
        await updateStudyGoal(editingGoal._id, payload);
      } else {
        await createStudyGoal(payload);
      }
      if (payload.subject) {
        setSubjects((prev) =>
          Array.from(new Set([...prev, payload.subject])).sort((a, b) => a.localeCompare(b))
        );
      }
      setIsModalOpen(false);
      setEditingGoal(null);
      await refreshStudyGoals({ showSpinner: false });
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to save study goal.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleGoal = async (id) => {
    setTogglingId(id);
    setError('');
    try {
      await toggleStudyGoalStatus(id);
      await refreshStudyGoals({ showSpinner: false });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update study goal status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteGoal = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      await deleteStudyGoal(id);
      await refreshStudyGoals({ showSpinner: false });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete study goal.'));
    } finally {
      setDeletingId(null);
    }
  };

  const totalGoals = studyGoals.length;
  const pendingGoals = studyGoals.filter((goal) => goal.status === 'Pending').length;
  const completedGoals = studyGoals.filter((goal) => goal.status === 'Completed').length;
  const totalPlannedMinutes = studyGoals.reduce(
    (sum, goal) => sum + (Number(goal.targetDuration) || 0),
    0
  );

  const showInitialPlaceholder = isLoading && !hasLoadedOnce;

  return (
    <div className="study-planner-page">
      <section className="study-header surface-card">
        <div className="study-header-text">
          <h2>Plan Your Study Goals</h2>
          <p>
            Schedule focused sessions by subject, set target durations, and track your study
            progress.
          </p>
        </div>

        <button type="button" className="study-btn-primary" onClick={handleOpenCreateModal}>
          <Plus size={18} />
          <span>New Study Goal</span>
        </button>
      </section>

      <section className="study-summary-grid" aria-label="Study Goals Summary">
        <DashboardCard
          title="Total Goals"
          value={showInitialPlaceholder ? '—' : totalGoals}
          subtitle={hasActiveFilters ? 'Goals matching active filters' : 'All scheduled study goals'}
          icon={Target}
          tone="lavender"
        />
        <DashboardCard
          title="Pending Goals"
          value={showInitialPlaceholder ? '—' : pendingGoals}
          subtitle="Sessions remaining to complete"
          icon={Clock3}
          tone="amber"
        />
        <DashboardCard
          title="Completed Goals"
          value={showInitialPlaceholder ? '—' : completedGoals}
          subtitle="Sessions marked complete"
          icon={CheckCircle2}
          tone="mint"
        />
        <DashboardCard
          title="Total Planned Minutes"
          value={showInitialPlaceholder ? '—' : totalPlannedMinutes}
          subtitle={
            showInitialPlaceholder
              ? 'Calculating planned study time'
              : formatPlannedMinutesSubtitle(totalPlannedMinutes)
          }
          icon={Timer}
          tone="blue"
        />
      </section>

      <section className="study-toolbar surface-card" aria-label="Search and filter study goals">
        <label className="study-toolbar-search">
          <Search size={16} className="study-toolbar-search-icon" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title or subject..."
          />
        </label>

        <div className="study-toolbar-filters">
          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="All">All Subjects</option>
            {subjects.map((subjectName) => (
              <option key={subjectName} value={subjectName}>
                {subjectName}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>

          <div className="study-toolbar-sort">
            <ArrowUpDown size={15} className="study-toolbar-sort-icon" />
            <select
              aria-label="Sort by study date"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="asc">Study Date: Earliest First</option>
              <option value="desc">Study Date: Latest First</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="study-btn-reset"
              onClick={handleResetFilters}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="study-error-row">
          <ErrorMessage message={error} />
          <button
            type="button"
            className="study-btn-secondary"
            onClick={() => refreshStudyGoals({ showSpinner: true })}
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="study-loading surface-card" role="status" aria-live="polite">
          <div className="loader-spinner" aria-hidden="true" />
          <p className="loader-text">Loading your study goals...</p>
        </div>
      ) : error && studyGoals.length === 0 ? null : studyGoals.length === 0 ? (
        <div className="study-empty surface-card">
          <div className="study-empty-icon">
            <CalendarClock size={26} />
          </div>
          <h3>
            {hasActiveFilters ? 'No study goals match your filters' : 'No study goals planned yet'}
          </h3>
          <p>
            {hasActiveFilters
              ? 'Try clearing your search or adjusting your subject or status filters.'
              : 'Create your first study goal to plan focus sessions and track target minutes.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="study-btn-secondary" onClick={handleResetFilters}>
              Clear Filters
            </button>
          ) : (
            <button type="button" className="study-btn-primary" onClick={handleOpenCreateModal}>
              <Plus size={18} />
              <span>Add First Study Goal</span>
            </button>
          )}
        </div>
      ) : (
        <section className="study-goals-list" aria-label="Study Goal List">
          {studyGoals.map((goal) => (
            <StudyGoalCard
              key={goal._id}
              studyGoal={goal}
              onToggle={handleToggleGoal}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteGoal}
              isToggling={togglingId === goal._id}
              isDeleting={deletingId === goal._id}
            />
          ))}
        </section>
      )}

      {isModalOpen && (
        <StudyGoalModal
          key={editingGoal?._id || 'new'}
          initialGoal={editingGoal}
          onClose={handleCloseModal}
          onSubmit={handleSaveGoal}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}

export default StudyPlanner;
