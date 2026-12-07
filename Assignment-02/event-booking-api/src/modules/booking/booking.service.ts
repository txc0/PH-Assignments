import { pool } from '../../config/db';
import { AppError } from '../../utils/appError';

type CreateBookingInput = {
  event_id: number;
  tickets_booked: number;
};

const bookTickets = async (userId: number, payload: CreateBookingInput) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const found = await client.query(
      'SELECT * FROM events WHERE id = $1 FOR UPDATE',
      [event_id]
    );
    const event = found.rows[0];
    if (!event) throw new AppError(404, 'Event not found');

    if (event.organizer_id === userId) {
      throw new AppError(403, 'Organizers cannot book their own events');
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, 'Cannot book an event that has already passed');
    }

    if (event.available_seats < tickets_booked) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }
    const totalPrice = Number(event.price) * tickets_booked;

    await client.query(
      'UPDATE events SET available_seats = available_seats - $1 WHERE id = $2',
      [tickets_booked, event_id]
    );

    const booking = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [event_id, userId, tickets_booked, totalPrice]
    );

    await client.query('COMMIT');
    return booking.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const getMyBookings = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (bookingId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const found = await client.query(
      'SELECT * FROM bookings WHERE id = $1 FOR UPDATE',
      [bookingId]
    );
    const booking = found.rows[0];
    if (!booking) throw new AppError(404, 'Booking not found');

    if (booking.attendee_id !== userId) {
      throw new AppError(403, 'You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    const eventResult = await client.query(
      'SELECT date FROM events WHERE id = $1 FOR UPDATE',
      [booking.event_id]
    );
    if (new Date(eventResult.rows[0].date).getTime() <= Date.now()) {
      throw new AppError(400, 'Cannot cancel a booking after the event has started');
    }

    const updated = await client.query(
      `UPDATE bookings SET status = 'cancelled' WHERE id = $1 RETURNING *`,
      [bookingId]
    );

    await client.query(
      'UPDATE events SET available_seats = available_seats + $1 WHERE id = $2',
      [booking.tickets_booked, booking.event_id]
    );

    await client.query('COMMIT');
    return updated.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = { bookTickets, getMyBookings, cancelBooking };