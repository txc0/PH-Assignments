import { app } from './app';
import { env } from './config/env';
import { pool } from './db';

async function start() {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Database connected at', result.rows[0].now);

    app.listen(env.port, () => {
      console.log(`Server running on port ${env.port}`);
    });
  } catch (err) {
    console.error('Failed to connect to database:', err);
    process.exit(1);
  }
}

start();