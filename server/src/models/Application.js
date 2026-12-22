import mongoose from 'mongoose';
import { APPLICATION_STATUSES, JOB_TYPES, WORK_MODES } from '../utils/constants.js';

const activityEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'status_changed', 'follow_up_updated', 'follow_up_completed', 'notes_updated', 'details_edited'],
      required: true,
    },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    fromValue: { type: mongoose.Schema.Types.Mixed },
    toValue: { type: mongoose.Schema.Types.Mixed },
    createdAt: { type: Date, default: Date.now, required: true },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name must be at most 120 characters'],
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: [120, 'Job role must be at most 120 characters'],
    },
    jobType: {
      type: String,
      required: [true, 'Job type is required'],
      enum: { values: JOB_TYPES, message: `Job type must be one of: ${JOB_TYPES.join(', ')}` },
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location must be at most 120 characters'],
      default: '',
    },
    workMode: {
      type: String,
      required: [true, 'Work mode is required'],
      enum: { values: WORK_MODES, message: `Work mode must be one of: ${WORK_MODES.join(', ')}` },
    },
    jobDescription: {
      type: String,
      trim: true,
      maxlength: [5000, 'Job description must be at most 5000 characters'],
      default: '',
    },
    sourceUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Source URL must be at most 500 characters'],
      default: '',
      validate: {
        validator(value) {
          if (!value) return true;
          try {
            const url = new URL(value);
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Source URL must be a valid http(s) URL',
      },
    },
    salary: {
      type: String,
      trim: true,
      maxlength: [100, 'Salary must be at most 100 characters'],
      default: '',
    },
    // Optional structured pay details. Old records keep only the salary text.
    salaryCurrency: {
      type: String,
      enum: ['', 'INR', 'USD', 'EUR', 'GBP'],
      default: '',
    },
    salaryPeriod: {
      type: String,
      enum: ['', 'per month', 'per year', 'LPA'],
      default: '',
    },
    applicationDate: {
      type: Date,
      required: [true, 'Application date is required'],
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
      },
      default: 'Applied',
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    // Optional 24-hour time (HH:mm) for the follow-up date, e.g. an interview time.
    followUpTime: {
      type: String,
      default: null,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Follow-up time must be in HH:mm format'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [5000, 'Notes must be at most 5000 characters'],
      default: '',
    },
    // Optional for backward compatibility with applications created before activity tracking.
    activityLog: { type: [activityEntrySchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.user;
        return ret;
      },
    },
  }
);

// Useful query indexes for the list, filter and follow-up screens.
applicationSchema.index({ user: 1, createdAt: -1 });
applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, followUpDate: 1 });
applicationSchema.index({ user: 1, applicationDate: -1 });

const Application = mongoose.model('Application', applicationSchema);

export default Application;
