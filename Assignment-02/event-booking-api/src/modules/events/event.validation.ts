import { z } from 'zod';

const requiredText = (field: string) =>
  z.string({ message: `${field} is required` }).trim().min(1, `${field} is required`);

export const createEventSchema = z.object({
  title: requiredText('Title'),
  description: requiredText('Description'),
  category: requiredText('Category'),
  date: z
    .string({ message: 'Date is required' })
    .refine((v) => !isNaN(Date.parse(v)), 'Date must be a valid date'),
  location: requiredText('Location'),
  total_seats: z
    .number({ message: 'total_seats must be a number' })
    .int('total_seats must be a whole number')
    .positive('total_seats must be greater than 0'),
  price: z
    .number({ message: 'price must be a number' })
    .min(0, 'price must be 0 or greater'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required to update',
  });