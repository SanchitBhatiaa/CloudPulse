import {
  Activity,
  AlertTriangle,
  BarChart3,
  LayoutGrid,
  Moon,
  Server,
  Sun,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'services', label: 'Services', icon: Server },
  { id: 'incidents', label: 'Incidents', icon: AlertTriangle },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export default function Sidebar({
  activeTab,
  onTabChange,
  activeIncidentsCount = 0,
  apiConnected = true,
  theme,
  onToggleTheme,
}) {
  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <div>
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <Activity size={16} strokeWidth={2.2} />
          </div>
          <div>
            <p className="brand-name">CloudPulse</p>
            <p className="brand-env">Production Console</p>
          </div>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => onTabChange(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={15} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'incidents' && activeIncidentsCount > 0 && (
                  <span className="nav-badge">{activeIncidentsCount}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="nav-item"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
        >
          <span className="nav-item-left">
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
          </span>
        </button>

        <div className="connection-row">
          <span>API status</span>
          <span className="connection-status">
            <span className={`dot ${apiConnected ? 'dot-success' : 'dot-danger'}`} />
            {apiConnected ? 'Connected' : 'Offline'}
          </span>
        </div>
      </div>
    </aside>
  );
}
