import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  formatDateTime,
  formatDuration,
} from '../utils/statusMeta.js';

function getInitials(name = 'OE') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'OE'
  );
}

export default function IncidentDetailDrawer({
  incident,
  onClose,
  onAddUpdate,
  onDelete,
}) {
  const [status, setStatus] = useState(incident?.status || 'identified');
  const [message, setMessage] = useState('');
  const [author, setAuthor] = useState('On-Call Engineer');
  const [syncServiceStatus, setSyncServiceStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!incident) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [incident, onClose]);

  if (!incident) return null;

  const sevMeta =
    INCIDENT_SEVERITY_META[incident.severity] || INCIDENT_SEVERITY_META.medium;
  const statusMeta =
    INCIDENT_STATUS_META[incident.status] || INCIDENT_STATUS_META.investigating;

  async function handlePostUpdate(e) {
    e.preventDefault();
    setError('');

    if (message.trim().length < 2) {
      setError('Update message must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddUpdate(incident._id, {
        status,
        message: message.trim(),
        author: author.trim() || 'On-Call Engineer',
        syncServiceStatus,
      });
      setMessage('');
    } catch (err) {
      setError(err.message || 'Failed to post update.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="incident-row-head">
            <span className={`pill pill-${sevMeta.tone}`}>{sevMeta.label}</span>
            <span className={`pill pill-${statusMeta.tone}`}>
              <span className={`dot dot-${statusMeta.tone}`} />
              {statusMeta.label}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(incident)}
              title="Delete incident"
            >
              <Trash2 size={13} />
              Delete
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close drawer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <h2 style={{ margin: '0 0 6px', fontSize: '1.125rem', fontWeight: 600 }}>
          {incident.title}
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          {incident.description}
        </p>

        <div className="incident-row-tags" style={{ marginTop: 12 }}>
          {(incident.affectedServices || []).map((svc) => (
            <span key={svc._id || svc} className="tag">
              {svc.name || svc}
              {svc.region ? ` (${svc.region})` : ''}
            </span>
          ))}
        </div>

        <div
          className="tabular"
          style={{
            marginTop: 12,
            display: 'flex',
            gap: 16,
            flexWrap: 'wrap',
            fontSize: '0.76rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>Opened {formatDateTime(incident.createdAt)}</span>
          <span>
            {incident.resolvedAt
              ? `Resolved ${formatDateTime(incident.resolvedAt)}`
              : 'Active'}
          </span>
          <span>Duration {formatDuration(incident.durationMinutes)}</span>
        </div>

        <hr
          style={{
            border: 'none',
            borderTop: '1px solid var(--border)',
            margin: '18px 0',
          }}
        />

        <h3 className="section-title" style={{ marginBottom: 10 }}>
          Post status update
        </h3>
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handlePostUpdate}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="upd-status">
                Status
              </label>
              <select
                id="upd-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {Object.entries(INCIDENT_STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="upd-author">
                Responder
              </label>
              <input
                id="upd-author"
                className="input"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="upd-msg">
                Update note *
              </label>
              <textarea
                id="upd-msg"
                className="textarea"
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share mitigation steps, root cause findings, or verification results..."
              />
            </div>

            <div className="form-group full">
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={syncServiceStatus}
                  onChange={(e) => setSyncServiceStatus(e.target.checked)}
                />
                <span>
                  Restore affected services to Operational when marked Resolved
                </span>
              </label>
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Publish update'}
            </button>
          </div>
        </form>

        <h3 className="section-title" style={{ marginTop: 24 }}>
          Activity timeline ({(incident.updates || []).length})
        </h3>
        <div className="timeline">
          {[...(incident.updates || [])].reverse().map((upd, index) => {
            const updMeta =
              INCIDENT_STATUS_META[upd.status] || INCIDENT_STATUS_META.investigating;
            const responderName = upd.author || 'On-Call Engineer';
            return (
              <div key={upd._id || index} className="timeline-item">
                <div className="timeline-top">
                  <span className={`pill pill-${updMeta.tone}`}>{updMeta.label}</span>
                  <span className="tabular" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {formatDateTime(upd.createdAt)}
                  </span>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '0.84rem' }}>{upd.message}</p>
                <div className="author-row">
                  <span className="avatar-circle">{getInitials(responderName)}</span>
                  <span>{responderName}</span>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
