import { z } from 'zod';
import {
  MAX_ALIAS_LENGTH,
  MAX_URL_LENGTH,
  MIN_ALIAS_LENGTH,
  RESERVED_ALIASES,
  SHORT_CODE_PATTERN,
} from '../service/validation';

const httpUrlSchema = z
  .string('original_url is required')
  .trim()
  .min(1, 'URL is required')
  .max(MAX_URL_LENGTH, `URL must be at most ${MAX_URL_LENGTH} characters`)
  .refine((val) => !/[\r\n\t\s]/.test(val), {
    message: 'URL must not contain whitespace',
  })
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return (
          (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
          Boolean(parsed.host)
        );
      } catch {
        return false;
      }
    },
    { message: 'The provided URL must be a valid http or https URL' }
  );

const customAliasSchema = z
  .string()
  .trim()
  .min(
    MIN_ALIAS_LENGTH,
    `Custom alias must be ${MIN_ALIAS_LENGTH} to ${MAX_ALIAS_LENGTH} characters`
  )
  .max(
    MAX_ALIAS_LENGTH,
    `Custom alias must be ${MIN_ALIAS_LENGTH} to ${MAX_ALIAS_LENGTH} characters`
  )
  .regex(
    SHORT_CODE_PATTERN,
    "Custom alias must only contain letters, digits, '-' or '_'"
  )
  .refine((val) => !RESERVED_ALIASES.has(val.toLowerCase()), {
    message: 'The requested custom alias is reserved',
  });

const expiresAtSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      const date = new Date(val);
      return !Number.isNaN(date.getTime());
    },
    { message: 'Invalid expiration timestamp' }
  )
  .refine(
    (val) => new Date(val).getTime() > Date.now(),
    { message: 'Expiration timestamp must be in the future' }
  );

export const createUrlSchema = {
  body: z.object({
    original_url: httpUrlSchema,
    custom_alias: z
      .union([customAliasSchema, z.literal('')])
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
    expires_at: z
      .union([expiresAtSchema, z.literal(''), z.null()])
      .optional()
      .transform((val) => (val === '' || val === undefined ? null : val)),
  }),
};

export const shortCodeParamSchema = {
  params: z.object({
    code: z
      .string()
      .regex(SHORT_CODE_PATTERN, 'Invalid short code characters or length'),
  }),
};

export const listUrlsQuerySchema = {
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
    q: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  }),
};

export type CreateUrlBody = z.infer<typeof createUrlSchema.body>;
export type ShortCodeParams = z.infer<typeof shortCodeParamSchema.params>;
export type ListUrlsQuery = z.infer<typeof listUrlsQuerySchema.query>;
