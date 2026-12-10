import Service from '../models/Service.js';
import Incident from '../models/Incident.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../middleware/asyncHandler.js';

const PICKABLE_SERVICE_FIELDS = [
  'name',
  'category',
  'region',
  'endpointUrl',
  'status',
  'uptimePercentage',
  'latencyMs',
  'description',
];

function pickFields(source, allowedKeys) {
  const result = {};
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

export const listServices = asyncHandler(async (req, res) => {
  const { status, category, search } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { region: regex }, { description: regex }];
  }

  const services = await Service.find(filter).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    data: services,
    meta: { total: services.length },
  });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).lean();
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  const relatedIncidents = await Incident.find({ affectedServices: service._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('title severity status createdAt resolvedAt')
    .lean();

  res.json({
    success: true,
    data: {
      ...service,
      relatedIncidents,
    },
  });
});

export const createService = asyncHandler(async (req, res) => {
  const payload = pickFields(req.body, PICKABLE_SERVICE_FIELDS);
  payload.lastCheckedAt = new Date();

  const service = await Service.create(payload);

  res.status(201).json({
    success: true,
    data: service,
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const updates = pickFields(req.body, PICKABLE_SERVICE_FIELDS);
  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'No valid service fields provided for update');
  }

  updates.lastCheckedAt = new Date();

  const service = await Service.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  res.json({
    success: true,
    data: service,
  });
});

export const recordServiceCheck = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  if (req.body?.status !== undefined) {
    service.status = req.body.status;
  }
  if (req.body?.latencyMs !== undefined) {
    service.latencyMs = req.body.latencyMs;
  }
  service.lastCheckedAt = new Date();
  await service.save();

  res.json({
    success: true,
    data: service,
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  const soleDependencyIncident = await Incident.findOne({
    affectedServices: { $size: 1, $all: [service._id] },
    status: { $ne: 'resolved' },
  }).select('title');

  if (soleDependencyIncident) {
    throw new ApiError(
      409,
      `Cannot delete service while it is the sole affected service on active incident "${soleDependencyIncident.title}". Resolve or delete the incident first.`
    );
  }

  await Incident.updateMany(
    { affectedServices: service._id },
    { $pull: { affectedServices: service._id } }
  );
  // Remove any resolved incidents left with zero affected services
  await Incident.deleteMany({ affectedServices: { $size: 0 } });
  await service.deleteOne();

  res.json({
    success: true,
    data: { id: service._id, deleted: true },
  });
});
