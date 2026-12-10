import { Activity, AlertOctagon, Clock, Server } from 'lucide-react';
import { formatDuration } from '../utils/statusMeta.js';

export default function KpiCards({ summary }) {
  const operational = summary?.serviceStatusCounts?.operational ?? 0;
  const totalServices = summary?.totalServices ?? 0;
  const averageUptime = summary?.averageUptime ?? 100;
  const averageLatency = summary?.averageLatencyMs ?? 0;
  const activeIncidents = summary?.activeIncidentsCount ?? 0;
  const criticalActive = summary?.criticalActiveCount ?? 0;
  const resolvedCount = summary?.resolvedIncidentsCount ?? 0;
  const mttrMinutes = summary?.mttrMinutes ?? 0;

  return (
    <section className="metric-strip" aria-label="Key reliability metrics">
      <div className="metric-cell accent-emerald">
        <div className="metric-cell-head">
          <div className="metric-cell-label">Average SLA uptime</div>
          <span className="metric-icon emerald">
            <Activity size={14} />
          </span>
        </div>
        <div className="metric-cell-value">{averageUptime}%</div>
        <div className="metric-cell-sub tabular">{averageLatency} ms mean latency</div>
      </div>

      <div className="metric-cell accent-indigo">
        <div className="metric-cell-head">
          <div className="metric-cell-label">Healthy services</div>
          <span className="metric-icon indigo">
            <Server size={14} />
          </span>
        </div>
        <div className="metric-cell-value">
          {operational} / {totalServices}
        </div>
        <div className="metric-cell-sub">
          {totalServices - operational === 0
            ? 'All monitored services normal'
            : `${totalServices - operational} requiring attention`}
        </div>
      </div>

      <div className="metric-cell accent-amber">
        <div className="metric-cell-head">
          <div className="metric-cell-label">Active incidents</div>
          <span className={`metric-icon ${activeIncidents > 0 ? 'amber' : 'emerald'}`}>
            <AlertOctagon size={14} />
          </span>
        </div>
        <div className="metric-cell-value">{activeIncidents}</div>
        <div className="metric-cell-sub">{criticalActive} critical severity</div>
      </div>

      <div className="metric-cell accent-sky">
        <div className="metric-cell-head">
          <div className="metric-cell-label">Mean time to resolve</div>
          <span className="metric-icon sky">
            <Clock size={14} />
          </span>
        </div>
        <div className="metric-cell-value">
          {resolvedCount > 0 ? formatDuration(mttrMinutes) : '—'}
        </div>
        <div className="metric-cell-sub">Across {resolvedCount} resolved incidents</div>
      </div>
    </section>
  );
}
