import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z
      .string('Name is required')
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z
      .string('Email is required')
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(255, 'Email must be at most 255 characters'),
    password: z
      .string('Password is required')
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z
      .string('Email is required')
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string('Password is required')
      .min(1, 'Password is required')
      .max(128, 'Password must be at most 128 characters'),
  }),
};

export type RegisterBody = z.infer<typeof registerSchema.body>;
export type LoginBody = z.infer<typeof loginSchema.body>;
