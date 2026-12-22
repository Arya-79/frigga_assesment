import { beforeEach, describe, expect, it } from 'vitest';
import { signUp, useTestDb } from './helpers.js';

useTestDb();

const URL = '/api/applications';
const DAY = 24 * 60 * 60 * 1000;
const dateOnly = (offset) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

let user;
beforeEach(async () => {
  user = await signUp();
});

const add = async (body = {}) =>
  (await user.post(URL).send({ company: 'Acme', role: 'SDE', ...body })).body.application;
const move = (id, status) => user.patch(`${URL}/${id}/status`).send({ status });

describe('creating and editing', () => {
  it('creates an application in the saved state', async () => {
    const created = await add({ deadline: '2027-01-10', ctcLpa: 12.5 });
    expect(created).toMatchObject({ company: 'Acme', status: 'saved', ctcLpa: 12.5 });
    expect(created.history).toHaveLength(1);
  });

  it('validates input', async () => {
    const res = await user.post(URL).send({ company: '', ctcLpa: -1, deadline: '2027-02-31', jobUrl: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(['company', 'ctcLpa', 'deadline', 'jobUrl', 'role']);
  });

  it('ignores fields that the client must not set', async () => {
    const created = await add({ status: 'offer', history: [] });
    expect(created.status).toBe('saved');
    await user.patch(`${URL}/${created._id}`).send({ status: 'accepted', role: 'SDE II' });
    const { application } = (await user.get(`${URL}/${created._id}`)).body;
    expect(application).toMatchObject({ status: 'saved', role: 'SDE II' });
  });

  it('clears an optional field and keeps the fields that were not sent', async () => {
    const created = await add({ ctcLpa: 10, source: 'referral' });
    const res = await user.patch(`${URL}/${created._id}`).send({ ctcLpa: '' });
    expect(res.body.application).toMatchObject({ ctcLpa: null, source: 'referral' });
  });

  it('deletes', async () => {
    const { _id } = await add();
    expect((await user.delete(`${URL}/${_id}`)).status).toBe(204);
    expect((await user.get(`${URL}/${_id}`)).status).toBe(404);
  });

  it('returns 404 for an id that is not an ObjectId', async () => {
    expect((await user.get(`${URL}/not-an-id`)).status).toBe(404);
  });
});

describe('ownership', () => {
  it("hides one user's applications from another", async () => {
    const { _id } = await add();
    const other = await signUp('other@example.com');
    expect((await other.get(URL)).body.applications).toEqual([]);
    expect((await other.get(`${URL}/${_id}`)).status).toBe(404);
    expect((await other.patch(`${URL}/${_id}`).send({ role: 'x' })).status).toBe(404);
    expect((await other.delete(`${URL}/${_id}`)).status).toBe(404);
  });
});

describe('status pipeline', () => {
  it('follows allowed moves and records history', async () => {
    const { _id } = await add();
    for (const status of ['applied', 'assessment', 'interview', 'offer', 'accepted']) {
      expect((await move(_id, status)).status).toBe(200);
    }
    const { application } = (await user.get(`${URL}/${_id}`)).body;
    expect(application.history.map((h) => h.status)).toEqual(['saved', 'applied', 'assessment', 'interview', 'offer', 'accepted']);
    expect(application.nextStatuses).toEqual([]);
  });

  it('blocks skipped steps and leaving a final state', async () => {
    const { _id } = await add();
    expect((await move(_id, 'offer')).status).toBe(409);
    await move(_id, 'withdrawn');
    expect((await move(_id, 'applied')).status).toBe(409);
    expect((await move(_id, 'nonsense')).status).toBe(400);
  });
});

describe('rounds', () => {
  const round = { title: 'Technical', scheduledAt: new Date(Date.now() + DAY).toISOString() };

  it('adds, updates and removes a round', async () => {
    const { _id } = await add();
    const added = await user.post(`${URL}/${_id}/rounds`).send(round);
    expect(added.status).toBe(201);
    const roundId = added.body.application.rounds[0]._id;

    const updated = await user.patch(`${URL}/${_id}/rounds/${roundId}`).send({ result: 'cleared' });
    expect(updated.body.application.rounds[0]).toMatchObject({ title: 'Technical', result: 'cleared' });

    const removed = await user.delete(`${URL}/${_id}/rounds/${roundId}`);
    expect(removed.body.application.rounds).toEqual([]);
    expect((await user.delete(`${URL}/${_id}/rounds/${roundId}`)).status).toBe(404);
  });

  it('does not add rounds to a closed application', async () => {
    const { _id } = await add();
    await move(_id, 'withdrawn');
    expect((await user.post(`${URL}/${_id}/rounds`).send(round)).status).toBe(409);
  });
});

describe('search, sort and stats', () => {
  it('filters by status and text, treating regex characters literally', async () => {
    const first = await add({ company: 'C++ Corp' });
    await add({ company: 'Zeta', role: 'Analyst' });
    await move(first._id, 'applied');

    const names = async (query) => (await user.get(`${URL}?${query}`)).body.applications.map((a) => a.company);
    expect(await names('status=applied')).toEqual(['C++ Corp']);
    expect(await names('q=c%2B%2B')).toEqual(['C++ Corp']);
    expect(await names('q=analyst')).toEqual(['Zeta']);
    expect(await names('q=.*')).toEqual([]);
    expect((await user.get(`${URL}?status=bad`)).status).toBe(400);
  });

  it('sorts by deadline with undated applications last', async () => {
    await add({ company: 'None' });
    await add({ company: 'Later', deadline: dateOnly(9) });
    await add({ company: 'Sooner', deadline: dateOnly(1) });
    const res = await user.get(`${URL}?sort=deadline`);
    expect(res.body.applications.map((a) => a.company)).toEqual(['Sooner', 'Later', 'None']);
  });

  it('summarises status counts, deadlines and rounds', async () => {
    await add({ company: 'Today', deadline: dateOnly(0) });
    await add({ company: 'Past', deadline: dateOnly(-1) });
    await add({ company: 'Far', deadline: dateOnly(20) });
    const active = await add({ company: 'Active' });
    await move(active._id, 'applied');
    for (const [title, offset] of [['Old', -1], ['Next', 1]]) {
      await user.post(`${URL}/${active._id}/rounds`).send({ title, scheduledAt: new Date(Date.now() + offset * DAY).toISOString() });
    }

    const { body } = await user.get(`${URL}/stats`);
    expect(body.total).toBe(4);
    expect(body.byStatus).toMatchObject({ saved: 3, applied: 1, offer: 0 });
    expect(body.upcomingDeadlines.map((d) => d.company)).toEqual(['Today']);
    expect(body.upcomingRounds.map((r) => r.title)).toEqual(['Next']);
  });
});
