/**
 * Fallback configuration for the isolated test run.
 * Imported by tests/setup.js BEFORE env.js is loaded.
 * Values are only set when they are not already present in the environment.
 */
const databaseName = 'applyflow_test';
const baseUri = process.env.MONGODB_URI_TEST || process.env.MONGODB_URI;

function withTestDatabase(uri) {
  try {
    const parsed = new URL(uri);
    parsed.pathname = `/${databaseName}`;
    return parsed.toString();
  } catch {
    return `mongodb://127.0.0.1:27017/${databaseName}`;
  }
}

process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-applyflow-1234567890';
process.env.JWT_EXPIRES_IN = '7d';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.MONGODB_URI = baseUri
  ? withTestDatabase(baseUri)
  : `mongodb://127.0.0.1:27017/${databaseName}`;
