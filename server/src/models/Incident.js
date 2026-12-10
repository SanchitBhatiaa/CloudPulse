import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved'];

const incidentUpdateSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: [true, 'Update status is required'],
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Invalid incident status',
      },
    },
    message: {
      type: String,
      required: [true, 'Update message is required'],
      trim: true,
      minlength: [2, 'Update message must be at least 2 characters'],
      maxlength: [500, 'Update message cannot exceed 500 characters'],
    },
    author: {
      type: String,
      trim: true,
      maxlength: [60, 'Author name cannot exceed 60 characters'],
      default: 'On-Call Engineer',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Incident title must be at least 3 characters'],
      maxlength: [120, 'Incident title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [5, 'Incident description must be at least 5 characters'],
      maxlength: [1000, 'Incident description cannot exceed 1000 characters'],
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: {
        values: INCIDENT_SEVERITIES,
        message: 'Severity must be one of: ' + INCIDENT_SEVERITIES.join(', '),
      },
      default: 'medium',
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be one of: ' + INCIDENT_STATUSES.join(', '),
      },
      default: 'investigating',
    },
    affectedServices: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Service',
        },
      ],
      validate: {
        validator(services) {
          return Array.isArray(services) && services.length > 0;
        },
        message: 'At least one affected service must be selected',
      },
    },
    updates: {
      type: [incidentUpdateSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

incidentSchema.virtual('durationMinutes').get(function getDurationMinutes() {
  const end = this.resolvedAt ? new Date(this.resolvedAt) : new Date();
  const start = this.createdAt ? new Date(this.createdAt) : end;
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
});

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

const Incident = mongoose.model('Incident', incidentSchema);

export default Incident;
