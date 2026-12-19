import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Layers,
  PieChart as PieChartIcon,
  RefreshCw,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardCard from '../components/DashboardCard';
import ErrorMessage from '../components/ErrorMessage';
import { getDashboardAnalytics } from '../services/analyticsService';
import { getApiErrorMessage } from '../services/api';
import './Analytics.css';

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

const DONUT_COLORS = {
  completed: '#10b981',
  pending: '#6c63ff',
  overdue: '#f43f5e',
};

const formatDateWindowLabel = (dateWindow) => {
  if (!dateWindow?.startDate || !dateWindow?.endDate) return '';
  const fmt = (isoKey) =>
    new Date(`${isoKey}T00:00:00.000Z`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  return `${fmt(dateWindow.startDate)} – ${fmt(dateWindow.endDate)}`;
};

const getScoreRating = (score) => {
  if (score === null || score === undefined) return 'Awaiting Data';
  if (score >= 80) return 'Strong Momentum';
  if (score >= 55) return 'Steady Progress';
  return 'Room to Grow';
};

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="analytics-tooltip">
      <div className="analytics-tooltip-title">{item.name} Assignments</div>
      <div className="analytics-tooltip-row">
        <span>Count</span>
        <strong>{item.count}</strong>
      </div>
      <div className="analytics-tooltip-row">
        <span>Share</span>
        <strong>{item.percentage}%</strong>
      </div>
    </div>
  );
}

function WeeklyTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="analytics-tooltip">
      <div className="analytics-tooltip-title">{item.fullDay}</div>
      <div className="analytics-tooltip-row">
        <span>Completed Planned Study Hours</span>
        <strong>{item.completedPlannedHours} hrs</strong>
      </div>
      <div className="analytics-tooltip-row">
        <span>Completed Study Goals</span>
        <strong>{item.completedGoals}</strong>
      </div>
    </div>
  );
}

function SubjectTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="analytics-tooltip">
      <div className="analytics-tooltip-title">{item.subject}</div>
      <div className="analytics-tooltip-row">
        <span>Completion</span>
        <strong>{item.completionPercentage}%</strong>
      </div>
      <div className="analytics-tooltip-row">
        <span>Completed / Total</span>
        <strong>
          {item.completedGoals} / {item.totalGoals}
        </strong>
      </div>
      <div className="analytics-tooltip-row">
        <span>Pending Goals</span>
        <strong>{item.pendingGoals}</strong>
      </div>
      <div className="analytics-tooltip-row">
        <span>Completed Planned Hours</span>
        <strong>{item.completedPlannedHours} hrs</strong>
      </div>
    </div>
  );
}

function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="analytics-tooltip">
      <div className="analytics-tooltip-title">{item.label}</div>
      <div className="analytics-tooltip-row">
        <span>Completed Assignments</span>
        <strong>{item.completedAssignments}</strong>
      </div>
      <div className="analytics-tooltip-row">
        <span>Completed Study Goals</span>
        <strong>{item.completedStudyGoals}</strong>
      </div>
    </div>
  );
}

/**
 * Productivity Analytics page displaying KPIs, charts, subject progress,
 * and weighted productivity score calculated from real MongoDB records.
 */
function Analytics() {
  const [range, setRange] = useState('30d');
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async (selectedRange) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getDashboardAnalytics(selectedRange);
      setAnalytics(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load productivity analytics.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadInitial = async () => {
      try {
        const data = await getDashboardAnalytics(range);
        if (!isCancelled) {
          setAnalytics(data);
          setError('');
        }
      } catch (err) {
        if (!isCancelled) {
          setError(getApiErrorMessage(err, 'Failed to load productivity analytics.'));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadInitial();

    return () => {
      isCancelled = true;
    };
  }, [range]);

  const handleRangeChange = (nextRange) => {
    if (nextRange === range) return;
    setIsLoading(true);
    setError('');
    setRange(nextRange);
  };

  const summary = analytics?.summary || {};
  const donutData = analytics?.assignmentCompletionChart || [];
  const weeklyActivity = analytics?.weeklyStudyActivity || [];
  const goalProgress = analytics?.studyGoalProgress || {};
  const subjectPerformance = analytics?.subjectPerformance || [];
  const productivityTrends = analytics?.productivityTrends || [];
  const scoreInfo = analytics?.productivityScore || {};

  const hasAnyAssignments = (summary.totalAssignments || 0) > 0;
  const hasAnyCompletedStudy = (summary.completedStudyGoals || 0) > 0;
  const hasAnyTrendActivity = productivityTrends.some(
    (day) => day.completedAssignments > 0 || day.completedStudyGoals > 0
  );
  const hasAnyData =
    (summary.totalAssignments || 0) > 0 || (summary.totalStudyGoals || 0) > 0;

  // SVG circular ring calculation for Study Goal Progress
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const goalPct = Math.min(100, Math.max(0, goalProgress.completionPercentage || 0));
  const goalStrokeOffset = ringCircumference - (goalPct / 100) * ringCircumference;

  const scorePct = scoreInfo.hasSufficientData ? Math.min(100, Math.max(0, scoreInfo.score || 0)) : 0;
  const scoreStrokeOffset = ringCircumference - (scorePct / 100) * ringCircumference;

  return (
    <div className="analytics-page">
      <section className="analytics-header surface-card">
        <div className="analytics-header-text">
          <h2>Productivity Analytics</h2>
          <p>
            Real-time metrics calculated from your assignments and completed study goals in MongoDB.
          </p>
        </div>

        <div className="analytics-header-controls">
          <div className="analytics-range-tabs" role="group" aria-label="Select date range">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`analytics-range-btn ${range === opt.value ? 'is-active' : ''}`}
                onClick={() => handleRangeChange(opt.value)}
                aria-pressed={range === opt.value}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {analytics?.dateWindow && (
            <span className="analytics-window-label">
              {formatDateWindowLabel(analytics.dateWindow)}
            </span>
          )}
        </div>
      </section>

      {error && (
        <div className="analytics-error-row">
          <ErrorMessage message={error} />
          <button
            type="button"
            className="analytics-btn-secondary"
            onClick={() => fetchAnalytics(range)}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="analytics-loading surface-card" role="status" aria-live="polite">
          <div className="loader-spinner" aria-hidden="true" />
          <p className="loader-text">Calculating your productivity analytics...</p>
        </div>
      ) : !analytics ? null : (
        <>
          {/* A. Summary KPI Cards */}
          <section className="analytics-kpi-grid" aria-label="Productivity KPI Summary">
            <DashboardCard
              title="Total Assignments"
              value={summary.totalAssignments ?? 0}
              subtitle={`${summary.pendingAssignments ?? 0} pending · ${summary.overdueAssignments ?? 0} overdue`}
              icon={ClipboardList}
              tone="lavender"
            />
            <DashboardCard
              title="Completed Assignments"
              value={summary.completedAssignments ?? 0}
              subtitle={`${summary.assignmentCompletionRate ?? 0}% completion rate`}
              icon={CheckCircle2}
              tone="mint"
            />
            <DashboardCard
              title="Total Study Goals"
              value={summary.totalStudyGoals ?? 0}
              subtitle={`${summary.pendingStudyGoals ?? 0} pending · ${summary.totalPlannedHours ?? 0}h planned`}
              icon={Target}
              tone="blue"
            />
            <DashboardCard
              title="Completed Study Goals"
              value={summary.completedStudyGoals ?? 0}
              subtitle={`${summary.completedPlannedHours ?? 0}h completed planned time`}
              icon={BookOpenCheck}
              tone="mint"
            />
            <DashboardCard
              title="Study Goal Completion Rate"
              value={`${summary.studyGoalCompletionRate ?? 0}%`}
              subtitle={`${summary.completedStudyGoals ?? 0} of ${summary.totalStudyGoals ?? 0} goals finished`}
              icon={TrendingUp}
              tone="amber"
            />
            <DashboardCard
              title="Productivity Score"
              value={scoreInfo.hasSufficientData ? `${scoreInfo.score}/100` : 'N/A'}
              subtitle={
                scoreInfo.hasSufficientData
                  ? `${getScoreRating(scoreInfo.score)} · ${scoreInfo.activeStudyDays}/${scoreInfo.totalDays} active days`
                  : 'Insufficient data in range'
              }
              icon={Award}
              tone="lavender"
            />
          </section>

          {!hasAnyData && (
            <section className="analytics-empty-banner surface-card">
              <div className="analytics-empty-icon">
                <BarChart3 size={24} />
              </div>
              <h3>No activity recorded in this timeframe yet</h3>
              <p>
                Add assignments or complete study goals to unlock interactive charts, subject
                insights, and your weighted productivity score.
              </p>
              <div className="analytics-empty-actions">
                <Link to="/assignments" className="analytics-btn-primary">
                  Go to Assignments
                </Link>
                <Link to="/study-planner" className="analytics-btn-secondary">
                  Open Study Planner
                </Link>
              </div>
            </section>
          )}

          {/* B. Assignment Completion Donut & C. Weekly Study Activity */}
          <section className="analytics-grid-two">
            <article className="surface-card analytics-card">
              <header className="analytics-card-header">
                <div className="analytics-card-title-group">
                  <span className="analytics-card-icon" aria-hidden="true">
                    <PieChartIcon size={18} />
                  </span>
                  <div>
                    <h3>Assignment Completion</h3>
                    <p>Completed, pending, and overdue coursework breakdown</p>
                  </div>
                </div>
              </header>

              {!hasAnyAssignments ? (
                <div className="analytics-chart-empty">
                  <p>No assignments found in this date range.</p>
                </div>
              ) : (
                <div className="analytics-donut-layout">
                  <div className="analytics-donut-wrap">
                    <ResponsiveContainer width="100%" height={230}>
                      <PieChart>
                        <Pie
                          data={donutData}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={90}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {donutData.map((entry) => (
                            <Cell key={entry.key} fill={DONUT_COLORS[entry.key]} />
                          ))}
                        </Pie>
                        <Tooltip content={<DonutTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>

                    <div className="analytics-donut-center">
                      <span className="analytics-donut-total">{summary.totalAssignments}</span>
                      <span className="analytics-donut-caption">Assignments</span>
                    </div>
                  </div>

                  <div className="analytics-donut-legend">
                    {donutData.map((entry) => (
                      <div key={entry.key} className="analytics-legend-item">
                        <span className="analytics-legend-label">
                          <span
                            className="analytics-legend-dot"
                            style={{ backgroundColor: DONUT_COLORS[entry.key] }}
                            aria-hidden="true"
                          />
                          {entry.name}
                        </span>
                        <span className="analytics-legend-value">
                          {entry.count} ({entry.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>

            <article className="surface-card analytics-card">
              <header className="analytics-card-header">
                <div className="analytics-card-title-group">
                  <span className="analytics-card-icon is-blue" aria-hidden="true">
                    <CalendarDays size={18} />
                  </span>
                  <div>
                    <h3>Weekly Study Activity</h3>
                    <p>
                      Completed Planned Study Hours &amp; completed goals from Monday to Sunday
                    </p>
                  </div>
                </div>
              </header>

              {!hasAnyCompletedStudy ? (
                <div className="analytics-chart-empty">
                  <p>
                    No completed study goals in this date range yet. Completed Planned Study Hours
                    are calculated from the target duration of completed goals.
                  </p>
                </div>
              ) : (
                <div className="analytics-chart-box">
                  <ResponsiveContainer width="100%" height={270}>
                    <BarChart
                      data={weeklyActivity}
                      margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6e8f2" vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 12 }} />
                      <YAxis
                        yAxisId="hours"
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        unit="h"
                      />
                      <YAxis
                        yAxisId="goals"
                        orientation="right"
                        allowDecimals={false}
                        tick={{ fill: '#64748b', fontSize: 12 }}
                      />
                      <Tooltip content={<WeeklyTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        yAxisId="hours"
                        dataKey="completedPlannedHours"
                        name="Completed Planned Study Hours"
                        fill="#6c63ff"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={30}
                      />
                      <Bar
                        yAxisId="goals"
                        dataKey="completedGoals"
                        name="Completed Study Goals"
                        fill="#3b82f6"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>
          </section>

          {/* D. Study Goal Progress & G. Productivity Score */}
          <section className="analytics-grid-two">
            <article className="surface-card analytics-card">
              <header className="analytics-card-header">
                <div className="analytics-card-title-group">
                  <span className="analytics-card-icon is-mint" aria-hidden="true">
                    <Target size={18} />
                  </span>
                  <div>
                    <h3>Study Goal Progress</h3>
                    <p>Completion breakdown from your Study Planner records</p>
                  </div>
                </div>
              </header>

              <div className="analytics-progress-body">
                <div className="analytics-ring-wrap">
                  <svg className="analytics-ring-svg" viewBox="0 0 132 132" aria-hidden="true">
                    <circle className="analytics-ring-track" cx="66" cy="66" r={ringRadius} />
                    <circle
                      className="analytics-ring-fill is-mint"
                      cx="66"
                      cy="66"
                      r={ringRadius}
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={goalStrokeOffset}
                    />
                  </svg>
                  <div className="analytics-ring-center">
                    <span className="analytics-ring-value">{goalPct}%</span>
                    <span className="analytics-ring-label">Completed</span>
                  </div>
                </div>

                <div className="analytics-metrics-list">
                  <div className="analytics-metric-row">
                    <span className="analytics-metric-name">Total Study Goals</span>
                    <span className="analytics-metric-val">{goalProgress.totalGoals ?? 0}</span>
                  </div>
                  <div className="analytics-metric-row">
                    <span className="analytics-metric-name">Completed Goals</span>
                    <span className="analytics-metric-val">{goalProgress.completedGoals ?? 0}</span>
                  </div>
                  <div className="analytics-metric-row">
                    <span className="analytics-metric-name">Pending Goals</span>
                    <span className="analytics-metric-val">{goalProgress.pendingGoals ?? 0}</span>
                  </div>
                  <div className="analytics-metric-row">
                    <span className="analytics-metric-name">Completed Planned Study Hours</span>
                    <span className="analytics-metric-val">
                      {goalProgress.completedPlannedHours ?? 0} hrs
                    </span>
                  </div>

                  <div className="analytics-linear-bar" aria-label={`Study goal completion ${goalPct}%`}>
                    <div
                      className="analytics-linear-fill is-mint"
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </article>

            <article className="surface-card analytics-card">
              <header className="analytics-card-header">
                <div className="analytics-card-title-group">
                  <span className="analytics-card-icon" aria-hidden="true">
                    <Award size={18} />
                  </span>
                  <div>
                    <h3>Productivity Score</h3>
                    <p>40% assignment completion · 40% study goal completion · 20% consistency</p>
                  </div>
                </div>
                <span className="analytics-score-badge">
                  {scoreInfo.hasSufficientData ? getScoreRating(scoreInfo.score) : 'Needs More Data'}
                </span>
              </header>

              {scoreInfo.hasSufficientData ? (
                <>
                  <div className="analytics-progress-body">
                    <div className="analytics-ring-wrap">
                      <svg className="analytics-ring-svg" viewBox="0 0 132 132" aria-hidden="true">
                        <circle className="analytics-ring-track" cx="66" cy="66" r={ringRadius} />
                        <circle
                          className="analytics-ring-fill"
                          cx="66"
                          cy="66"
                          r={ringRadius}
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={scoreStrokeOffset}
                        />
                      </svg>
                      <div className="analytics-ring-center">
                        <span className="analytics-ring-value">{scoreInfo.score}</span>
                        <span className="analytics-ring-label">out of 100</span>
                      </div>
                    </div>

                    <div className="analytics-metrics-list">
                      <div>
                        <div className="analytics-metric-row">
                          <span className="analytics-metric-name">
                            Assignment Completion (40%)
                          </span>
                          <span className="analytics-metric-val">
                            {scoreInfo.assignmentCompletionRate}%
                          </span>
                        </div>
                        <div className="analytics-linear-bar">
                          <div
                            className="analytics-linear-fill"
                            style={{ width: `${scoreInfo.assignmentCompletionRate}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="analytics-metric-row">
                          <span className="analytics-metric-name">
                            Study Goal Completion (40%)
                          </span>
                          <span className="analytics-metric-val">
                            {scoreInfo.studyGoalCompletionRate}%
                          </span>
                        </div>
                        <div className="analytics-linear-bar">
                          <div
                            className="analytics-linear-fill is-mint"
                            style={{ width: `${scoreInfo.studyGoalCompletionRate}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="analytics-metric-row">
                          <span className="analytics-metric-name">
                            Study Consistency (20% · {scoreInfo.activeStudyDays}/{scoreInfo.totalDays}{' '}
                            days)
                          </span>
                          <span className="analytics-metric-val">
                            {scoreInfo.studyConsistencyRate}%
                          </span>
                        </div>
                        <div className="analytics-linear-bar">
                          <div
                            className="analytics-linear-fill is-amber"
                            style={{ width: `${scoreInfo.studyConsistencyRate}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="analytics-score-note">{scoreInfo.message}</p>
                </>
              ) : (
                <div className="analytics-chart-empty">
                  <p>
                    <strong>Insufficient data for score:</strong> {scoreInfo.message}
                  </p>
                  <p>
                    Once both assignments and study goals exist in the selected range, your score
                    combines assignment completion (40%), study goal completion (40%), and active
                    study days divided by range days (20%).
                  </p>
                </div>
              )}
            </article>
          </section>

          {/* F. Productivity Trends Line Chart */}
          <article className="surface-card analytics-card">
            <header className="analytics-card-header">
              <div className="analytics-card-title-group">
                <span className="analytics-card-icon is-blue" aria-hidden="true">
                  <TrendingUp size={18} />
                </span>
                <div>
                  <h3>Productivity Trends</h3>
                  <p>Daily completed assignments and completed study goals over time</p>
                </div>
              </div>
            </header>

            {!hasAnyTrendActivity ? (
              <div className="analytics-chart-empty">
                <p>
                  No completed assignments or study goals recorded within this timeframe yet. Mark
                  tasks complete to view daily trends.
                </p>
              </div>
            ) : (
              <div className="analytics-chart-box">
                <ResponsiveContainer width="100%" height={270}>
                  <LineChart
                    data={productivityTrends}
                    margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6e8f2" vertical={false} />
                    <XAxis
                      dataKey="label"
                      minTickGap={22}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                    />
                    <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <Tooltip content={<TrendTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="completedAssignments"
                      name="Completed Assignments"
                      stroke="#6c63ff"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="completedStudyGoals"
                      name="Completed Study Goals"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </article>

          {/* E. Subject-wise Performance */}
          <article className="surface-card analytics-card">
            <header className="analytics-card-header">
              <div className="analytics-card-title-group">
                <span className="analytics-card-icon is-amber" aria-hidden="true">
                  <Layers size={18} />
                </span>
                <div>
                  <h3>Subject-wise Performance</h3>
                  <p>Completion percentage, goal counts, and Completed Planned Study Hours by subject</p>
                </div>
              </div>
            </header>

            {subjectPerformance.length === 0 ? (
              <div className="analytics-chart-empty">
                <p>No study goals found in this range to compare across subjects.</p>
              </div>
            ) : (
              <>
                <div
                  className="analytics-chart-box"
                  style={{ height: Math.max(220, subjectPerformance.length * 46) }}
                >
                  <ResponsiveContainer
                    width="100%"
                    height={Math.max(220, subjectPerformance.length * 46)}
                  >
                    <BarChart
                      layout="vertical"
                      data={subjectPerformance}
                      margin={{ top: 4, right: 24, left: 12, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6e8f2" horizontal={false} />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        unit="%"
                        tick={{ fill: '#64748b', fontSize: 12 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="subject"
                        width={110}
                        tick={{ fill: '#1e1b4b', fontSize: 12, fontWeight: 500 }}
                      />
                      <Tooltip content={<SubjectTooltip />} />
                      <Bar
                        dataKey="completionPercentage"
                        name="Completion %"
                        fill="#6c63ff"
                        radius={[0, 6, 6, 0]}
                        maxBarSize={26}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="analytics-subject-table-wrap">
                  <table className="analytics-subject-table">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Total Goals</th>
                        <th>Completed</th>
                        <th>Pending</th>
                        <th>Completed Planned Hours</th>
                        <th>Completion %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjectPerformance.map((item) => (
                        <tr key={item.subject}>
                          <td>{item.subject}</td>
                          <td>{item.totalGoals}</td>
                          <td>{item.completedGoals}</td>
                          <td>{item.pendingGoals}</td>
                          <td>{item.completedPlannedHours} hrs</td>
                          <td>
                            <div className="analytics-subject-pct">
                              <div className="analytics-mini-bar" aria-hidden="true">
                                <div
                                  className="analytics-mini-bar-fill"
                                  style={{ width: `${item.completionPercentage}%` }}
                                />
                              </div>
                              <span>{item.completionPercentage}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </article>
        </>
      )}
    </div>
  );
}

export default Analytics;
