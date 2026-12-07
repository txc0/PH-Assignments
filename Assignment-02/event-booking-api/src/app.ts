import express from 'express';
import { authRoutes } from './modules/auth/auth.route';
import globalErrorHandler  from './middleware/globalErrorHandler';
import { eventRoutes } from './modules/events/event.route';
import { bookingRoutes } from './modules/booking/booking.route';
export const app = express();

app.use(express.json());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/bookings', bookingRoutes);

app.use(globalErrorHandler);
