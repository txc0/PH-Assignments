import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string({ message: 'Name is required' }).trim().min(1, 'Name is required'),
  email: z
    .string({ message: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Invalid email address'),
  password: z
    .string({ message: 'Password is required' })
    .min(6, 'Password must be at least 6 characters'),
  role: z
    .enum(['attendee', 'organizer'], { message: 'Role must be attendee or organizer' })
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ message: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Invalid email address'),
  password: z.string({ message: 'Password is required' }).min(1, 'Password is required'),
});