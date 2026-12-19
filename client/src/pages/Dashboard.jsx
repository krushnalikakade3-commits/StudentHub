import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Pencil,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import AnimatedNumber from '../components/AnimatedNumber';
import DashboardCard from '../components/DashboardCard';
import DashboardSkeleton from '../components/DashboardSkeleton';
import ErrorMessage from '../components/ErrorMessage';
import WeeklyProductivityChart from '../components/WeeklyProductivityChart';
import { useAuth } from '../context/authContext';
import { getRecentActivities } from '../services/activityService';
import { getDashboardAnalytics } from '../services/analyticsService';
import { getApiErrorMessage } from '../services/api';
import { getAssignments } from '../services/assignmentService';
import { getStudyGoals } from '../services/studyGoalService';
import './Dashboard.css';

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getLocalTodayKey = () => new Date().toLocaleDateString('en-CA');

const getDateKey = (value) => {
  if (!value) return '';
  return String(value).slice(0, 10);
};

const formatDateShort = (value) => {
  const key = getDateKey(value);
  if (!key) return '';
  const date = new Date(`${key}T00:00:00`);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const formatDuration = (minutes) => {
  const mins = Number(minutes) || 0;
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
};

const getDeadlineMeta = (dueDate, todayKey) => {
  const dueKey = getDateKey(dueDate);
  if (!dueKey) {
    return { label: 'Scheduled', tone: 'upcoming', isOverdue: false };
  }

  const todayMs = new Date(`${todayKey}T00:00:00`).getTime();
  const dueMs = new Date(`${dueKey}T00:00:00`).getTime();
  const diffDays = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      label: overdueDays === 1 ? '1 day overdue' : `${overdueDays} days overdue`,
      tone: 'overdue',
      isOverdue: true,
    };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'today', isOverdue: false };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', tone: 'soon', isOverdue: false };
  }
  return { label: `In ${diffDays} days`, tone: 'upcoming', isOverdue: false };
};

const formatRelativeTime = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const ACTIVITY_META = {
  assignment_created: {
    label: 'Assignment created',
    icon: PlusCircle,
    tone: 'periwinkle',
  },
  assignment_completed: {
    label: 'Assignment completed',
    icon: CheckCircle2,
    tone: 'mint',
  },
  assignment_updated: {
    label: 'Assignment updated',
    icon: Pencil,
    tone: 'buttercream',
  },
  assignment_reopened: {
    label: 'Assignment reopened',
    icon: RotateCcw,
    tone: 'buttercream',
  },
  assignment_deleted: {
    label: 'Assignment deleted',
    icon: Trash2,
    tone: 'rose',
  },
  study_goal_created: {
    label: 'Study goal created',
    icon: PlusCircle,
    tone: 'periwinkle',
  },
  study_goal_completed: {
    label: 'Study goal completed',
    icon: CheckCircle2,
    tone: 'mint',
  },
  study_goal_updated: {
    label: 'Study goal updated',
    icon: Pencil,
    tone: 'buttercream',
  },
  study_goal_reopened: {
    label: 'Study goal reopened',
    icon: RotateCcw,
    tone: 'buttercream',
  },
  study_goal_deleted: {
    label: 'Study goal deleted',
    icon: Trash2,
    tone: 'rose',
  },
};

/**
 * StudentHub Dashboard connected to real-time MongoDB records via authenticated APIs.
 */
function Dashboard() {
  const { user } = useAuth();
  const greeting = getTimeGreeting();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'Student';
  const todayKey = getLocalTodayKey();

  const [assignments, setAssignments] = useState([]);
  const [studyGoals, setStudyGoals] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchAllDashboardData = useCallback(async () => {
    const [assignmentRes, studyGoalRes, analyticsRes, activityRes] = await Promise.all([
      getAssignments({ sort: 'asc' }),
      getStudyGoals({ sort: 'asc' }),
      getDashboardAnalytics('7d'),
      getRecentActivities(8),
    ]);

    return {
      assignments: assignmentRes?.assignments || [],
      studyGoals: studyGoalRes?.studyGoals || [],
      analytics: analyticsRes || null,
      activities: activityRes?.activities || [],
    };
  }, []);

  const refreshDashboard = useCallback(async () => {
    setIsRefreshing(true);
    setError('');

    try {
      const data = await fetchAllDashboardData();
      setAssignments(data.assignments);
      setStudyGoals(data.studyGoals);
      setAnalytics(data.analytics);
      setActivities(data.activities);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard data.'));
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchAllDashboardData]);

  useEffect(() => {
    let isMounted = true;

    const initDashboard = async () => {
      try {
        const data = await fetchAllDashboardData();
        if (isMounted) {
          setAssignments(data.assignments);
          setStudyGoals(data.studyGoals);
          setAnalytics(data.analytics);
          setActivities(data.activities);
        }
      } catch (err) {
        if (isMounted) {
          setError(getApiErrorMessage(err, 'Unable to load dashboard data.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initDashboard();

    return () => {
      isMounted = false;
    };
  }, [fetchAllDashboardData]);

  // STEP 2: Assignment Statistics computed from user's real DB records
  const assignmentStats = useMemo(() => {
    const total = assignments.length;
    let completed = 0;
    let pending = 0;
    let overdue = 0;

    for (const item of assignments) {
      if (item.status === 'Completed') {
        completed += 1;
      } else if (getDateKey(item.dueDate) < todayKey) {
        overdue += 1;
      } else {
        pending += 1;
      }
    }

    return { total, completed, pending, overdue };
  }, [assignments, todayKey]);

  // STEP 3: Upcoming Deadlines (pending + overdue sorted by dueDate ascending)
  const upcomingDeadlines = useMemo(() => {
    return assignments
      .filter((item) => item.status !== 'Completed')
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);
  }, [assignments]);

  // STEP 4: Today's Study Goals
  const todaysGoalsData = useMemo(() => {
    const todaysGoals = studyGoals.filter((goal) => getDateKey(goal.studyDate) === todayKey);
    const completed = todaysGoals.filter((g) => g.status === 'Completed').length;
    const pending = todaysGoals.length - completed;
    const totalMinutes = todaysGoals.reduce((sum, g) => sum + (Number(g.targetDuration) || 0), 0);

    return {
      goals: todaysGoals,
      completed,
      pending,
      totalMinutes,
    };
  }, [studyGoals, todayKey]);

  // STEP 5: Weekly Productivity Analytics
  const weeklyAnalytics = useMemo(() => {
    const trends = analytics?.productivityTrends || [];
    const totalCompletedAssignments = trends.reduce(
      (sum, day) => sum + (day.completedAssignments || 0),
      0
    );
    const totalStudyMinutes = trends.reduce(
      (sum, day) => sum + (day.completedStudyMinutes || 0),
      0
    );
    const totalCompletedGoals = trends.reduce(
      (sum, day) => sum + (day.completedStudyGoals || 0),
      0
    );
    const hasData =
      totalCompletedAssignments > 0 || totalStudyMinutes > 0 || totalCompletedGoals > 0;

    return {
      trends,
      totalCompletedAssignments,
      totalStudyMinutes,
      totalCompletedGoals,
      hasData,
    };
  }, [analytics]);

  return (
    <div className="dashboard-page">
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-pill">StudentHub Workspace • Live Sync</span>
          <h2 className="welcome-title">
            {greeting}, {firstName}!
          </h2>
          <p className="welcome-subtitle">
            Track your assignments, daily study goals, and weekly productivity in real time.
          </p>
        </div>

        <button
          type="button"
          className="dash-refresh-btn"
          onClick={refreshDashboard}
          disabled={isLoading || isRefreshing}
        >
          <RefreshCw size={16} className={isRefreshing ? 'spin' : ''} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </section>

      <ErrorMessage message={error} />

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section className="stats-grid" aria-label="Academic Summary">
            <DashboardCard
              title="Total Assignments"
              value={<AnimatedNumber value={assignmentStats.total} />}
              subtitle={
                assignmentStats.total === 0
                  ? 'No assignments recorded yet'
                  : `${assignmentStats.completed} completed overall`
              }
              icon={ClipboardList}
              tone="lavender"
            />
            <DashboardCard
              title="Pending Assignments"
              value={<AnimatedNumber value={assignmentStats.pending} />}
              subtitle={
                assignmentStats.pending === 0
                  ? 'No upcoming tasks pending'
                  : 'Due today or upcoming'
              }
              icon={Clock3}
              tone="blue"
            />
            <DashboardCard
              title="Completed Assignments"
              value={<AnimatedNumber value={assignmentStats.completed} />}
              subtitle={
                assignmentStats.total > 0
                  ? `${Math.round((assignmentStats.completed / assignmentStats.total) * 100)}% completion rate`
                  : 'Complete tasks to build momentum'
              }
              icon={CheckCircle2}
              tone="mint"
            />
            <DashboardCard
              title="Overdue Assignments"
              value={<AnimatedNumber value={assignmentStats.overdue} />}
              subtitle={
                assignmentStats.overdue === 0
                  ? 'All deadlines on track'
                  : 'Past due date — needs attention'
              }
              icon={AlertTriangle}
              tone="amber"
            />
            <DashboardCard
              title="Today's Study Goals"
              value={<AnimatedNumber value={todaysGoalsData.goals.length} />}
              subtitle={
                todaysGoalsData.goals.length === 0
                  ? 'No sessions scheduled today'
                  : `${todaysGoalsData.completed} done • ${todaysGoalsData.pending} pending`
              }
              icon={Target}
              tone="buttercream"
            />
          </section>

          <section className="panels-grid" aria-label="Workspace Sections">
            {/* STEP 3: Upcoming Deadlines */}
            <article className="surface-card panel-card">
              <header className="panel-header">
                <div className="panel-title-group">
                  <span className="panel-icon" aria-hidden="true">
                    <CalendarClock size={18} />
                  </span>
                  <div>
                    <h3>Upcoming Deadlines</h3>
                    <p className="panel-subtitle">Sorted by earliest due date</p>
                  </div>
                </div>
                <Link to="/assignments" className="panel-link">
                  <span>View all</span>
                  <ArrowRight size={14} />
                </Link>
              </header>

              {upcomingDeadlines.length === 0 ? (
                <div className="panel-empty-state">
                  <p>You have no pending or overdue assignments right now.</p>
                  <Link to="/assignments" className="empty-action-link">
                    Add an assignment
                  </Link>
                </div>
              ) : (
                <ul className="deadline-list">
                  {upcomingDeadlines.map((item) => {
                    const meta = getDeadlineMeta(item.dueDate, todayKey);
                    return (
                      <li
                        key={item._id}
                        className={`deadline-item ${meta.isOverdue ? 'is-overdue' : ''}`}
                      >
                        <div className="deadline-main">
                          <div className="deadline-title-row">
                            <span className="deadline-title">{item.title}</span>
                            <span
                              className={`priority-badge priority-${(item.priority || 'Medium').toLowerCase()}`}
                            >
                              {item.priority || 'Medium'}
                            </span>
                          </div>
                          <div className="deadline-meta">
                            <span>{item.subject}</span>
                            <span className="meta-dot">•</span>
                            <span>Due {formatDateShort(item.dueDate)}</span>
                          </div>
                        </div>
                        <span className={`deadline-status status-${meta.tone}`}>{meta.label}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>

            {/* STEP 4: Today's Study Goals */}
            <article className="surface-card panel-card">
              <header className="panel-header">
                <div className="panel-title-group">
                  <span className="panel-icon" aria-hidden="true">
                    <BookOpenCheck size={18} />
                  </span>
                  <div>
                    <h3>Today&apos;s Study Goals</h3>
                    <p className="panel-subtitle">
                      {todaysGoalsData.goals.length > 0
                        ? `${todaysGoalsData.completed} completed • ${todaysGoalsData.pending} pending`
                        : 'Daily focus schedule'}
                    </p>
                  </div>
                </div>
                <Link to="/study-planner" className="panel-link">
                  <span>Study Planner</span>
                  <ArrowRight size={14} />
                </Link>
              </header>

              {todaysGoalsData.goals.length === 0 ? (
                <div className="panel-empty-state">
                  <p>No study goals are scheduled for today yet.</p>
                  <Link to="/study-planner" className="empty-action-link">
                    Plan a study session
                  </Link>
                </div>
              ) : (
                <ul className="goals-list">
                  {todaysGoalsData.goals.map((goal) => {
                    const isCompleted = goal.status === 'Completed';
                    return (
                      <li
                        key={goal._id}
                        className={`goal-item ${isCompleted ? 'is-completed' : ''}`}
                      >
                        <div className="goal-main">
                          <span className="goal-title">{goal.title}</span>
                          <div className="goal-meta">
                            <span>{goal.subject}</span>
                            <span className="meta-dot">•</span>
                            <span>{formatDuration(goal.targetDuration)}</span>
                          </div>
                        </div>
                        <span className={`goal-status ${isCompleted ? 'done' : 'pending'}`}>
                          {goal.status}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>

            {/* STEP 5: Weekly Productivity Analytics */}
            <article className="surface-card panel-card panel-chart">
              <header className="panel-header">
                <div className="panel-title-group">
                  <span className="panel-icon" aria-hidden="true">
                    <BarChart3 size={18} />
                  </span>
                  <div>
                    <h3>Weekly Productivity Analytics</h3>
                    <p className="panel-subtitle">
                      Last 7 days of completed assignments &amp; study duration
                    </p>
                  </div>
                </div>
                <Link to="/analytics" className="panel-link">
                  <span>Full Analytics</span>
                  <ArrowRight size={14} />
                </Link>
              </header>

              <div className="weekly-kpis">
                <div className="weekly-kpi-pill">
                  <span className="kpi-label">7d Assignments</span>
                  <strong>{weeklyAnalytics.totalCompletedAssignments}</strong>
                </div>
                <div className="weekly-kpi-pill">
                  <span className="kpi-label">7d Study Time</span>
                  <strong>{formatDuration(weeklyAnalytics.totalStudyMinutes)}</strong>
                </div>
                <div className="weekly-kpi-pill">
                  <span className="kpi-label">7d Goals Done</span>
                  <strong>{weeklyAnalytics.totalCompletedGoals}</strong>
                </div>
              </div>

              {!weeklyAnalytics.hasData ? (
                <div className="panel-empty-state">
                  <p>
                    No completed assignments or study sessions in the last 7 days yet. Complete a
                    task or study goal to start tracking weekly trends.
                  </p>
                </div>
              ) : (
                <WeeklyProductivityChart data={weeklyAnalytics.trends} />
              )}
            </article>

            {/* STEP 6: Recent Activities */}
            <article className="surface-card panel-card">
              <header className="panel-header">
                <div className="panel-title-group">
                  <span className="panel-icon" aria-hidden="true">
                    <Activity size={18} />
                  </span>
                  <div>
                    <h3>Recent Activities</h3>
                    <p className="panel-subtitle">Live audit trail from your workspace</p>
                  </div>
                </div>
              </header>

              {activities.length === 0 ? (
                <div className="panel-empty-state">
                  <p>
                    Recent activity will appear here as you create, update, or complete assignments
                    and study goals.
                  </p>
                </div>
              ) : (
                <ul className="activity-list">
                  {activities.map((act) => {
                    const meta = ACTIVITY_META[act.type] || {
                      label: 'Workspace activity',
                      icon: Activity,
                      tone: 'periwinkle',
                    };
                    const ActIcon = meta.icon;

                    return (
                      <li key={act._id} className="activity-item">
                        <span className={`activity-icon tone-${meta.tone}`} aria-hidden="true">
                          <ActIcon size={15} />
                        </span>
                        <div className="activity-body">
                          <div className="activity-title-line">
                            <span className="activity-action">{meta.label}:</span>{' '}
                            <span className="activity-entity">{act.title}</span>
                          </div>
                          <div className="activity-meta">
                            {act.subject && <span>{act.subject}</span>}
                            {act.subject && <span className="meta-dot">•</span>}
                            <span>{formatRelativeTime(act.createdAt)}</span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
