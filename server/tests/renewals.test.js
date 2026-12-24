import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Renewal } from '../src/models/Renewal.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function dateOffsetFromTodayUtc(days) {
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return new Date(todayUtc.getTime() + days * MS_PER_DAY).toISOString().slice(0, 10);
}

async function registerUser(app, { name, email, password = 'password123' }) {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return {
    token: res.body.data.token,
    user: res.body.data.user,
  };
}

describe('Renewals API', () => {
  const app = createApp({ clientOrigin: 'http://localhost:5173', authRateLimitMax: 200 });

  beforeAll(async () => {
    await startTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  test('all /api/renewals routes reject missing or invalid token with 401', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const checks = [
      request(app).get('/api/renewals'),
      request(app).get('/api/renewals/summary'),
      request(app).post('/api/renewals').send({}),
      request(app).get(`/api/renewals/${fakeId}`),
      request(app).put(`/api/renewals/${fakeId}`).send({ name: 'Test' }),
      request(app).delete(`/api/renewals/${fakeId}`),
      request(app).patch(`/api/renewals/${fakeId}/renew`),
    ];

    for (const req of checks) {
      const missingRes = await req;
      expect(missingRes.status).toBe(401);
    }

    const invalidRes = await request(app)
      .get('/api/renewals')
      .set('Authorization', 'Bearer bad-token');
    expect(invalidRes.status).toBe(401);
  });

  test('POST /api/renewals creates record at UTC midnight and ignores user in body', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });
    const bob = await registerUser(app, { name: 'Bob', email: 'bob@example.com' });
    const expiry = dateOffsetFromTodayUtc(10);

    const res = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        user: bob.user.id,
        name: 'frigga.cloud domain',
        type: 'domain',
        vendor: 'Cloudflare',
        owner: 'Dikshant',
        cost: 1200,
        billingCycle: 'yearly',
        expiryDate: expiry,
        notes: 'Primary domain',
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      name: 'frigga.cloud domain',
      type: 'domain',
      vendor: 'Cloudflare',
      owner: 'Dikshant',
      cost: 1200,
      billingCycle: 'yearly',
      expiryDate: expiry,
      status: 'due-soon',
      notes: 'Primary domain',
    });

    const doc = await Renewal.findById(res.body.data.id);
    expect(doc.user.toString()).toBe(alice.user.id);
    expect(doc.expiryDate.toISOString()).toBe(`${expiry}T00:00:00.000Z`);
  });

  test('POST /api/renewals returns 400 with field errors on invalid data', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });

    const res = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        name: 'A',
        type: 'invalid-type',
        owner: 'X',
        cost: -50,
        billingCycle: 'weekly',
        expiryDate: '2026-02-30',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.name).toBeDefined();
    expect(res.body.error.fields.type).toBeDefined();
    expect(res.body.error.fields.owner).toBeDefined();
    expect(res.body.error.fields.cost).toBeDefined();
    expect(res.body.error.fields.billingCycle).toBeDefined();
    expect(res.body.error.fields.expiryDate).toBeDefined();
  });

  test('CRUD flow: list, get, update, delete, and invalid ID returns 400', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });

    const created = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        name: 'SSL Cert',
        type: 'ssl',
        vendor: 'DigiCert',
        owner: 'Ops Team',
        cost: 500,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(45),
      });
    const id = created.body.data.id;

    const fetched = await request(app)
      .get(`/api/renewals/${id}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.status).toBe('active');

    const badId = await request(app)
      .get('/api/renewals/not-a-valid-id')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(badId.status).toBe(400);

    const updated = await request(app)
      .put(`/api/renewals/${id}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Wildcard SSL Cert', cost: 750 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Wildcard SSL Cert');
    expect(updated.body.data.cost).toBe(750);

    const deleted = await request(app)
      .delete(`/api/renewals/${id}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(deleted.status).toBe(204);

    const afterDelete = await request(app)
      .get(`/api/renewals/${id}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(afterDelete.status).toBe(404);
  });

  test('one user cannot read, update, delete, or renew another user data', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });
    const bob = await registerUser(app, { name: 'Bob', email: 'bob@example.com' });

    const created = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        name: 'Alice Cloud',
        type: 'cloud',
        owner: 'Alice',
        cost: 2000,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(5),
      });
    const aliceId = created.body.data.id;

    const bobList = await request(app)
      .get('/api/renewals')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.data).toHaveLength(0);

    const bobGet = await request(app)
      .get(`/api/renewals/${aliceId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobGet.status).toBe(404);

    const bobPut = await request(app)
      .put(`/api/renewals/${aliceId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ name: 'Hacked' });
    expect(bobPut.status).toBe(404);

    const bobPatch = await request(app)
      .patch(`/api/renewals/${aliceId}/renew`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobPatch.status).toBe(404);

    const bobDelete = await request(app)
      .delete(`/api/renewals/${aliceId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobDelete.status).toBe(404);
  });

  test('list supports search (with escaped regex), type/status filters, sort, and pagination', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });
    const items = [
      {
        name: 'API Gateway (v2+)',
        type: 'cloud',
        vendor: 'AWS',
        owner: 'Alice',
        cost: 3000,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(-2),
      },
      {
        name: 'Main Domain',
        type: 'domain',
        vendor: 'Namecheap',
        owner: 'Alice',
        cost: 900,
        billingCycle: 'yearly',
        expiryDate: dateOffsetFromTodayUtc(0),
      },
      {
        name: 'Design Suite',
        type: 'software',
        vendor: 'Figma',
        owner: 'Alice',
        cost: 1500,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(30),
      },
      {
        name: 'Backup Storage',
        type: 'cloud',
        vendor: 'Backblaze',
        owner: 'Alice',
        cost: 400,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(31),
      },
    ];

    for (const item of items) {
      await request(app)
        .post('/api/renewals')
        .set('Authorization', `Bearer ${alice.token}`)
        .send(item);
    }

    const searchRegex = await request(app)
      .get('/api/renewals?search=(v2%2B)')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(searchRegex.status).toBe(200);
    expect(searchRegex.body.data).toHaveLength(1);
    expect(searchRegex.body.data[0].name).toBe('API Gateway (v2+)');

    const byStatus = await request(app)
      .get('/api/renewals?status=due-soon')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(byStatus.status).toBe(200);
    expect(byStatus.body.data).toHaveLength(2);

    const byTypeSorted = await request(app)
      .get('/api/renewals?type=cloud&sort=cost&order=desc')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(byTypeSorted.status).toBe(200);
    expect(byTypeSorted.body.data.map((r) => r.cost)).toEqual([3000, 400]);

    const paged = await request(app)
      .get('/api/renewals?page=2&limit=2&sort=cost&order=asc')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(paged.status).toBe(200);
    expect(paged.body.data).toHaveLength(2);
    expect(paged.body.meta).toEqual({
      page: 2,
      limit: 2,
      total: 4,
      totalPages: 2,
    });

    const tooLargeLimit = await request(app)
      .get('/api/renewals?limit=51')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(tooLargeLimit.status).toBe(400);
  });

  test('PATCH /api/renewals/:id/renew advances month-end/yearly dates and rejects one-time', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });

    const monthly = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        name: 'Monthly Hosting',
        type: 'cloud',
        owner: 'Ops',
        cost: 1000,
        billingCycle: 'monthly',
        expiryDate: '2026-01-31',
      });

    const renewedMonthly = await request(app)
      .patch(`/api/renewals/${monthly.body.data.id}/renew`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(renewedMonthly.status).toBe(200);
    expect(renewedMonthly.body.data.expiryDate).toBe('2026-02-28');

    const yearly = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        name: 'Leap Day Cert',
        type: 'ssl',
        owner: 'Ops',
        cost: 2400,
        billingCycle: 'yearly',
        expiryDate: '2024-02-29',
      });

    const renewedYearly = await request(app)
      .patch(`/api/renewals/${yearly.body.data.id}/renew`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(renewedYearly.status).toBe(200);
    expect(renewedYearly.body.data.expiryDate).toBe('2025-02-28');

    const oneTime = await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        name: 'Legacy License',
        type: 'software',
        owner: 'Admin',
        cost: 5000,
        billingCycle: 'one-time',
        expiryDate: '2026-12-31',
      });

    const rejectedOneTime = await request(app)
      .patch(`/api/renewals/${oneTime.body.data.id}/renew`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(rejectedOneTime.status).toBe(400);
    expect(rejectedOneTime.body.error.message).toMatch(/one-time/i);
  });

  test('GET /api/renewals/summary computes status counts and yearlyCost excluding one-time', async () => {
    const alice = await registerUser(app, { name: 'Alice', email: 'alice@example.com' });
    const bob = await registerUser(app, { name: 'Bob', email: 'bob@example.com' });

    const aliceRecords = [
      {
        name: 'Expired Monthly',
        type: 'cloud',
        owner: 'Alice',
        cost: 100,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(-1),
      },
      {
        name: 'Due Today Yearly',
        type: 'domain',
        owner: 'Alice',
        cost: 500,
        billingCycle: 'yearly',
        expiryDate: dateOffsetFromTodayUtc(0),
      },
      {
        name: 'Due Day 30 One-Time',
        type: 'software',
        owner: 'Alice',
        cost: 9999,
        billingCycle: 'one-time',
        expiryDate: dateOffsetFromTodayUtc(30),
      },
      {
        name: 'Active Monthly',
        type: 'ssl',
        owner: 'Alice',
        cost: 250.5,
        billingCycle: 'monthly',
        expiryDate: dateOffsetFromTodayUtc(31),
      },
    ];

    for (const record of aliceRecords) {
      await request(app)
        .post('/api/renewals')
        .set('Authorization', `Bearer ${alice.token}`)
        .send(record);
    }

    await request(app)
      .post('/api/renewals')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({
        name: 'Bob Only',
        type: 'cloud',
        owner: 'Bob',
        cost: 10000,
        billingCycle: 'yearly',
        expiryDate: dateOffsetFromTodayUtc(-5),
      });

    const summary = await request(app)
      .get('/api/renewals/summary')
      .set('Authorization', `Bearer ${alice.token}`);

    expect(summary.status).toBe(200);
    // yearlyCost = (100 * 12) + 500 + (250.5 * 12) = 1200 + 500 + 3006 = 4706 (excludes 9999 one-time)
    expect(summary.body.data).toEqual({
      expired: 1,
      dueSoon: 2,
      active: 1,
      total: 4,
      yearlyCost: 4706,
    });
  });
});
