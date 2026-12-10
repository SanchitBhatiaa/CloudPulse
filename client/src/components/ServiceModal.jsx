import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SERVICE_CATEGORIES, SERVICE_STATUS_META } from '../utils/statusMeta.js';

const INITIAL_FORM = {
  name: '',
  category: 'API',
  region: 'us-east-1',
  endpointUrl: '',
  status: 'operational',
  uptimePercentage: 99.95,
  latencyMs: 42,
  description: '',
};

export default function ServiceModal({ isOpen, initialService, onClose, onSave }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (initialService) {
        setForm({
          name: initialService.name || '',
          category: initialService.category || 'API',
          region: initialService.region || 'us-east-1',
          endpointUrl: initialService.endpointUrl || '',
          status: initialService.status || 'operational',
          uptimePercentage: initialService.uptimePercentage ?? 99.95,
          latencyMs: initialService.latencyMs ?? 45,
          description: initialService.description || '',
        });
      } else {
        setForm(INITIAL_FORM);
      }
    }
  }, [isOpen, initialService]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }

    try {
      const parsed = new URL(form.endpointUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error();
      }
    } catch {
      setError('Please enter a valid http:// or https:// endpoint URL.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        region: form.region.trim(),
        endpointUrl: form.endpointUrl.trim(),
        description: form.description.trim(),
        uptimePercentage: Number(form.uptimePercentage),
        latencyMs: Number(form.latencyMs),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save service.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">
            {initialService ? 'Edit Monitored Service' : 'Add Monitored Service'}
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="svc-name">
                Service Name *
              </label>
              <input
                id="svc-name"
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Edge API Gateway"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="svc-category">
                Category *
              </label>
              <select
                id="svc-category"
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="svc-region">
                Region *
              </label>
              <input
                id="svc-region"
                className="input"
                required
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="us-east-1"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="svc-status">
                Current Status
              </label>
              <select
                id="svc-status"
                className="select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {Object.entries(SERVICE_STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="svc-url">
                Health Endpoint URL *
              </label>
              <input
                id="svc-url"
                className="input"
                type="url"
                required
                value={form.endpointUrl}
                onChange={(e) => setForm({ ...form, endpointUrl: e.target.value })}
                placeholder="https://api.example.com/health"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="svc-uptime">
                Uptime (%)
              </label>
              <input
                id="svc-uptime"
                className="input"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.uptimePercentage}
                onChange={(e) =>
                  setForm({ ...form, uptimePercentage: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="svc-latency">
                Latency (ms)
              </label>
              <input
                id="svc-latency"
                className="input"
                type="number"
                min="0"
                max="60000"
                value={form.latencyMs}
                onChange={(e) => setForm({ ...form, latencyMs: e.target.value })}
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="svc-desc">
                Description
              </label>
              <textarea
                id="svc-desc"
                className="textarea"
                rows={3}
                maxLength={300}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief summary of responsibilities and SLA tier..."
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : initialService
                  ? 'Save Changes'
                  : 'Create Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
