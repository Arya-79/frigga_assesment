import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, signUp, useTestDb } from './helpers.js';

useTestDb();

const account = { name: 'Asha', email: 'Asha@Example.com', password: 'password123' };

describe('auth', () => {
  it('registers, then logs in with any letter case in the email', async () => {
    const created = await request(app).post('/api/auth/register').send(account);
    expect(created.status).toBe(201);
    expect(created.body.user.email).toBe('asha@example.com');
    expect(JSON.stringify(created.body)).not.toContain('passwordHash');

    const res = await request(app).post('/api/auth/login').send({ email: 'ASHA@example.com', password: account.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('refuses a duplicate email', async () => {
    await request(app).post('/api/auth/register').send(account);
    const res = await request(app).post('/api/auth/register').send(account);
    expect(res.status).toBe(409);
  });

  it('reports each invalid field', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: ' ', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(['email', 'name', 'password']);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await request(app).post('/api/auth/register').send(account);
    const wrong = await request(app).post('/api/auth/login').send({ email: account.email, password: 'wrong-password' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'wrong-password' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('refuses query objects in place of strings', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });

  it('protects private routes', async () => {
    expect((await request(app).get('/api/applications')).status).toBe(401);
    expect((await request(app).get('/api/applications').set('Authorization', 'Bearer junk')).status).toBe(401);
    const user = await signUp('ok@example.com');
    expect((await user.get('/api/auth/me')).body.user.email).toBe('ok@example.com');
  });

  it('answers malformed JSON with 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});
