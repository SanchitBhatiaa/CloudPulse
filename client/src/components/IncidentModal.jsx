import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { INCIDENT_SEVERITY_META, INCIDENT_STATUS_META } from '../utils/statusMeta.js';

const INITIAL_FORM = {
  title: '',
  description: '',
  severity: 'medium',
  status: 'investigating',
  affectedServices: [],
  author: 'On-Call Engineer',
  initialMessage: '',
  syncServiceStatus: true,
};

export default function IncidentModal({ isOpen, services, onClose, onCreate }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setForm({
        ...INITIAL_FORM,
        affectedServices: services.length > 0 ? [services[0]._id] : [],
      });
    }
  }, [isOpen, services]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function toggleService(id) {
    setForm((prev) => {
      const exists = prev.affectedServices.includes(id);
      return {
        ...prev,
        affectedServices: exists
          ? prev.affectedServices.filter((s) => s !== id)
          : [...prev.affectedServices, id],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Incident title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 5) {
      setError('Incident description must be at least 5 characters.');
      return;
    }
    if (form.affectedServices.length === 0) {
      setError('Select at least one affected service.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        author: form.author.trim() || 'On-Call Engineer',
        initialMessage: form.initialMessage.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create incident.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Report New Incident</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label" htmlFor="inc-title">
                Incident Title *
              </label>
              <input
                id="inc-title"
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Elevated 502 error rate on Edge API Gateway"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="inc-severity">
                Severity *
              </label>
              <select
                id="inc-severity"
                className="select"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                {Object.entries(INCIDENT_SEVERITY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="inc-status">
                Initial Status
              </label>
              <select
                id="inc-status"
                className="select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {Object.entries(INCIDENT_STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group full">
              <label className="form-label">Affected Services *</label>
              {services.length === 0 ? (
                <div className="muted-small">
                  Add at least one monitored service before opening an incident.
                </div>
              ) : (
                <div className="service-checkbox-grid">
                  {services.map((svc) => (
                    <label key={svc._id} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={form.affectedServices.includes(svc._id)}
                        onChange={() => toggleService(svc._id)}
                      />
                      <span>{svc.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="inc-desc">
                Impact Description *
              </label>
              <textarea
                id="inc-desc"
                className="textarea"
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe customer impact, affected regions, and initial symptoms..."
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="inc-author">
                Responder / Author
              </label>
              <input
                id="inc-author"
                className="input"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ justifyContent: 'flex-end' }}>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={form.syncServiceStatus}
                  onChange={(e) =>
                    setForm({ ...form, syncServiceStatus: e.target.checked })
                  }
                />
                <span>Auto-update affected service status</span>
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || services.length === 0}
            >
              {submitting ? 'Opening...' : 'Open Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
