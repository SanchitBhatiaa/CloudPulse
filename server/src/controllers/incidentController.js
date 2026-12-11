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

const SERVICE_STATUS_PRIORITY = {
  operational: 0,
  degraded: 1,
  partial_outage: 2,
  major_outage: 3,
};

async function reconcileServiceStatuses(serviceIds) {
  const uniqueServiceIds = [...new Set(serviceIds.map(String))];

  for (const serviceId of uniqueServiceIds) {
    const activeIncidents = await Incident.find({
      affectedServices: serviceId,
      status: { $ne: 'resolved' },
    })
      .select('severity')
      .lean();

    const status = activeIncidents.reduce((highest, incident) => {
      const candidate = SEVERITY_TO_SERVICE_STATUS[incident.severity] || 'degraded';
      return SERVICE_STATUS_PRIORITY[candidate] > SERVICE_STATUS_PRIORITY[highest]
        ? candidate
        : highest;
    }, 'operational');

    await Service.updateOne(
      { _id: serviceId, status: { $ne: status } },
      { $set: { status, lastCheckedAt: new Date() } }
    );
  }
}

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

  await reconcileServiceStatuses(validatedServiceIds);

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
  const previousServiceIds = incident.affectedServices.map(String);

  if (title !== undefined) incident.title = title;
  if (description !== undefined) incident.description = description;
  if (severity !== undefined) incident.severity = severity;
  if (affectedServices !== undefined) {
    incident.affectedServices = await verifyAffectedServicesExist(affectedServices);
  }

  await incident.save();
  await reconcileServiceStatuses([
    ...previousServiceIds,
    ...incident.affectedServices.map(String),
  ]);
  await incident.populate('affectedServices', 'name category region status');

  res.json({
    success: true,
    data: incident,
  });
});

export const addIncidentUpdate = asyncHandler(async (req, res) => {
  const { status, message, author = 'On-Call Engineer' } = req.body;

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
  await reconcileServiceStatuses(incident.affectedServices);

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
  await reconcileServiceStatuses(affectedServiceIds);

  res.json({
    success: true,
    data: { id: incident._id, deleted: true },
  });
});
