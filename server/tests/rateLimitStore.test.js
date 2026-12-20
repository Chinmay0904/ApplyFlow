import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import MongoRateLimitStore from '../src/middleware/mongoRateLimitStore.js';

const counters = () => mongoose.connection.collection('ratelimitcounters');

describe('MongoRateLimitStore', () => {
  it('increments hits, returns a reset time and resets a key when the window ends', async () => {
    const store = new MongoRateLimitStore('test:');
    store.init({ windowMs: 60_000 });

    const first = await store.increment('127.0.0.1');
    expect(first.totalHits).toBe(1);
    expect(first.resetTime).toBeInstanceOf(Date);
    expect(first.resetTime.getTime()).toBeGreaterThan(Date.now());

    const second = await store.increment('127.0.0.1');
    expect(second.totalHits).toBe(2);
    expect(second.resetTime.getTime()).toBe(first.resetTime.getTime());

    // A different key has its own counter.
    const otherKey = await store.increment('10.0.0.5');
    expect(otherKey.totalHits).toBe(1);

    await store.resetKey('127.0.0.1');
    const afterReset = await store.increment('127.0.0.1');
    expect(afterReset.totalHits).toBe(1);

    // A counter whose window already ended starts again at 1.
    await counters().updateOne(
      { _id: 'test:expired' },
      { $set: { count: 5, expiresAt: new Date(Date.now() - 1000) } },
      { upsert: true }
    );
    const restarted = await store.increment('expired');
    expect(restarted.totalHits).toBe(1);
    expect(restarted.resetTime.getTime()).toBeGreaterThan(Date.now());
  });

  it('decrements, resets all keys of one prefix and keeps other prefixes separate', async () => {
    const authStore = new MongoRateLimitStore('auth:');
    const apiStore = new MongoRateLimitStore('api:');
    authStore.init({ windowMs: 60_000 });
    apiStore.init({ windowMs: 60_000 });

    await authStore.increment('127.0.0.1');
    await authStore.increment('127.0.0.1');
    await authStore.increment('127.0.0.2');
    await apiStore.increment('127.0.0.1');

    await authStore.decrement('127.0.0.1');
    expect((await authStore.increment('127.0.0.1')).totalHits).toBe(2);

    await authStore.resetAll();
    expect((await authStore.increment('127.0.0.2')).totalHits).toBe(1);
    // The api counter is untouched by resetting the auth prefix.
    expect((await apiStore.increment('127.0.0.1')).totalHits).toBe(2);
  });
});
