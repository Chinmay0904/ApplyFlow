import { z } from 'zod';

const urlField = z
  .string({ required_error: 'URL is required' })
  .trim()
  .min(1, 'URL is required')
  .max(500, 'URL must be at most 500 characters')
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must be a valid http(s) link' }
  );

const labelField = z
  .string({ required_error: 'Label is required' })
  .trim()
  .min(1, 'Label is required')
  .max(80, 'Label must be at most 80 characters');

const tagField = z.string().trim().max(60, 'Tag must be at most 60 characters').optional();

export const createResourceSchema = z.object({
  kind: z.enum(['resume', 'link'], {
    errorMap: () => ({ message: 'Kind must be resume or link' }),
  }),
  label: labelField,
  url: urlField,
  tag: tagField,
});

export const updateResourceSchema = z
  .object({
    label: labelField.optional(),
    url: urlField.optional(),
    tag: tagField,
  })
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided to update',
  });
