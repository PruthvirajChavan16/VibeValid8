import { useMemo } from 'react';
import { FormRecord } from '../libs/dexieDB';

type AnalyticsDashboardProps = {
  records: FormRecord[];
};

export function AnalyticsDashboard({ records }: AnalyticsDashboardProps) {
  const stats = useMemo(() => {
    const total = records.length;
    const pending = records.filter(r => r.status === 'pending').length;
    const flagged = records.filter(r => r.status === 'flagged').length;
    const synced = records.filter(r => r.status === 'synced').length;
    
    const suspiciousCount = records.filter(r => {
      const fields = Object.values(r.fields || {});
      return fields.some((f: any) => f.validation?.suspicious);
    }).length;

    const avgScore = records.reduce((sum, r) => {
      const fields = Object.values(r.fields || {});
      const scores = fields.map((f: any) => f.validation?.score || 0);
      return sum + (scores.reduce((a: number, b: number) => a + b, 0) / scores.length || 0);
    }, 0) / total || 0;

    return {
      total,
      pending,
      flagged,
      synced,
      suspiciousCount,
      avgScore,
      successRate: total > 0 ? ((synced / total) * 100) : 0,
    };
  }, [records]);

  const ChartBar = ({ label, value, color, percentage }: {
    label: string;
    value: number;
    color: string;
    percentage: number;
  }) => (
    <div className="chart-bar-item">
      <div className="chart-label-row">
        <span className="chart-label">{label}</span>
        <span className="chart-value">{value}</span>
      </div>
      <div className="chart-bar-container">
        <div
          className="chart-bar"
          style={{
            width: `${percentage}%`,
            background: color,
            boxShadow: `0 0 20px ${color}40`,
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="analytics-dashboard">
      <div className="analytics-header">
        <h3>📈 Analytics Dashboard</h3>
        <p>Real-time insights and statistics</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">Total Records</div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-number">{stats.synced}</div>
            <div className="stat-label">Synced</div>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">⚠️</div>
          <div className="stat-content">
            <div className="stat-number">{stats.flagged}</div>
            <div className="stat-label">Flagged</div>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <div className="stat-number">{stats.pending}</div>
            <div className="stat-label">Pending</div>
          </div>
        </div>
      </div>

      <div className="charts-section">
        <div className="chart-card">
          <h4>Status Distribution</h4>
          <div className="chart-container">
            <ChartBar
              label="Synced"
              value={stats.synced}
              color="#10b981"
              percentage={stats.total > 0 ? (stats.synced / stats.total) * 100 : 0}
            />
            <ChartBar
              label="Flagged"
              value={stats.flagged}
              color="#f59e0b"
              percentage={stats.total > 0 ? (stats.flagged / stats.total) * 100 : 0}
            />
            <ChartBar
              label="Pending"
              value={stats.pending}
              color="#3b82f6"
              percentage={stats.total > 0 ? (stats.pending / stats.total) * 100 : 0}
            />
          </div>
        </div>

        <div className="chart-card">
          <h4>Performance Metrics</h4>
          <div className="metrics-grid">
            <div className="metric-item">
              <div className="metric-label">Success Rate</div>
              <div className="metric-value" style={{ color: '#10b981' }}>
                {stats.successRate.toFixed(1)}%
              </div>
            </div>
            <div className="metric-item">
              <div className="metric-label">Avg Anomaly Score</div>
              <div className="metric-value" style={{ color: stats.avgScore > 0.5 ? '#ef4444' : '#10b981' }}>
                {(stats.avgScore * 100).toFixed(1)}%
              </div>
            </div>
            <div className="metric-item">
              <div className="metric-label">Suspicious Detections</div>
              <div className="metric-value" style={{ color: '#f59e0b' }}>
                {stats.suspiciousCount}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

