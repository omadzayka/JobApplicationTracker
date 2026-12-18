// Entry point: creates the tables if needed, then starts listening.
import config from './config.js';
import { createApp } from './app.js';
import { migrate } from './db/migrate.js';

async function start() {
  try {
    await migrate();
  } catch (err) {
    console.error('❌ Could not connect to the database:', err.message);
    console.error('   Is PostgreSQL running? Try `docker compose up -d` and check DATABASE_URL in server/.env');
    process.exit(1);
  }

  const app = createApp();
  app.listen(config.port, (err) => {
    if (err) {
      console.error(`❌ Could not start on port ${config.port}: ${err.message}`);
      console.error('   Is the app already running in another terminal? Close it and try again.');
      process.exit(1);
    }
    console.log(`🚀 API running on http://localhost:${config.port}`);
  });
}

start();