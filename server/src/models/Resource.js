import mongoose from 'mongoose';

const RESOURCE_KINDS = ['resume', 'link'];

const resourceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    kind: {
      type: String,
      required: true,
      enum: { values: RESOURCE_KINDS, message: 'Resource kind must be resume or link' },
    },
    label: {
      type: String,
      required: [true, 'Label is required'],
      trim: true,
      maxlength: [80, 'Label must be at most 80 characters'],
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      maxlength: [500, 'URL must be at most 500 characters'],
      validate: {
        validator(value) {
          try {
            const url = new URL(value);
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'URL must be a valid http(s) link',
      },
    },
    // Target role for resumes, or link type (Portfolio, GitHub, etc.) for quick links.
    tag: {
      type: String,
      trim: true,
      maxlength: [60, 'Tag must be at most 60 characters'],
      default: '',
    },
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

resourceSchema.index({ user: 1, kind: 1, createdAt: -1 });

const Resource = mongoose.model('Resource', resourceSchema);

export default Resource;
