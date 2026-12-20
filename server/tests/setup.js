// Must be imported first: sets NODE_ENV=test and a dedicated test database URI.
import '../src/config/testEnv.js';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  // Make sure indexes (unique email) are ready before tests run.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init())
  );
});

beforeEach(async () => {
  const collections = mongoose.connection.db.collections();
  for (const collection of await collections) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});
