import { useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  Edit2,
  Globe,
  HardDrive,
  LayoutGrid,
  List,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  Webhook,
} from 'lucide-react';
import {
  CATEGORY_TONE,
  SERVICE_CATEGORIES,
  SERVICE_STATUS_META,
  formatRelativeTime,
} from '../utils/statusMeta.js';

const CATEGORY_ICON = {
  API: Webhook,
  Compute: Cpu,
  Storage: HardDrive,
  Database: Database,
  Authentication: ShieldCheck,
  Networking: Globe,
};

function getLatencyClass(latencyMs) {
  if (latencyMs <= 100) return 'latency-good';
  if (latencyMs <= 300) return 'latency-warn';
  return 'latency-bad';
}

function getUptimeColor(uptime) {
  if (uptime >= 99.9) return 'var(--success)';
  if (uptime >= 99) return 'var(--warning)';
  return 'var(--danger)';
}

export default function ServiceGrid({
  services,
  filters,
  onFilterChange,
  onEdit,
  onDelete,
  onPing,
  pingingId,
}) {
  const [viewMode, setViewMode] = useState('table');

  return (
    <section className="section-block">
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="section-title">Services</h2>
          <span className="section-count">{services.length} total</span>
        </div>

        <div className="toolbar-controls">
          <div className="search-wrap">
            <Search size={14} />
            <input
              type="text"
              className="input"
              placeholder="Filter services..."
              value={filters.search}
              onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
            />
          </div>

          <select
            className="select"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          >
            <option value="all">All statuses</option>
            {Object.entries(SERVICE_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
          >
            <option value="all">All categories</option>
            {SERVICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="segmented" role="group" aria-label="View layout">
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table view"
            >
              <List size={14} />
              Table
            </button>
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => setViewMode('cards')}
              title="Card view"
            >
              <LayoutGrid size={14} />
              Cards
            </button>
          </div>
        </div>
      </div>

      {services.length === 0 ? (
        <div className="panel empty-state">
          No services match the current filters. Add a service or clear filters.
        </div>
      ) : viewMode === 'table' ? (
        <div className="panel table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Region</th>
                <th>Status</th>
                <th>Uptime</th>
                <th>Latency</th>
                <th>Last checked</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => {
                const meta =
                  SERVICE_STATUS_META[service.status] ||
                  SERVICE_STATUS_META.operational;
                const catTone = CATEGORY_TONE[service.category] || 'indigo';
                const CatIcon = CATEGORY_ICON[service.category] || Server;

                return (
                  <tr key={service._id}>
                    <td>
                      <div className="service-identity">
                        <span className={`service-avatar cat-${catTone}`}>
                          <CatIcon size={15} />
                        </span>
                        <div>
                          <div className="service-cell-name">{service.name}</div>
                          <div className="service-cell-url" title={service.endpointUrl}>
                            {service.endpointUrl}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`tag cat-${catTone}`}>{service.category}</span>
                    </td>
                    <td className="mono" style={{ fontSize: '0.78rem' }}>
                      {service.region}
                    </td>
                    <td>
                      <span className={`pill pill-${meta.tone}`}>
                        <span className={`dot dot-${meta.tone}`} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="tabular">
                      <div className="uptime-inline">
                        <span>{service.uptimePercentage}%</span>
                        <div className="uptime-mini-track" aria-hidden="true">
                          <div
                            className="uptime-mini-fill"
                            style={{
                              width: `${Math.min(100, service.uptimePercentage)}%`,
                              background: getUptimeColor(service.uptimePercentage),
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className={`tabular ${getLatencyClass(service.latencyMs)}`}>
                      {service.latencyMs} ms
                    </td>
                    <td className="tabular" style={{ color: 'var(--text-muted)' }}>
                      {formatRelativeTime(service.lastCheckedAt)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={pingingId === service._id}
                          onClick={() => onPing(service)}
                        >
                          <Activity size={13} />
                          {pingingId === service._id ? 'Checking...' : 'Check'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => onEdit(service)}
                          title="Edit service"
                          aria-label={`Edit ${service.name}`}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => onDelete(service)}
                          title="Delete service"
                          aria-label={`Delete ${service.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="service-grid">
          {services.map((service) => {
            const meta =
              SERVICE_STATUS_META[service.status] || SERVICE_STATUS_META.operational;
            const catTone = CATEGORY_TONE[service.category] || 'indigo';
            const CatIcon = CATEGORY_ICON[service.category] || Server;

            return (
              <article key={service._id} className="service-card">
                <div className="service-card-head">
                  <div className="service-identity">
                    <span className={`service-avatar cat-${catTone}`}>
                      <CatIcon size={15} />
                    </span>
                    <div>
                      <div className="service-cell-name">{service.name}</div>
                      <div className="service-card-meta">
                        <span className={`tag cat-${catTone}`}>{service.category}</span>
                        <span className="mono">{service.region}</span>
                      </div>
                    </div>
                  </div>
                  <span className={`pill pill-${meta.tone}`}>
                    <span className={`dot dot-${meta.tone}`} />
                    {meta.label}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                    minHeight: 36,
                  }}
                >
                  {service.description || service.endpointUrl}
                </div>

                <div className="service-card-stats">
                  <div>
                    <div className="stat-label">Uptime</div>
                    <div className="stat-value">{service.uptimePercentage}%</div>
                  </div>
                  <div>
                    <div className="stat-label">Latency</div>
                    <div className={`stat-value ${getLatencyClass(service.latencyMs)}`}>
                      {service.latencyMs} ms
                    </div>
                  </div>
                  <div>
                    <div className="stat-label">Last check</div>
                    <div className="stat-value">
                      {formatRelativeTime(service.lastCheckedAt)}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 8,
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={pingingId === service._id}
                    onClick={() => onPing(service)}
                  >
                    <Activity size={13} />
                    {pingingId === service._id ? 'Checking...' : 'Check'}
                  </button>

                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => onEdit(service)}
                      title="Edit service"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => onDelete(service)}
                      title="Delete service"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
