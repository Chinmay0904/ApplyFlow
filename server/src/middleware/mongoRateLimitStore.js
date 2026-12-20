import mongoose from 'mongoose';

const COLLECTION_NAME = 'ratelimitcounters';

/**
 * Rate-limit store backed by MongoDB.
 *
 * Counters live in a MongoDB collection with a TTL index, so limits:
 * - are shared by every server process / instance that uses the same database,
 * - survive a server restart inside the same time window.
 */
export default class MongoRateLimitStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.windowMs = 15 * 60 * 1000;
    this.indexRequested = false;
  }

  init(options) {
    if (options?.windowMs) this.windowMs = options.windowMs;
    this.ensureIndex();
  }

  collection() {
    return mongoose.connection.collection(COLLECTION_NAME);
  }

  async ensureIndex() {
    if (this.indexRequested) return;
    this.indexRequested = true;
    try {
      // MongoDB removes expired counters automatically (TTL index).
      await this.collection().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    } catch {
      // Retry on the next init if the database was not ready yet.
      this.indexRequested = false;
    }
  }

  async increment(key) {
    const now = Date.now();
    const fullKey = `${this.prefix}${key}`;
    // Drop a counter whose window already ended (the TTL monitor can be up to ~60s late).
    await this.collection().deleteOne({ _id: fullKey, expiresAt: { $lte: new Date(now) } });

    const doc = await this.collection().findOneAndUpdate(
      { _id: fullKey },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date(now + this.windowMs) },
      },
      { upsert: true, returnDocument: 'after' }
    );

    return { totalHits: doc.count, resetTime: doc.expiresAt };
  }

  async decrement(key) {
    await this.collection().updateOne(
      { _id: `${this.prefix}${key}`, count: { $gt: 0 } },
      { $inc: { count: -1 } }
    );
  }

  async resetKey(key) {
    await this.collection().deleteOne({ _id: `${this.prefix}${key}` });
  }

  async resetAll() {
    await this.collection().deleteMany({ _id: { $regex: `^${this.prefix}` } });
  }
}
