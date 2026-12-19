const Assignment = require('../models/Assignment');
const StudyGoal = require('../models/StudyGoal');

const RANGE_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const WEEKDAY_LABELS = [
  { mongoDay: 2, day: 'Mon', label: 'Monday' },
  { mongoDay: 3, day: 'Tue', label: 'Tuesday' },
  { mongoDay: 4, day: 'Wed', label: 'Wednesday' },
  { mongoDay: 5, day: 'Thu', label: 'Thursday' },
  { mongoDay: 6, day: 'Fri', label: 'Friday' },
  { mongoDay: 7, day: 'Sat', label: 'Saturday' },
  { mongoDay: 1, day: 'Sun', label: 'Sunday' },
];

const roundToTwo = (value) => Math.round((Number(value) || 0) * 100) / 100;

const toUtcDateKey = (date) => date.toISOString().slice(0, 10);

const formatShortDateLabel = (dateKey) => {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

const buildContinuousDateKeys = (startDateUTC, totalDays) => {
  const keys = [];
  for (let i = 0; i < totalDays; i += 1) {
    const current = new Date(startDateUTC.getTime() + i * 24 * 60 * 60 * 1000);
    keys.push(toUtcDateKey(current));
  }
  return keys;
};

/**
 * @desc    Get productivity analytics dashboard metrics and chart datasets
 * @route   GET /api/analytics/dashboard?range=7d|30d|90d
 * @access  Private
 */
const getDashboardAnalytics = async (req, res, next) => {
  const rawRange = req.query.range;
  const rangeKey = rawRange === undefined || rawRange === '' ? '30d' : String(rawRange).trim();

  if (!Object.prototype.hasOwnProperty.call(RANGE_DAYS, rangeKey)) {
    res.status(400);
    return next(new Error('Invalid date range. Supported values are 7d, 30d, or 90d'));
  }

  const rangeDays = RANGE_DAYS[rangeKey];
  const todayKey = toUtcDateKey(new Date());
  const startOfTodayUTC = new Date(`${todayKey}T00:00:00.000Z`);
  const endOfTodayUTC = new Date(`${todayKey}T23:59:59.999Z`);
  const startOfRangeUTC = new Date(
    startOfTodayUTC.getTime() - (rangeDays - 1) * 24 * 60 * 60 * 1000
  );

  const userId = req.user._id;

  const [assignmentAgg, studyGoalAgg] = await Promise.all([
    Assignment.aggregate([
      {
        $match: {
          user: userId,
          $or: [
            { dueDate: { $gte: startOfRangeUTC } },
            { completedAt: { $gte: startOfRangeUTC, $lte: endOfTodayUTC } },
          ],
        },
      },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalAssignments: { $sum: 1 },
                completedAssignments: {
                  $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
                },
                pendingAssignments: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$status', 'Pending'] },
                          { $gte: ['$dueDate', startOfTodayUTC] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                overdueAssignments: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$status', 'Pending'] },
                          { $lt: ['$dueDate', startOfTodayUTC] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          dailyCompleted: [
            { $match: { status: 'Completed' } },
            {
              $addFields: {
                effectiveCompletedDate: { $ifNull: ['$completedAt', '$dueDate'] },
              },
            },
            {
              $match: {
                effectiveCompletedDate: {
                  $gte: startOfRangeUTC,
                  $lte: endOfTodayUTC,
                },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: '$effectiveCompletedDate',
                    timezone: 'UTC',
                  },
                },
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
    StudyGoal.aggregate([
      {
        $match: {
          user: userId,
          $or: [
            { studyDate: { $gte: startOfRangeUTC } },
            { completedAt: { $gte: startOfRangeUTC, $lte: endOfTodayUTC } },
          ],
        },
      },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalStudyGoals: { $sum: 1 },
                completedStudyGoals: {
                  $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
                },
                pendingStudyGoals: {
                  $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
                },
                totalPlannedMinutes: { $sum: '$targetDuration' },
                completedPlannedMinutes: {
                  $sum: {
                    $cond: [{ $eq: ['$status', 'Completed'] }, '$targetDuration', 0],
                  },
                },
              },
            },
          ],
          bySubject: [
            {
              $group: {
                _id: { $toLower: '$subject' },
                subject: { $first: '$subject' },
                totalGoals: { $sum: 1 },
                completedGoals: {
                  $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
                },
                pendingGoals: {
                  $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
                },
                completedPlannedMinutes: {
                  $sum: {
                    $cond: [{ $eq: ['$status', 'Completed'] }, '$targetDuration', 0],
                  },
                },
              },
            },
            { $sort: { totalGoals: -1, completedGoals: -1, subject: 1 } },
          ],
          completedActivity: [
            { $match: { status: 'Completed' } },
            {
              $addFields: {
                activityDate: {
                  $cond: [
                    { $lte: ['$studyDate', endOfTodayUTC] },
                    '$studyDate',
                    { $ifNull: ['$completedAt', '$studyDate'] },
                  ],
                },
              },
            },
            {
              $match: {
                activityDate: {
                  $gte: startOfRangeUTC,
                  $lte: endOfTodayUTC,
                },
              },
            },
            {
              $group: {
                _id: {
                  dateKey: {
                    $dateToString: {
                      format: '%Y-%m-%d',
                      date: '$activityDate',
                      timezone: 'UTC',
                    },
                  },
                  dayOfWeek: {
                    $dayOfWeek: {
                      date: '$activityDate',
                      timezone: 'UTC',
                    },
                  },
                },
                completedGoals: { $sum: 1 },
                completedMinutes: { $sum: '$targetDuration' },
              },
            },
          ],
        },
      },
    ]),
  ]);

  const assignmentSummaryRaw = assignmentAgg[0]?.summary[0] || {};
  const totalAssignments = assignmentSummaryRaw.totalAssignments || 0;
  const completedAssignments = assignmentSummaryRaw.completedAssignments || 0;
  const pendingAssignments = assignmentSummaryRaw.pendingAssignments || 0;
  const overdueAssignments = assignmentSummaryRaw.overdueAssignments || 0;

  const studySummaryRaw = studyGoalAgg[0]?.summary[0] || {};
  const totalStudyGoals = studySummaryRaw.totalStudyGoals || 0;
  const completedStudyGoals = studySummaryRaw.completedStudyGoals || 0;
  const pendingStudyGoals = studySummaryRaw.pendingStudyGoals || 0;
  const totalPlannedMinutes = studySummaryRaw.totalPlannedMinutes || 0;
  const completedPlannedMinutes = studySummaryRaw.completedPlannedMinutes || 0;

  const assignmentCompletionRate =
    totalAssignments > 0 ? roundToTwo((completedAssignments / totalAssignments) * 100) : 0;
  const studyGoalCompletionRate =
    totalStudyGoals > 0 ? roundToTwo((completedStudyGoals / totalStudyGoals) * 100) : 0;

  // Build Assignment Completion Donut chart data
  const assignmentCompletionChart = [
    {
      name: 'Completed',
      key: 'completed',
      count: completedAssignments,
      percentage:
        totalAssignments > 0 ? roundToTwo((completedAssignments / totalAssignments) * 100) : 0,
    },
    {
      name: 'Pending',
      key: 'pending',
      count: pendingAssignments,
      percentage:
        totalAssignments > 0 ? roundToTwo((pendingAssignments / totalAssignments) * 100) : 0,
    },
    {
      name: 'Overdue',
      key: 'overdue',
      count: overdueAssignments,
      percentage:
        totalAssignments > 0 ? roundToTwo((overdueAssignments / totalAssignments) * 100) : 0,
    },
  ];

  // Build Monday-Sunday Weekly Study Activity (using targetDuration of completed goals only)
  const weekdayTotals = new Map(
    WEEKDAY_LABELS.map((item) => [item.mongoDay, { completedGoals: 0, completedMinutes: 0 }])
  );
  const completedGoalByDate = new Map();
  const completedMinutesByDate = new Map();
  const distinctActiveDays = new Set();

  for (const entry of studyGoalAgg[0]?.completedActivity || []) {
    const { dateKey, dayOfWeek } = entry._id;
    distinctActiveDays.add(dateKey);

    const prevDateEntry = completedGoalByDate.get(dateKey) || 0;
    completedGoalByDate.set(dateKey, prevDateEntry + entry.completedGoals);

    const prevDateMinutes = completedMinutesByDate.get(dateKey) || 0;
    completedMinutesByDate.set(dateKey, prevDateMinutes + entry.completedMinutes);

    const bucket = weekdayTotals.get(dayOfWeek);
    if (bucket) {
      bucket.completedGoals += entry.completedGoals;
      bucket.completedMinutes += entry.completedMinutes;
    }
  }

  const weeklyStudyActivity = WEEKDAY_LABELS.map(({ mongoDay, day, label }) => {
    const bucket = weekdayTotals.get(mongoDay);
    return {
      day,
      fullDay: label,
      completedGoals: bucket.completedGoals,
      completedPlannedMinutes: bucket.completedMinutes,
      completedPlannedHours: roundToTwo(bucket.completedMinutes / 60),
    };
  });

  // Build Subject-wise Performance
  const subjectPerformance = (studyGoalAgg[0]?.bySubject || []).map((item) => ({
    subject: item.subject,
    totalGoals: item.totalGoals,
    completedGoals: item.completedGoals,
    pendingGoals: item.pendingGoals,
    completedPlannedMinutes: item.completedPlannedMinutes,
    completedPlannedHours: roundToTwo(item.completedPlannedMinutes / 60),
    completionPercentage:
      item.totalGoals > 0 ? roundToTwo((item.completedGoals / item.totalGoals) * 100) : 0,
  }));

  // Build continuous daily productivity trends across the selected range
  const completedAssignmentsByDate = new Map(
    (assignmentAgg[0]?.dailyCompleted || []).map((item) => [item._id, item.count])
  );

  const dateKeys = buildContinuousDateKeys(startOfRangeUTC, rangeDays);
  const productivityTrends = dateKeys.map((dateKey) => {
    const studyMinutes = completedMinutesByDate.get(dateKey) || 0;
    return {
      date: dateKey,
      label: formatShortDateLabel(dateKey),
      completedAssignments: completedAssignmentsByDate.get(dateKey) || 0,
      completedStudyGoals: completedGoalByDate.get(dateKey) || 0,
      completedStudyMinutes: studyMinutes,
      completedStudyHours: roundToTwo(studyMinutes / 60),
    };
  });

  // Calculate transparent Productivity Score (0-100) only when sufficient data exists
  const activeStudyDays = distinctActiveDays.size;
  const studyConsistencyRate =
    rangeDays > 0 ? roundToTwo(Math.min(100, (activeStudyDays / rangeDays) * 100)) : 0;

  const hasSufficientData = totalAssignments > 0 && totalStudyGoals > 0;
  let scoreMessage = '';
  let productivityScoreValue = null;

  if (hasSufficientData) {
    productivityScoreValue = Math.round(
      assignmentCompletionRate * 0.4 +
        studyGoalCompletionRate * 0.4 +
        studyConsistencyRate * 0.2
    );
    scoreMessage = `Calculated from ${assignmentCompletionRate}% assignment completion (40%), ${studyGoalCompletionRate}% study goal completion (40%), and ${activeStudyDays}/${rangeDays} active study days (${studyConsistencyRate}%, 20%).`;
  } else if (totalAssignments === 0 && totalStudyGoals === 0) {
    scoreMessage =
      'Add assignments and study goals in this date range to calculate your productivity score.';
  } else if (totalAssignments === 0) {
    scoreMessage =
      'Add at least one assignment in this date range to calculate a complete productivity score.';
  } else {
    scoreMessage =
      'Add at least one study goal in this date range to calculate a complete productivity score.';
  }

  res.status(200).json({
    range: rangeKey,
    rangeDays,
    dateWindow: {
      startDate: toUtcDateKey(startOfRangeUTC),
      endDate: todayKey,
    },
    summary: {
      totalAssignments,
      completedAssignments,
      pendingAssignments,
      overdueAssignments,
      assignmentCompletionRate,
      totalStudyGoals,
      completedStudyGoals,
      pendingStudyGoals,
      studyGoalCompletionRate,
      totalPlannedHours: roundToTwo(totalPlannedMinutes / 60),
      completedPlannedHours: roundToTwo(completedPlannedMinutes / 60),
      completedPlannedMinutes,
    },
    assignmentCompletionChart,
    weeklyStudyActivity,
    studyGoalProgress: {
      totalGoals: totalStudyGoals,
      completedGoals: completedStudyGoals,
      pendingGoals: pendingStudyGoals,
      completionPercentage: studyGoalCompletionRate,
      completedPlannedHours: roundToTwo(completedPlannedMinutes / 60),
    },
    subjectPerformance,
    productivityTrends,
    productivityScore: {
      hasSufficientData,
      score: productivityScoreValue,
      assignmentCompletionRate,
      studyGoalCompletionRate,
      studyConsistencyRate,
      activeStudyDays,
      totalDays: rangeDays,
      message: scoreMessage,
    },
  });
};

module.exports = {
  getDashboardAnalytics,
};
