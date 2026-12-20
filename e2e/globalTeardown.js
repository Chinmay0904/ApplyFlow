/**
 * Drops the dedicated end-to-end test database after the test run.
 * The normal development database (applyflow) is never touched.
 */
module.exports = async function globalTeardown() {
  const mongoose = (await import('mongoose')).default;
  const uri = process.env.E2E_MONGODB_URI || 'mongodb://127.0.0.1:27017/applyflow_e2e';
  const connection = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
  await connection.dropDatabase();
  await connection.close();
};
