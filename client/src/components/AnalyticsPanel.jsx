import { INCIDENT_SEVERITY_META, INCIDENT_STATUS_META } from '../utils/statusMeta.js';

export default function AnalyticsPanel({ summary, services }) {
  const totalIncidents = summary?.totalIncidents || 0;
  const severityBreakdown = summary?.severityBreakdown || {};
  const statusBreakdown = summary?.incidentStatusBreakdown || {};

  return (
    <section className="section-block" style={{ marginTop: 22 }}>
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="section-title">Reliability &amp; incident analytics</h2>
          <span className="section-count">{totalIncidents} incidents</span>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card tone-orange">
          <h3 className="analytics-card-title">Incidents by severity</h3>
          {Object.entries(INCIDENT_SEVERITY_META).map(([key, meta]) => {
            const count = severityBreakdown[key] || 0;
            const pct =
              totalIncidents > 0 ? Math.round((count / totalIncidents) * 100) : 0;
            return (
              <div key={key} className="progress-row">
                <div className="progress-head">
                  <span>{meta.label}</span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill tone-${meta.tone}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="analytics-card">
          <h3 className="analytics-card-title">Incidents by lifecycle stage</h3>
          {Object.entries(INCIDENT_STATUS_META).map(([key, meta]) => {
            const count = statusBreakdown[key] || 0;
            const pct =
              totalIncidents > 0 ? Math.round((count / totalIncidents) * 100) : 0;
            return (
              <div key={key} className="progress-row">
                <div className="progress-head">
                  <span>{meta.label}</span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill tone-${meta.tone}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="analytics-card tone-emerald">
          <h3 className="analytics-card-title">Service SLA uptime</h3>
          {services.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              No services available yet.
            </div>
          ) : (
            services.map((svc) => {
              const barTone =
                svc.uptimePercentage >= 99.9
                  ? 'tone-success'
                  : svc.uptimePercentage >= 99
                    ? 'tone-warning'
                    : 'tone-danger';
              return (
                <div key={svc._id} className="progress-row">
                  <div className="progress-head">
                    <span>{svc.name}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {svc.uptimePercentage}% · {svc.latencyMs}ms
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${barTone}`}
                      style={{ width: `${Math.min(100, svc.uptimePercentage)}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
