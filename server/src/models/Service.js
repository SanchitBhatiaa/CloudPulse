import mongoose from 'mongoose';

export const SERVICE_STATUSES = [
  'operational',
  'degraded',
  'partial_outage',
  'major_outage',
  'maintenance',
];

export const SERVICE_CATEGORIES = [
  'Compute',
  'Storage',
  'Networking',
  'Database',
  'Authentication',
  'API',
];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: SERVICE_CATEGORIES,
        message: 'Category must be one of: ' + SERVICE_CATEGORIES.join(', '),
      },
      default: 'API',
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      trim: true,
      maxlength: [40, 'Region cannot exceed 40 characters'],
      default: 'us-east-1',
    },
    endpointUrl: {
      type: String,
      required: [true, 'Endpoint URL is required'],
      trim: true,
      validate: {
        validator(value) {
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Endpoint URL must be a valid http:// or https:// URL',
      },
    },
    status: {
      type: String,
      enum: {
        values: SERVICE_STATUSES,
        message: 'Invalid service status',
      },
      default: 'operational',
    },
    uptimePercentage: {
      type: Number,
      min: [0, 'Uptime percentage cannot be below 0'],
      max: [100, 'Uptime percentage cannot exceed 100'],
      default: 99.95,
    },
    latencyMs: {
      type: Number,
      min: [0, 'Latency cannot be negative'],
      max: [60000, 'Latency cannot exceed 60000 ms'],
      default: 45,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    lastCheckedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
serviceSchema.index({ status: 1, category: 1 });

const Service = mongoose.model('Service', serviceSchema);

export default Service;
