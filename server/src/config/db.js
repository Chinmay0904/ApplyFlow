import mongoose from 'mongoose';

/**
 * Connect Mongoose to MongoDB.
 * Works with a local MongoDB server and with MongoDB Atlas.
 */
export async function connectDB(uri, options = {}) {
  mongoose.set('strictQuery', true);
  // Allow the connection string to set its own timeout (useful for tests).
  const hasTimeoutInUri = /serverSelectionTimeoutMS=/i.test(uri);
  await mongoose.connect(uri, {
    ...(hasTimeoutInUri ? {} : { serverSelectionTimeoutMS: 8000 }),
    ...options,
  });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

export function getDbState() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}
