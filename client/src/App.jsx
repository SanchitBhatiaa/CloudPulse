import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Server,
  X,
} from 'lucide-react';
import { api } from './api/client.js';
import Sidebar, { NAV_ITEMS } from './components/Sidebar.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import KpiCards from './components/KpiCards.jsx';
import ServiceGrid from './components/ServiceGrid.jsx';
import ServiceModal from './components/ServiceModal.jsx';
import IncidentList from './components/IncidentList.jsx';
import IncidentModal from './components/IncidentModal.jsx';
import IncidentDetailDrawer from './components/IncidentDetailDrawer.jsx';
import AnalyticsPanel from './components/AnalyticsPanel.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';

const PAGE_META = {
  overview: {
    title: 'System overview',
    subtitle: 'Real-time service availability and active incidents',
  },
  services: {
    title: 'Services',
    subtitle: 'Manage monitored cloud endpoints, latency, and SLA targets',
  },
  incidents: {
    title: 'Incidents',
    subtitle: 'Track outages, post responder updates, and calculate resolution times',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Incident severity distribution and per-service SLA performance',
  },
};

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('cloudpulse-theme') || 'light'
  );
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [services, setServices] = useState([]);
  const [allServices, setAllServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [bannerError, setBannerError] = useState('');
  const [toast, setToast] = useState(null);

  const [serviceFilters, setServiceFilters] = useState({
    status: 'all',
    category: 'all',
    search: '',
  });
  const [incidentFilters, setIncidentFilters] = useState({
    status: 'all',
    severity: 'all',
    search: '',
  });

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [pingingId, setPingingId] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cloudpulse-theme', theme);
  }, [theme]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3800);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setBannerError('');
    try {
      const [summaryData, filteredServices, fullServiceList, incidentData] =
        await Promise.all([
          api.getDashboardSummary(),
          api.getServices(serviceFilters),
          api.getServices(),
          api.getIncidents(incidentFilters),
        ]);

      setSummary(summaryData);
      setServices(filteredServices);
      setAllServices(fullServiceList);
      setIncidents(incidentData);
      setLastSyncedAt(new Date().toISOString());
      setInitialLoaded(true);

      setSelectedIncident((prev) =>
        prev ? incidentData.find((i) => i._id === prev._id) || null : null
      );
    } catch (err) {
      setBannerError(
        err.message || 'Unable to connect to CloudPulse API. Verify backend & MongoDB.'
      );
    } finally {
      setLoading(false);
    }
  }, [serviceFilters, incidentFilters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleSaveService(payload) {
    if (editingService) {
      await api.updateService(editingService._id, payload);
      showToast(`Updated service "${payload.name}"`);
    } else {
      await api.createService(payload);
      showToast(`Added service "${payload.name}"`);
    }
    setEditingService(null);
    await fetchData();
  }

  function requestDeleteService(service) {
    setConfirmState({
      title: 'Delete service',
      message: `Remove "${service.name}" from monitored services? This action cannot be undone.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await api.deleteService(service._id);
          showToast(`Deleted "${service.name}"`);
          await fetchData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  }

  async function handlePingService(service) {
    setPingingId(service._id);
    try {
      const jitter = Math.max(
        12,
        Math.round(service.latencyMs + (Math.random() * 14 - 7))
      );
      await api.checkService(service._id, { latencyMs: jitter });
      showToast(`Health check recorded for "${service.name}" (${jitter} ms)`);
      await fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPingingId(null);
    }
  }

  async function handleCreateIncident(payload) {
    await api.createIncident(payload);
    showToast(`Opened incident "${payload.title}"`);
    await fetchData();
  }

  async function handleAddIncidentUpdate(incidentId, payload) {
    const updated = await api.addIncidentUpdate(incidentId, payload);
    setSelectedIncident(updated);
    showToast(`Published "${payload.status}" update`);
    await fetchData();
  }

  function requestDeleteIncident(incident) {
    setConfirmState({
      title: 'Delete incident',
      message: `Permanently delete incident "${incident.title}" and its timeline history?`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await api.deleteIncident(incident._id);
          setSelectedIncident(null);
          showToast('Incident deleted');
          await fetchData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  }

  const pageMeta = PAGE_META[activeTab] || PAGE_META.overview;

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeIncidentsCount={summary?.activeIncidentsCount ?? 0}
        apiConnected={!bannerError}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      />

      <div className="main-area">
        <div className="mobile-nav" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${activeTab === item.id ? 'btn-primary' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <header className="topbar">
          <div>
            <div className="page-title-row">
              <h1 className="page-title">{pageMeta.title}</h1>
              <span className="env-pill">Production</span>
            </div>
            <p className="page-subtitle">{pageMeta.subtitle}</p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={fetchData}
              disabled={loading}
              title="Refresh data"
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              Refresh
            </button>

            <button
              type="button"
              className="btn btn-secondary-brand btn-sm"
              onClick={() => {
                setEditingService(null);
                setServiceModalOpen(true);
              }}
            >
              <Server size={13} />
              <Plus size={12} />
              Add service
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIncidentModalOpen(true)}
            >
              <AlertTriangle size={13} />
              Report incident
            </button>
          </div>
        </header>

        <main className="workspace-content">
          {bannerError && <div className="alert-error">{bannerError}</div>}

          {!initialLoaded && loading ? (
            <div className="panel" aria-label="Loading dashboard">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : (
            <>
              <StatusBanner summary={summary} lastSyncedAt={lastSyncedAt} />

              <KpiCards summary={summary} />

              {(activeTab === 'overview' || activeTab === 'services') && (
                <ServiceGrid
                  services={services}
                  filters={serviceFilters}
                  onFilterChange={setServiceFilters}
                  onEdit={(svc) => {
                    setEditingService(svc);
                    setServiceModalOpen(true);
                  }}
                  onDelete={requestDeleteService}
                  onPing={handlePingService}
                  pingingId={pingingId}
                />
              )}

              {(activeTab === 'overview' || activeTab === 'incidents') && (
                <IncidentList
                  incidents={incidents}
                  filters={incidentFilters}
                  onFilterChange={setIncidentFilters}
                  onSelectIncident={setSelectedIncident}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsPanel summary={summary} services={allServices} />
              )}
            </>
          )}
        </main>
      </div>

      <ServiceModal
        isOpen={serviceModalOpen}
        initialService={editingService}
        onClose={() => {
          setServiceModalOpen(false);
          setEditingService(null);
        }}
        onSave={handleSaveService}
      />

      <IncidentModal
        isOpen={incidentModalOpen}
        services={allServices}
        onClose={() => setIncidentModalOpen(false)}
        onCreate={handleCreateIncident}
      />

      <IncidentDetailDrawer
        key={selectedIncident?._id || 'none'}
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onAddUpdate={handleAddIncidentUpdate}
        onDelete={requestDeleteIncident}
      />

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.type === 'error' ? (
            <AlertCircle size={15} />
          ) : (
            <CheckCircle2 size={15} />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            style={{ width: 24, height: 24, marginLeft: 'auto' }}
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
