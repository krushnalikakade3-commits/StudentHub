import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Briefcase,
  CheckCircle2,
  Clock3,
  Plus,
  RotateCcw,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import DashboardCard from '../components/DashboardCard';
import ErrorMessage from '../components/ErrorMessage';
import InternshipCard from '../components/InternshipCard';
import InternshipModal from '../components/InternshipModal';
import { getApiErrorMessage } from '../services/api';
import {
  createInternship,
  deleteInternship,
  getInternships,
  updateInternship,
} from '../services/internshipService';
import './InternshipTracker.css';

const EMPTY_STATS = {
  total: 0,
  applied: 0,
  interview: 0,
  selected: 0,
  rejected: 0,
};

const computeSummaryStats = (list = []) => ({
  total: list.length,
  applied: list.filter((item) => item.status === 'Applied').length,
  interview: list.filter((item) => item.status === 'Interview').length,
  selected: list.filter((item) => item.status === 'Selected').length,
  rejected: list.filter((item) => item.status === 'Rejected').length,
});

/**
 * Complete Internship Tracker page connected to /api/internships CRUD endpoints.
 */
function InternshipTracker() {
  const [internships, setInternships] = useState([]);
  const [summaryStats, setSummaryStats] = useState(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState('');

  // Search, filter, and sort state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modal & delete action state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInternship, setEditingInternship] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Debounce search input so API requests wait briefly while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const isUnfiltered = !debouncedSearch.trim() && statusFilter === 'All';

  const refreshInternships = useCallback(
    async ({ showSpinner = true } = {}) => {
      if (showSpinner) {
        setIsLoading(true);
      }
      setError('');

      try {
        if (isUnfiltered) {
          const data = await getInternships({ sort: sortOrder });
          const list = data.internships || [];
          setInternships(list);
          setSummaryStats(computeSummaryStats(list));
        } else {
          const [filteredData, allData] = await Promise.all([
            getInternships({
              search: debouncedSearch,
              status: statusFilter,
              sort: sortOrder,
            }),
            getInternships({ sort: sortOrder }),
          ]);
          setInternships(filteredData.internships || []);
          setSummaryStats(computeSummaryStats(allData.internships || []));
        }
        setHasLoadedOnce(true);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load internship applications.'));
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, statusFilter, sortOrder, isUnfiltered]
  );

  useEffect(() => {
    let isCancelled = false;

    const loadInternships = async () => {
      try {
        const data = await getInternships({
          search: debouncedSearch,
          status: statusFilter,
          sort: sortOrder,
        });
        if (!isCancelled) {
          const list = data.internships || [];
          setInternships(list);
          if (isUnfiltered) {
            setSummaryStats(computeSummaryStats(list));
          }
          setHasLoadedOnce(true);
          setError('');
        }
      } catch (err) {
        if (!isCancelled) {
          setError(getApiErrorMessage(err, 'Failed to load internship applications.'));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadInternships();

    return () => {
      isCancelled = true;
    };
  }, [debouncedSearch, statusFilter, sortOrder, isUnfiltered]);

  const hasActiveFilters =
    Boolean(searchInput.trim()) || statusFilter !== 'All' || sortOrder !== 'desc';

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('All');
    setSortOrder('desc');
  };

  const handleOpenCreateModal = () => {
    setEditingInternship(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (internship) => {
    setEditingInternship(internship);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditingInternship(null);
  };

  const handleSaveInternship = async (payload) => {
    setIsSubmitting(true);
    try {
      if (editingInternship) {
        await updateInternship(editingInternship._id, payload);
      } else {
        await createInternship(payload);
      }
      setIsModalOpen(false);
      setEditingInternship(null);
      await refreshInternships({ showSpinner: false });
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to save internship application.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteInternship = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      await deleteInternship(id);
      await refreshInternships({ showSpinner: false });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete internship application.'));
    } finally {
      setDeletingId(null);
    }
  };

  const showInitialPlaceholder = isLoading && !hasLoadedOnce;

  return (
    <div className="internship-tracker-page">
      <section className="internship-header surface-card">
        <div className="internship-header-text">
          <h2>Track Your Internships</h2>
          <p>
            Manage internship applications, interview progress, posting links, and notes in one
            place.
          </p>
        </div>

        <button type="button" className="internship-btn-primary" onClick={handleOpenCreateModal}>
          <Plus size={18} />
          <span>New Application</span>
        </button>
      </section>

      <section className="internship-summary-grid" aria-label="Internship Summary Statistics">
        <DashboardCard
          title="Total Applications"
          value={showInitialPlaceholder ? '—' : summaryStats.total}
          subtitle="All tracked opportunities"
          icon={Briefcase}
          tone="lavender"
        />
        <DashboardCard
          title="Applied"
          value={showInitialPlaceholder ? '—' : summaryStats.applied}
          subtitle="Awaiting response"
          icon={Send}
          tone="blue"
        />
        <DashboardCard
          title="Interview"
          value={showInitialPlaceholder ? '—' : summaryStats.interview}
          subtitle="Active interview rounds"
          icon={Clock3}
          tone="amber"
        />
        <DashboardCard
          title="Selected"
          value={showInitialPlaceholder ? '—' : summaryStats.selected}
          subtitle="Offers received"
          icon={CheckCircle2}
          tone="mint"
        />
        <DashboardCard
          title="Rejected"
          value={showInitialPlaceholder ? '—' : summaryStats.rejected}
          subtitle="Closed applications"
          icon={XCircle}
          tone="rose"
        />
      </section>

      <section
        className="internship-toolbar surface-card"
        aria-label="Search and filter internship applications"
      >
        <label className="internship-toolbar-search">
          <Search size={16} className="internship-toolbar-search-icon" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by company or role..."
          />
        </label>

        <div className="internship-toolbar-filters">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="Interview">Interview</option>
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>

          <div className="internship-toolbar-sort">
            <ArrowUpDown size={15} className="internship-toolbar-sort-icon" />
            <select
              aria-label="Sort by application date"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="desc">Applied Date: Newest First</option>
              <option value="asc">Applied Date: Oldest First</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="internship-btn-reset"
              onClick={handleResetFilters}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="internship-error-row">
          <ErrorMessage message={error} />
          <button
            type="button"
            className="internship-btn-secondary"
            onClick={() => refreshInternships({ showSpinner: true })}
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="internship-loading surface-card" role="status" aria-live="polite">
          <div className="loader-spinner" aria-hidden="true" />
          <p className="loader-text">Loading your internship applications...</p>
        </div>
      ) : error && internships.length === 0 ? null : internships.length === 0 ? (
        <div className="internship-empty surface-card">
          <div className="internship-empty-icon">
            <Briefcase size={26} />
          </div>
          <h3>
            {hasActiveFilters
              ? 'No internships match your filters'
              : 'No internship applications added yet'}
          </h3>
          <p>
            {hasActiveFilters
              ? 'Try clearing your search or selecting a different application status.'
              : 'Add your first internship application to track stages, links, and interview notes.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="internship-btn-secondary" onClick={handleResetFilters}>
              Clear Filters
            </button>
          ) : (
            <button type="button" className="internship-btn-primary" onClick={handleOpenCreateModal}>
              <Plus size={18} />
              <span>Add First Application</span>
            </button>
          )}
        </div>
      ) : (
        <section className="internship-list" aria-label="Internship Applications List">
          {internships.map((internship) => (
            <InternshipCard
              key={internship._id}
              internship={internship}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteInternship}
              isDeleting={deletingId === internship._id}
            />
          ))}
        </section>
      )}

      {isModalOpen && (
        <InternshipModal
          key={editingInternship?._id || 'new'}
          initialInternship={editingInternship}
          onClose={handleCloseModal}
          onSubmit={handleSaveInternship}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}

export default InternshipTracker;
