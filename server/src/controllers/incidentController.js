import mongoose from 'mongoose';
import Incident, { INCIDENT_STATUSES } from '../models/Incident.js';
import Service from '../models/Service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../middleware/asyncHandler.js';

const SEVERITY_TO_SERVICE_STATUS = {
  critical: 'major_outage',
  high: 'partial_outage',
  medium: 'degraded',
  low: 'degraded',
};

async function verifyAffectedServicesExist(serviceIds) {
  if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
    throw new ApiError(400, 'At least one affected service must be selected');
  }

  const uniqueIds = [...new Set(serviceIds.map(String))];
  for (const id of uniqueIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, `Invalid service ID: ${id}`);
    }
  }

  const count = await Service.countDocuments({ _id: { $in: uniqueIds } });
  if (count !== uniqueIds.length) {
    throw new ApiError(400, 'One or more selected affected services do not exist');
  }

  return uniqueIds;
}

async function restoreOperationalStatusIfClear(serviceIds) {
  for (const serviceId of serviceIds) {
    const remainingActive = await Incident.exists({
      affectedServices: serviceId,
      status: { $ne: 'resolved' },
    });
    if (!remainingActive) {
      await Service.findByIdAndUpdate(serviceId, {
        status: 'operational',
        lastCheckedAt: new Date(),
      });
    }
  }
}

export const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, serviceId, search } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    if (status === 'active') {
      filter.status = { $ne: 'resolved' };
    } else {
      filter.status = status;
    }
  }
  if (severity && severity !== 'all') {
    filter.severity = severity;
  }
  if (serviceId) {
    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      throw new ApiError(400, 'Invalid serviceId filter');
    }
    filter.affectedServices = serviceId;
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const incidents = await Incident.find(filter)
    .populate('affectedServices', 'name category region status')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: incidents,
    meta: { total: incidents.length },
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id).populate(
    'affectedServices',
    'name category region status endpointUrl'
  );

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  res.json({
    success: true,
    data: incident,
  });
});

export const createIncident = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    severity = 'medium',
    status = 'investigating',
    affectedServices,
    author = 'On-Call Engineer',
    initialMessage,
    syncServiceStatus = true,
  } = req.body;

  const validatedServiceIds = await verifyAffectedServicesExist(affectedServices);
  const now = new Date();

  const incident = await Incident.create({
    title,
    description,
    severity,
    status,
    affectedServices: validatedServiceIds,
    resolvedAt: status === 'resolved' ? now : null,
    updates: [
      {
        status,
        message: (initialMessage && initialMessage.trim()) || description || 'Incident opened.',
        author,
        createdAt: now,
      },
    ],
  });

  if (syncServiceStatus && status !== 'resolved') {
    const mappedStatus = SEVERITY_TO_SERVICE_STATUS[severity] || 'degraded';
    await Service.updateMany(
      { _id: { $in: validatedServiceIds } },
      { status: mappedStatus, lastCheckedAt: now }
    );
  }

  const populated = await incident.populate(
    'affectedServices',
    'name category region status'
  );

  res.status(201).json({
    success: true,
    data: populated,
  });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const { title, description, severity, affectedServices } = req.body;

  if (title !== undefined) incident.title = title;
  if (description !== undefined) incident.description = description;
  if (severity !== undefined) incident.severity = severity;
  if (affectedServices !== undefined) {
    incident.affectedServices = await verifyAffectedServicesExist(affectedServices);
  }

  await incident.save();
  await incident.populate('affectedServices', 'name category region status');

  res.json({
    success: true,
    data: incident,
  });
});

export const addIncidentUpdate = asyncHandler(async (req, res) => {
  const { status, message, author = 'On-Call Engineer', syncServiceStatus = true } = req.body;

  if (!status || !INCIDENT_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Status must be one of: ${INCIDENT_STATUSES.join(', ')}`
    );
  }

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const now = new Date();
  incident.updates.push({
    status,
    message,
    author,
    createdAt: now,
  });
  incident.status = status;

  if (status === 'resolved') {
    incident.resolvedAt = incident.resolvedAt || now;
  } else {
    incident.resolvedAt = null;
  }

  await incident.save();

  if (syncServiceStatus) {
    if (status === 'resolved') {
      await restoreOperationalStatusIfClear(incident.affectedServices);
    } else {
      const mappedStatus = SEVERITY_TO_SERVICE_STATUS[incident.severity] || 'degraded';
      await Service.updateMany(
        { _id: { $in: incident.affectedServices } },
        { status: mappedStatus, lastCheckedAt: now }
      );
    }
  }

  await incident.populate('affectedServices', 'name category region status');

  res.json({
    success: true,
    data: incident,
  });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const affectedServiceIds = [...incident.affectedServices];
  await incident.deleteOne();
  await restoreOperationalStatusIfClear(affectedServiceIds);

  res.json({
    success: true,
    data: { id: incident._id, deleted: true },
  });
});
