import request from 'supertest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';

describe('Auth API', () => {
  const app = createApp({ clientOrigin: 'http://localhost:5173', authRateLimitMax: 100 });

  beforeAll(async () => {
    await startTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  test('POST /api/auth/register creates a user, normalizes email, and hides passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '  Dikshant Raj  ',
      email: '  Alice@Example.COM  ',
      password: 'strong-password-123',
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user).toMatchObject({
      name: 'Dikshant Raj',
      email: 'alice@example.com',
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.id).toBeDefined();

    const stored = await User.findById(res.body.data.user.id);
    expect(stored.passwordHash).toBeUndefined();
    expect(stored.toJSON().passwordHash).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email (case-insensitive) with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@EXAMPLE.COM',
      password: 'password456',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.fields.email).toBeDefined();
  });

  test('POST /api/auth/register returns 400 with field errors for invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.fields.name).toBeDefined();
    expect(res.body.error.fields.email).toBeDefined();
    expect(res.body.error.fields.password).toBeDefined();
  });

  test('POST /api/auth/register rejects password longer than 72 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'a'.repeat(73),
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.password).toBeDefined();
  });

  test('POST /api/auth/login returns token and user for valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'ALICE@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('POST /api/auth/login rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  test('POST /api/auth/login rejects unknown email with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  test('GET /api/auth/me returns current user with valid token', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      name: 'Alice',
      email: 'alice@example.com',
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('GET /api/auth/me rejects missing, malformed, and invalid tokens with 401', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const malformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Token something');
    expect(malformed.status).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-valid-jwt');
    expect(invalid.status).toBe(401);
  });

  test('auth routes enforce rate limiting with 429', async () => {
    const limitedApp = createApp({ clientOrigin: 'http://localhost:5173', authRateLimitMax: 2 });

    const first = await request(limitedApp).post('/api/auth/login').send({
      email: 'a@example.com',
      password: 'password123',
    });
    const second = await request(limitedApp).post('/api/auth/login').send({
      email: 'a@example.com',
      password: 'password123',
    });
    const third = await request(limitedApp).post('/api/auth/login').send({
      email: 'a@example.com',
      password: 'password123',
    });

    expect(first.status).toBe(401);
    expect(second.status).toBe(401);
    expect(third.status).toBe(429);
    expect(third.body.error.message).toMatch(/too many/i);
  });
});
