import type { Request, Response } from 'express';
import { bookingService } from './booking.service';
import { sendResponse } from '../../utils/sendResponse';
import { parseId } from '../../utils/parseId';

const bookTickets = async (req: Request, res: Response) => {
  const booking = await bookingService.bookTickets(req.user!.id, req.body);
  sendResponse(res, 201, 'Tickets booked successfully', booking);
};

const getMyBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getMyBookings(req.user!.id);
  sendResponse(res, 200, 'Bookings retrieved successfully', bookings);
};

const cancelBooking = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const booking = await bookingService.cancelBooking(id, req.user!.id);
  sendResponse(res, 200, 'Booking cancelled successfully', booking);
};

export const bookingController = { bookTickets, getMyBookings, cancelBooking };