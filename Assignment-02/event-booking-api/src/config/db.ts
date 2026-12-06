import { Pool } from 'pg';
import { env } from './env';

export const pool = new Pool({
  connectionString: env.databaseUrl,
});

export const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          SERIAL PRIMARY KEY,
      name        VARCHAR(100) NOT NULL,
      email       VARCHAR(255) UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        VARCHAR(20) NOT NULL DEFAULT 'attendee'
                  CHECK (role IN ('attendee', 'organizer')),
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id               SERIAL PRIMARY KEY,
      title            VARCHAR(200) NOT NULL,
      description      TEXT NOT NULL,
      category         VARCHAR(50) NOT NULL,
      date             TIMESTAMPTZ NOT NULL,
      location         VARCHAR(255) NOT NULL,
      total_seats      INT NOT NULL CHECK (total_seats > 0),
      available_seats  INT NOT NULL
                       CHECK (available_seats >= 0 AND available_seats <= total_seats),
      price            NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
      organizer_id     INT NOT NULL REFERENCES users(id),
      created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id              SERIAL PRIMARY KEY,
      event_id        INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id     INT NOT NULL REFERENCES users(id),
      tickets_booked  INT NOT NULL CHECK (tickets_booked > 0),
      total_price     NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
      status          VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                      CHECK (status IN ('confirmed', 'cancelled')),
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE OR REPLACE FUNCTION set_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  for (const table of ['users', 'events', 'bookings']) {
    await pool.query(`
      CREATE OR REPLACE TRIGGER ${table}_updated_at
      BEFORE UPDATE ON ${table}
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    `);
  }

  console.log('Database connected and tables ready');
};