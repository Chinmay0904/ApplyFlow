import rateLimit from 'express-rate-limit';
import { isTest } from '../config/env.js';

const rateLimitResponse = (message) => (req, res) => {
  res.status(429).json({ success: false, message });
};

/**
 * General API limiter. Generous, protects against accidental abuse.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTest,
  handler: rateLimitResponse('Too many requests. Please try again later.'),
});

/**
 * Stricter limiter for login and registration to slow down password guessing.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTest,
  handler: rateLimitResponse('Too many login or registration attempts. Please try again later.'),
});
