import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

export const app = createApp();

// Each test file gets its own throwaway database, never the development one.
export function useTestDb() {
  let mongo;
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('test'));
    await User.init(); // wait for the unique email index
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });
}

export async function signUp(email = 'asha@example.com') {
  const res = await request(app).post('/api/auth/register').send({ name: 'Asha', email, password: 'password123' });
  const call = (method) => (url) => request(app)[method](url).set('Authorization', `Bearer ${res.body.token}`);
  return { get: call('get'), post: call('post'), patch: call('patch'), delete: call('delete') };
}
