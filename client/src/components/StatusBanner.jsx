import { AlertCircle, CheckCircle2, Wrench } from 'lucide-react';
import { SERVICE_STATUS_META, formatDateTime } from '../utils/statusMeta.js';

export default function StatusBanner({ summary, lastSyncedAt }) {
  const overallStatus = summary?.overallStatus || 'operational';
  const counts = summary?.serviceStatusCounts || {};
  const meta = SERVICE_STATUS_META[overallStatus] || SERVICE_STATUS_META.operational;

  const Icon =
    overallStatus === 'operational'
      ? CheckCircle2
      : overallStatus === 'maintenance'
        ? Wrench
        : AlertCircle;

  const impactedCount =
    (counts.degraded || 0) + (counts.partial_outage || 0) + (counts.major_outage || 0);

  return (
    <section className={`status-bar tone-${meta.tone}`} aria-live="polite">
      <div className="status-bar-left">
        <div className={`status-indicator-box tone-${meta.tone}`}>
          <Icon size={20} />
        </div>
        <div>
          <h2 className="status-bar-title">{meta.bannerTitle}</h2>
          <p className="status-bar-desc">{meta.bannerSubtitle}</p>
        </div>
      </div>

      <div className="status-bar-right">
        <span className="pill pill-success">
          <span className="dot dot-success" />
          {counts.operational ?? 0} Operational
        </span>
        {impactedCount > 0 && (
          <span className="pill pill-orange">
            <span className="dot dot-orange" />
            {impactedCount} Impacted
          </span>
        )}
        {(counts.maintenance || 0) > 0 && (
          <span className="pill pill-info">
            <span className="dot dot-info" />
            {counts.maintenance} Maintenance
          </span>
        )}
        <span className="tabular" style={{ marginLeft: 4 }}>
          Synced {lastSyncedAt ? formatDateTime(lastSyncedAt) : '—'}
        </span>
      </div>
    </section>
  );
}
