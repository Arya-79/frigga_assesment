import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from './env.js';

let localServer = null;

// mongod writes its process id to mongod.lock and empties the file on exit.
function assertNotRunning() {
  const lockFile = path.join(env.localDbPath, 'mongod.lock');
  const pid = fs.existsSync(lockFile) ? Number(fs.readFileSync(lockFile, 'utf8')) : 0;
  if (!pid) return;
  try {
    process.kill(pid, 0); // signal 0 only checks that the process exists
  } catch {
    return; // left over from a crash
  }
  throw new Error('the local database is already in use. Stop "npm run dev" first.');
}

// With no MONGODB_URI, run a real mongod locally so that the project works
// without installing MongoDB. The files in localDbPath survive restarts.
async function startLocalMongo() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  assertNotRunning();
  fs.mkdirSync(env.localDbPath, { recursive: true });
  console.log('No MONGODB_URI set: starting a local MongoDB (first run downloads it)...');
  localServer = await MongoMemoryServer.create({
    instance: { dbPath: env.localDbPath, storageEngine: 'wiredTiger', dbName: 'placement-tracker' },
  });
  return localServer.getUri('placement-tracker');
}

export async function connectDb() {
  if (!env.mongoUri && env.isProduction) {
    throw new Error('MONGODB_URI must be set in production');
  }
  const uri = env.mongoUri || (await startLocalMongo());
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`MongoDB connected (${mongoose.connection.name})`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
  // doCleanup: false keeps the data directory on disk.
  if (localServer) await localServer.stop({ doCleanup: false });
}
