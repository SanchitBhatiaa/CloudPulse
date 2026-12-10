import { ChevronRight, Search } from 'lucide-react';
import {
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  formatDuration,
  formatRelativeTime,
} from '../utils/statusMeta.js';

export default function IncidentList({
  incidents,
  filters,
  onFilterChange,
  onSelectIncident,
}) {
  return (
    <section className="section-block">
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="section-title">Incidents</h2>
          <span className="section-count">{incidents.length} total</span>
        </div>

        <div className="toolbar-controls">
          <div className="search-wrap">
            <Search size={14} />
            <input
              type="text"
              className="input"
              placeholder="Filter incidents..."
              value={filters.search}
              onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
            />
          </div>

          <select
            className="select"
            aria-label="Filter incidents by status"
            value={filters.status}
            onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          >
            <option value="all">All statuses</option>
            <option value="active">Active only</option>
            {Object.entries(INCIDENT_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter incidents by severity"
            value={filters.severity}
            onChange={(e) => onFilterChange({ ...filters, severity: e.target.value })}
          >
            <option value="all">All severities</option>
            {Object.entries(INCIDENT_SEVERITY_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel">
        {incidents.length === 0 ? (
          <div className="empty-state">
            No incidents match the selected filters.
          </div>
        ) : (
          incidents.map((incident) => {
            const sevMeta =
              INCIDENT_SEVERITY_META[incident.severity] || INCIDENT_SEVERITY_META.medium;
            const statusMeta =
              INCIDENT_STATUS_META[incident.status] || INCIDENT_STATUS_META.investigating;

            return (
              <article
                key={incident._id}
                className={`incident-row sev-${incident.severity || 'medium'}`}
                onClick={() => onSelectIncident(incident)}
              >
                <div>
                  <div className="incident-row-head">
                    <span className={`pill pill-${sevMeta.tone}`}>{sevMeta.label}</span>
                    <span className={`pill pill-${statusMeta.tone}`}>
                      <span className={`dot dot-${statusMeta.tone}`} />
                      {statusMeta.label}
                    </span>
                    <h3 className="incident-row-title">{incident.title}</h3>
                  </div>

                  <p className="incident-row-desc">{incident.description}</p>

                  <div className="incident-row-tags">
                    {(incident.affectedServices || []).map((svc) => (
                      <span key={svc._id || svc} className="tag">
                        {svc.name || svc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="incident-row-aside">
                  <span>Opened {formatRelativeTime(incident.createdAt)}</span>
                  <span>Duration: {formatDuration(incident.durationMinutes)}</span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      color: 'var(--text-secondary)',
                      fontWeight: 500,
                      marginTop: 2,
                    }}
                  >
                    {(incident.updates || []).length} updates
                    <ChevronRight size={14} />
                  </span>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
