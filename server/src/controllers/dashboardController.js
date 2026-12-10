import Service from '../models/Service.js';
import Incident from '../models/Incident.js';
import asyncHandler from '../middleware/asyncHandler.js';

const STATUS_PRIORITY = [
  'major_outage',
  'partial_outage',
  'degraded',
  'maintenance',
  'operational',
];

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const [services, incidents] = await Promise.all([
    Service.find().select('status uptimePercentage latencyMs category').lean(),
    Incident.find().select('status severity createdAt resolvedAt').lean(),
  ]);

  const totalServices = services.length;
  const serviceStatusCounts = {
    operational: 0,
    degraded: 0,
    partial_outage: 0,
    major_outage: 0,
    maintenance: 0,
  };

  let uptimeSum = 0;
  let latencySum = 0;

  for (const svc of services) {
    if (Object.prototype.hasOwnProperty.call(serviceStatusCounts, svc.status)) {
      serviceStatusCounts[svc.status] += 1;
    }
    uptimeSum += Number(svc.uptimePercentage ?? 100);
    latencySum += Number(svc.latencyMs ?? 0);
  }

  let overallStatus = 'operational';
  for (const candidate of STATUS_PRIORITY) {
    if (serviceStatusCounts[candidate] > 0) {
      overallStatus = candidate;
      break;
    }
  }

  const activeIncidents = incidents.filter((inc) => inc.status !== 'resolved');
  const resolvedIncidents = incidents.filter((inc) => inc.status === 'resolved');

  const severityBreakdown = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };
  const incidentStatusBreakdown = {
    investigating: 0,
    identified: 0,
    monitoring: 0,
    resolved: 0,
  };

  for (const inc of incidents) {
    if (Object.prototype.hasOwnProperty.call(severityBreakdown, inc.severity)) {
      severityBreakdown[inc.severity] += 1;
    }
    if (Object.prototype.hasOwnProperty.call(incidentStatusBreakdown, inc.status)) {
      incidentStatusBreakdown[inc.status] += 1;
    }
  }

  let totalResolutionMinutes = 0;
  let resolvedWithDuration = 0;
  for (const inc of resolvedIncidents) {
    if (inc.resolvedAt && inc.createdAt) {
      const diffMs = Math.max(0, new Date(inc.resolvedAt) - new Date(inc.createdAt));
      totalResolutionMinutes += diffMs / 60000;
      resolvedWithDuration += 1;
    }
  }

  res.json({
    success: true,
    data: {
      overallStatus,
      totalServices,
      serviceStatusCounts,
      averageUptime:
        totalServices > 0 ? Number((uptimeSum / totalServices).toFixed(2)) : 100,
      averageLatencyMs:
        totalServices > 0 ? Math.round(latencySum / totalServices) : 0,
      totalIncidents: incidents.length,
      activeIncidentsCount: activeIncidents.length,
      resolvedIncidentsCount: resolvedIncidents.length,
      criticalActiveCount: activeIncidents.filter((i) => i.severity === 'critical').length,
      mttrMinutes:
        resolvedWithDuration > 0
          ? Math.round(totalResolutionMinutes / resolvedWithDuration)
          : 0,
      severityBreakdown,
      incidentStatusBreakdown,
    },
  });
});
