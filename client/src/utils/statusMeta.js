export const SERVICE_STATUS_META = {
  operational: {
    label: 'Operational',
    tone: 'success',
    bannerTitle: 'All Systems Operational',
    bannerSubtitle: 'All monitored cloud services are responding within SLA thresholds.',
  },
  degraded: {
    label: 'Degraded Performance',
    tone: 'warning',
    bannerTitle: 'Degraded Service Performance',
    bannerSubtitle: 'One or more services are experiencing elevated latency.',
  },
  partial_outage: {
    label: 'Partial Outage',
    tone: 'orange',
    bannerTitle: 'Partial System Outage',
    bannerSubtitle: 'Engineering teams are actively mitigating impacted components.',
  },
  major_outage: {
    label: 'Major Outage',
    tone: 'danger',
    bannerTitle: 'Major System Outage',
    bannerSubtitle: 'Critical disruption detected. Follow incident timelines for live updates.',
  },
  maintenance: {
    label: 'Maintenance',
    tone: 'info',
    bannerTitle: 'Scheduled Maintenance Active',
    bannerSubtitle: 'Planned infrastructure upgrades are currently in progress.',
  },
};

export const SERVICE_CATEGORIES = [
  'API',
  'Compute',
  'Storage',
  'Database',
  'Authentication',
  'Networking',
];

export const CATEGORY_TONE = {
  API: 'indigo',
  Compute: 'violet',
  Storage: 'cyan',
  Database: 'emerald',
  Authentication: 'amber',
  Networking: 'blue',
};

export const INCIDENT_SEVERITY_META = {
  low: { label: 'Low', tone: 'info' },
  medium: { label: 'Medium', tone: 'warning' },
  high: { label: 'High', tone: 'orange' },
  critical: { label: 'Critical', tone: 'danger' },
};

export const INCIDENT_STATUS_META = {
  investigating: { label: 'Investigating', tone: 'danger' },
  identified: { label: 'Identified', tone: 'orange' },
  monitoring: { label: 'Monitoring', tone: 'warning' },
  resolved: { label: 'Resolved', tone: 'success' },
};

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  const diffSeconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';
  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '< 1m';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}
