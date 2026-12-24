import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';

describe('Health and core server setup', () => {
  const app = createApp({ clientOrigin: 'http://localhost:5173' });

  test('GET /api/health returns 200 with ok status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.status).toBe('ok');
    expect(typeof res.body.data.timestamp).toBe('string');
  });

  test('unknown route returns 404 with standard error shape', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        message: 'Route not found: GET /api/does-not-exist',
        fields: {},
      },
    });
  });

  test('invalid JSON body returns 400 with standard error shape', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken": }');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        message: 'Invalid JSON in request body',
        fields: {},
      },
    });
  });

  test('loadEnv throws clear error when required vars are missing', () => {
    expect(() => loadEnv({ PORT: '5000' })).toThrow(
      'Missing required environment variable(s): MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN'
    );
  });

  test('loadEnv throws clear error when PORT is invalid', () => {
    expect(() =>
      loadEnv({
        PORT: 'abc',
        MONGODB_URI: 'mongodb://localhost/test',
        JWT_SECRET: 'secret',
        CLIENT_ORIGIN: 'http://localhost:5173',
      })
    ).toThrow('Invalid PORT value "abc"');
  });
});
