import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createBookingSchema } from './booking.validation';
import { bookingController } from './booking.controller';

const router = Router();

router.post('/', auth(), validate(createBookingSchema), bookingController.bookTickets);
router.get('/', auth(), bookingController.getMyBookings);
router.patch('/:id/cancel', auth(), bookingController.cancelBooking);

export const bookingRoutes = router;