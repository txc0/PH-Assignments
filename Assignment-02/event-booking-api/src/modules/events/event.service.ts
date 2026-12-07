import { pool } from '../../config/db';
import { AppError } from '../../utils/appError';

type CreateEventInput = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

const createEvent = async (payload: CreateEventInput, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } = payload;

  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId]
  );

  return result.rows[0];
};

const getAllEvents = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result.rows;
  }

  const result = await pool.query('SELECT * FROM events ORDER BY created_at DESC');
  return result.rows;
};

const getEventById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*,
            json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );

  const row = result.rows[0];
  if (!row) throw new AppError(404, 'Event not found');

  // place "organizer" after organizer_id, like the spec
  const { organizer, created_at, updated_at, ...eventFields } = row;
  return { ...eventFields, organizer, created_at, updated_at };
};

const UPDATABLE_FIELDS = [
  'title', 'description', 'category', 'date', 'location', 'total_seats', 'price',
] as const;

const updateEvent = async (
  id: number,
  userId: number,
  payload: Partial<CreateEventInput>
) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. exists? → 404
    const found = await client.query(
      'SELECT * FROM events WHERE id = $1 FOR UPDATE',
      [id]
    );
    const event = found.rows[0];
    if (!event) throw new AppError(404, 'Event not found');

    // 2. owner? → 403
    if (event.organizer_id !== userId) {
      throw new AppError(403, 'You can only update your own events');
    }

    // 3. build SET from the fields that were sent
    const setParts: string[] = [];
    const values: unknown[] = [];

    for (const field of UPDATABLE_FIELDS) {
      if (payload[field] !== undefined) {
        values.push(payload[field]);
        setParts.push(`${field} = $${values.length}`);
      }
    }

    // 4. total_seats changed → recalculate available_seats
    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold: number = soldResult.rows[0].sold;
      const newAvailable = payload.total_seats - sold;

      if (newAvailable < 0) {
        throw new AppError(400, `total_seats cannot be lower than tickets already sold (${sold})`);
      }

      values.push(newAvailable);
      setParts.push(`available_seats = $${values.length}`);
    }

    // 5. update
    values.push(id);
    const updated = await client.query(
      `UPDATE events SET ${setParts.join(', ')}
       WHERE id = $${values.length}
       RETURNING *`,
      values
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

// 7. Delete Event
const deleteEvent = async (id: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. exists? → 404
    const found = await client.query(
      'SELECT * FROM events WHERE id = $1 FOR UPDATE',
      [id]
    );
    const event = found.rows[0];
    if (!event) throw new AppError(404, 'Event not found');

    // 2. owner? → 403
    if (event.organizer_id !== userId) {
      throw new AppError(403, 'You can only delete your own events');
    }

    // 3. confirmed bookings? → 400
    const confirmed = await client.query(
      `SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
      [id]
    );
    if (confirmed.rows.length > 0) {
      throw new AppError(400, 'Cannot delete an event that has confirmed bookings');
    }

    // 4. delete (cancelled bookings removed by ON DELETE CASCADE)
    await client.query('DELETE FROM events WHERE id = $1', [id]);

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};