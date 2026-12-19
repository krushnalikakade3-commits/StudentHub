import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const formatDuration = (minutes) => {
  const mins = Number(minutes) || 0;
  if (mins === 0) return '0 min';
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
};

function ProductivityTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;

  return (
    <div className="dash-chart-tooltip">
      <div className="dash-chart-tooltip-title">{item.label}</div>
      <div className="dash-chart-tooltip-row">
        <span className="dot dot-periwinkle" />
        <span>Completed Assignments</span>
        <strong>{item.completedAssignments}</strong>
      </div>
      <div className="dash-chart-tooltip-row">
        <span className="dot dot-buttercream" />
        <span>Study Duration</span>
        <strong>{formatDuration(item.completedStudyMinutes)}</strong>
      </div>
      <div className="dash-chart-tooltip-row">
        <span className="dot dot-indigo" />
        <span>Completed Goals</span>
        <strong>{item.completedStudyGoals}</strong>
      </div>
    </div>
  );
}

/**
 * Interactive 7-day productivity chart combining daily completed assignments,
 * daily study duration (hours/minutes), and completed study goal trends.
 */
function WeeklyProductivityChart({ data = [] }) {
  const chartData = data.map((item) => ({
    ...item,
    completedStudyHours:
      item.completedStudyHours !== undefined
        ? item.completedStudyHours
        : Math.round(((item.completedStudyMinutes || 0) / 60) * 100) / 100,
  }));

  return (
    <div className="dash-chart-container">
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="buttercreamFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F2D98A" stopOpacity={0.55} />
              <stop offset="95%" stopColor="#F2D98A" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E4FA" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#45466E', fontSize: 12 }}
            axisLine={{ stroke: '#E5E4FA' }}
            tickLine={false}
          />
          <YAxis
            yAxisId="left"
            allowDecimals={false}
            tick={{ fill: '#45466E', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fill: '#8589CF', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="h"
          />
          <Tooltip content={<ProductivityTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px', color: '#45466E' }}
            iconType="circle"
          />
          <Area
            yAxisId="right"
            type="monotone"
            dataKey="completedStudyHours"
            name="Study Duration (hrs)"
            fill="url(#buttercreamFill)"
            stroke="#D9B64E"
            strokeWidth={2}
            animationDuration={750}
          />
          <Bar
            yAxisId="left"
            dataKey="completedAssignments"
            name="Completed Assignments"
            fill="#8589CF"
            radius={[6, 6, 0, 0]}
            barSize={20}
            animationDuration={650}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="completedStudyGoals"
            name="Completed Study Goals"
            stroke="#5146C8"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#5146C8', strokeWidth: 2, stroke: '#FFFFFF' }}
            activeDot={{ r: 5.5, fill: '#5146C8' }}
            animationDuration={850}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export default WeeklyProductivityChart;
