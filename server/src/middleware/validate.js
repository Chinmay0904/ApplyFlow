import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

/**
 * Validate a request part (body or query) with a Zod schema.
 * Validated data is stored on req.body or req.validatedQuery.
 */
export function validate(schema, source = 'body') {
  return function validateRequest(req, _res, next) {
    try {
      const parsed = schema.parse(source === 'query' ? req.query : req.body);
      if (source === 'query') {
        req.validatedQuery = parsed;
      } else {
        req.body = parsed;
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        }));
        const first = errors[0]?.message || 'Invalid request data';
        const suffix = errors.length > 1 ? ` (+${errors.length - 1} more)` : '';
        return next(new AppError(400, `${first}${suffix}`, errors));
      }
      return next(error);
    }
  };
}
