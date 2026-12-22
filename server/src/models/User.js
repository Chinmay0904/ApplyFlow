import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      // Google-only accounts have no local password.
      required: [
        function passwordRequired() {
          return this.provider !== 'google';
        },
        'Password is required',
      ],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    // How the account signs in: local (email + password), google, or both.
    provider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },
    // Google account id (the "sub" claim). Missing for local-only accounts.
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: '',
    },
    // Colour preset for the initials avatar when there is no profile photo.
    avatarColor: {
      type: String,
      enum: ['indigo', 'violet', 'emerald', 'amber', 'rose', 'sky'],
      default: 'indigo',
    },
    currency: {
      type: String,
      enum: ['INR', 'USD'],
      default: 'INR',
    },
    // IANA timezone name (for example "Asia/Kolkata"). Empty means "use the browser timezone".
    timezone: {
      type: String,
      trim: true,
      maxlength: 64,
      default: '',
    },
    // Every JWT carries this number. Incrementing it ends all existing sessions
    // ("Sign out everywhere").
    tokenVersion: {
      type: Number,
      default: 0,
    },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpiresAt: { type: Date, select: false, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);

export default User;
