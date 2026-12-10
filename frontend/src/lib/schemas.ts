import { z } from 'zod';

const RESERVED_ALIASES = new Set([
  'api',
  'auth',
  'healthz',
  'readyz',
  'metrics',
  'admin',
  'static',
  'robots.txt',
  'favicon.ico',
  'v1',
  'urls',
]);

export const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export const createUrlFormSchema = z.object({
  original_url: z
    .string()
    .trim()
    .min(1, 'Enter a destination URL')
    .max(2048, 'URL must be at most 2048 characters')
    .refine((val) => !/[\r\n\t\s]/.test(val), {
      message: 'URL must not contain spaces',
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
      { message: 'Enter a valid http:// or https:// URL' }
    ),
  custom_alias: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^[a-zA-Z0-9_-]{3,32}$/.test(val),
      "Alias must be 3–32 characters using letters, numbers, '-' or '_'"
    )
    .refine((val) => val === '' || !RESERVED_ALIASES.has(val.toLowerCase()), {
      message: 'This alias is reserved',
    }),
  expires_at: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const d = new Date(val);
        return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
      },
      { message: 'Expiration must be a valid future date' }
    ),
});

export const shortCodeLookupSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{3,32}$/, 'Enter a valid short code (3–32 chars)');
