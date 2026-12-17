import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp, JSON_BODY_LIMIT } from '../src/app.ts';
import { errorHandler, notFoundHandler } from '../src/middleware/error.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { fakeDb, offlineConfig } from './helpers.ts';

function appThrowing(error: unknown) {
  const app = express();
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.get('/boom', () => {
    throw error;
  });
  app.get('/async-boom', async () => {
    await Promise.resolve();
    throw error;
  });
  app.post('/echo', (req, res) => {
    res.json({ success: true, payload: req.body as unknown });
  });
  app.use(notFoundHandler);
  app.use(errorHandler(silentLogger));
  return app;
}

describe('error middleware', () => {
  it('maps an HttpError to its status and message', async () => {
    const response = await request(appThrowing(new HttpError(404, 'Lesson not found'))).get(
      '/boom',
    );
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Lesson not found' });
  });

  it('receives rejected promises from async handlers (Express 5)', async () => {
    const response = await request(appThrowing(new HttpError(409, 'Already done'))).get(
      '/async-boom',
    );
    expect(response.status).toBe(409);
  });

  it('maps a ZodError to 400 with field errors', async () => {
    const zodError = z.object({ id: z.uuid() }).safeParse({ id: 'nope' }).error;
    const response = await request(appThrowing(zodError)).get('/boom');
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: 'Validation failed',
      errors: [{ path: 'id' }],
    });
  });

  it.each([
    ['23505', 409],
    ['23503', 409],
    ['23502', 400],
    ['23514', 400],
    ['22P02', 400],
    ['40001', 503],
  ])('maps PostgreSQL error %s to %i without leaking its message', async (code, status) => {
    const pgError = Object.assign(
      new Error('duplicate key value violates unique constraint "lessons_key_key"'),
      { code },
    );
    const response = await request(appThrowing(pgError)).get('/boom');
    expect(response.status).toBe(status);
    expect(JSON.stringify(response.body)).not.toContain('lessons_key_key');
  });

  it('hides unexpected errors behind a generic 500', async () => {
    const response = await request(appThrowing(new Error('secret internal detail'))).get('/boom');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ success: false, message: 'Internal server error' });
  });

  it('rejects malformed JSON with 400 and an oversized body with 413', async () => {
    const app = appThrowing(new Error('unused'));
    const malformed = await request(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"a":');
    expect(malformed.status).toBe(400);
    expect(malformed.body).toEqual({
      success: false,
      message: 'The request body is not valid JSON',
    });
    const huge = await request(app)
      .post('/echo')
      .send({ text: 'x'.repeat(200 * 1024) });
    expect(huge.status).toBe(413);
    expect(huge.body.success).toBe(false);
  });

  it('answers unknown routes with a JSON 404', async () => {
    const response = await request(appThrowing(new Error('unused'))).get('/nowhere');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Not found' });
  });
});

describe('createApp security middleware', () => {
  const app = createApp({
    config: offlineConfig,
    db: fakeDb(() => Promise.resolve({ rows: [{ ok: 1 }] }) as never),
    logger: silentLogger,
  });

  it('sets security headers and hides the framework', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toBeDefined();
  });

  it('allows CORS only for configured origins', async () => {
    const allowed = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:4200');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:4200');
    const blocked = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});
