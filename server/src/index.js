import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDb();
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}

const server = createApp().listen(env.port, (err) => {
  if (err) {
    console.error(`Could not start the API on port ${env.port}: ${err.message}`);
    process.exit(1);
  }
  console.log(`API running at http://localhost:${env.port}`);
});

async function shutdown() {
  server.close();
  server.closeAllConnections();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
