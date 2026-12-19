import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ClipboardList,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import AssignmentCard from '../components/AssignmentCard';
import AssignmentModal from '../components/AssignmentModal';
import ErrorMessage from '../components/ErrorMessage';
import { getApiErrorMessage } from '../services/api';
import {
  createAssignment,
  deleteAssignment,
  getAssignments,
  toggleAssignmentStatus,
  updateAssignment,
} from '../services/assignmentService';
import './Assignments.css';

/**
 * Complete Assignment Manager page connected to /api/assignments CRUD endpoints.
 */
function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Search, filter, and sort state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('asc');

  // Modal & per-item action states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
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

  const applyFetchedAssignments = useCallback(
    (list) => {
      setAssignments(list);
      const isUnfiltered =
        !debouncedSearch.trim() &&
        subjectFilter === 'All' &&
        statusFilter === 'All' &&
        priorityFilter === 'All';

      const extracted = list.map((item) => item.subject).filter(Boolean);
      setSubjects((prev) => {
        const source = isUnfiltered ? extracted : [...prev, ...extracted];
        return Array.from(new Set(source)).sort((a, b) => a.localeCompare(b));
      });
    },
    [debouncedSearch, subjectFilter, statusFilter, priorityFilter]
  );

  const refreshAssignments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getAssignments({
        search: debouncedSearch,
        subject: subjectFilter,
        status: statusFilter,
        priority: priorityFilter,
        sort: sortOrder,
      });
      applyFetchedAssignments(data.assignments || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load assignments.'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, subjectFilter, statusFilter, priorityFilter, sortOrder, applyFetchedAssignments]);

  useEffect(() => {
    let isMounted = true;

    const loadAssignments = async () => {
      try {
        const data = await getAssignments({
          search: debouncedSearch,
          subject: subjectFilter,
          status: statusFilter,
          priority: priorityFilter,
          sort: sortOrder,
        });
        if (isMounted) {
          applyFetchedAssignments(data.assignments || []);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiErrorMessage(err, 'Failed to load assignments.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAssignments();

    return () => {
      isMounted = false;
    };
  }, [debouncedSearch, subjectFilter, statusFilter, priorityFilter, sortOrder, applyFetchedAssignments]);

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    subjectFilter !== 'All' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    sortOrder !== 'asc';

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSubjectFilter('All');
    setStatusFilter('All');
    setPriorityFilter('All');
    setSortOrder('asc');
  };

  const handleOpenCreateModal = () => {
    setEditingAssignment(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (assignment) => {
    setEditingAssignment(assignment);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditingAssignment(null);
  };

  const handleSaveAssignment = async (payload) => {
    setIsSubmitting(true);
    try {
      if (editingAssignment) {
        await updateAssignment(editingAssignment._id, payload);
      } else {
        await createAssignment(payload);
      }
      setIsModalOpen(false);
      setEditingAssignment(null);
      await refreshAssignments();
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to save assignment.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAssignment = async (id) => {
    setTogglingId(id);
    setError('');
    try {
      await toggleAssignmentStatus(id);
      await refreshAssignments();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update assignment status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteAssignment = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      await deleteAssignment(id);
      await refreshAssignments();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete assignment.'));
    } finally {
      setDeletingId(null);
    }
  };

  const pendingCount = assignments.filter((item) => item.status === 'Pending').length;
  const completedCount = assignments.filter((item) => item.status === 'Completed').length;

  return (
    <div className="assignments-page">
      <section className="assignments-header surface-card">
        <div className="assignments-header-text">
          <h2>Manage Your Assignments</h2>
          <p>
            Track upcoming deadlines, prioritize coursework, and mark tasks complete in real time.
          </p>
        </div>

        <div className="assignments-header-actions">
          <div className="assignments-summary-pills">
            <span className="summary-pill">Total: {assignments.length}</span>
            <span className="summary-pill is-pending">Pending: {pendingCount}</span>
            <span className="summary-pill is-completed">Completed: {completedCount}</span>
          </div>

          <button type="button" className="btn-primary" onClick={handleOpenCreateModal}>
            <Plus size={18} />
            <span>New Assignment</span>
          </button>
        </div>
      </section>

      <section className="assignments-toolbar surface-card" aria-label="Search and filter assignments">
        <label className="toolbar-search">
          <Search size={16} className="toolbar-search-icon" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, subject, or description..."
          />
        </label>

        <div className="toolbar-filters">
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

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <div className="toolbar-sort">
            <ArrowUpDown size={15} className="toolbar-sort-icon" />
            <select
              aria-label="Sort by due date"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="asc">Due Date: Earliest First</option>
              <option value="desc">Due Date: Latest First</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn-reset-filters"
              onClick={handleResetFilters}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="assignments-error-row">
          <ErrorMessage message={error} />
          <button type="button" className="btn-secondary" onClick={refreshAssignments}>
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="assignments-loading surface-card" role="status" aria-live="polite">
          <div className="loader-spinner" aria-hidden="true" />
          <p className="loader-text">Loading your assignments...</p>
        </div>
      ) : assignments.length === 0 ? (
        <div className="assignments-empty surface-card">
          <div className="assignments-empty-icon">
            <ClipboardList size={26} />
          </div>
          <h3>
            {hasActiveFilters ? 'No assignments match your filters' : 'No assignments added yet'}
          </h3>
          <p>
            {hasActiveFilters
              ? 'Try clearing your search or adjusting your subject, status, or priority filters.'
              : 'Create your first assignment to start tracking deadlines and priorities.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn-secondary" onClick={handleResetFilters}>
              Clear Filters
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={handleOpenCreateModal}>
              <Plus size={18} />
              <span>Add First Assignment</span>
            </button>
          )}
        </div>
      ) : (
        <section className="assignments-list" aria-label="Assignment List">
          {assignments.map((assignment) => (
            <AssignmentCard
              key={assignment._id}
              assignment={assignment}
              onToggle={handleToggleAssignment}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteAssignment}
              isToggling={togglingId === assignment._id}
              isDeleting={deletingId === assignment._id}
            />
          ))}
        </section>
      )}

      {isModalOpen && (
        <AssignmentModal
          key={editingAssignment?._id || 'new'}
          initialAssignment={editingAssignment}
          onClose={handleCloseModal}
          onSubmit={handleSaveAssignment}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}

export default Assignments;
