import { app } from './app';
import { env } from './config/env';
import { initDB } from './config/db';

async function start() {
  try {
    await initDB();

    app.listen(env.port, () => {
      console.log(`Server running on port ${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();