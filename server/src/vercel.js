import { createApp } from './app.js';
import { connectDb } from './config/db.js';

const app = createApp();
let databaseConnection;

function ensureDatabaseConnection() {
  if (!databaseConnection) {
    databaseConnection = connectDb().catch((error) => {
      // Permit a later request to retry when the initial connection fails.
      databaseConnection = undefined;
      throw error;
    });
  }
  return databaseConnection;
}

// Vercel invokes this handler instead of starting a long-lived HTTP listener.
// The connection promise is shared by requests handled by the same warm instance.
export default async function handler(req, res) {
  try {
    await ensureDatabaseConnection();
    return app(req, res);
  } catch (error) {
    console.error(`Could not connect to MongoDB: ${error.message}`);
    return res.status(503).json({ message: 'Database is temporarily unavailable' });
  }
}
