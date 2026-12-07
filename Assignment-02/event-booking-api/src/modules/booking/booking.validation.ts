import { z } from 'zod';

export const createBookingSchema = z.object({
  event_id: z
    .number({ message: 'event_id must be a number' })
    .int('event_id must be a whole number')
    .positive('event_id must be a positive number'),
  tickets_booked: z
    .number({ message: 'tickets_booked must be a number' })
    .int('tickets_booked must be a whole number')
    .positive('Must be at least 1'),
});