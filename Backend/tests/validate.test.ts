import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/error.ts';
import { validate, validated } from '../src/middleware/validate.ts';
import { silentLogger } from '../src/utils/logger.ts';

const schemas = {
  params: z.object({ id: z.uuid() }),
  query: z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) }),
  body: z.object({ name: z.string().trim().min(1).max(16) }).strict(),
};

const app = express();
app.use(express.json());
app.post('/items/:id', validate(schemas), (_req, res) => {
  res.json({ success: true, payload: validated(res, schemas) });
});
app.use(errorHandler(silentLogger));

const id = '0b6f5d2c-3d7e-4c55-9a39-6c3b8a2f0e11';

describe('validate middleware', () => {
  it('passes parsed values with defaults to the handler', async () => {
    const response = await request(app).post(`/items/${id}`).send({ name: '  Ana ' });
    expect(response.status).toBe(200);
    expect(response.body.payload).toEqual({
      params: { id },
      query: { limit: 20 },
      body: { name: 'Ana' },
    });
  });

  it('rejects an invalid request with one error per field', async () => {
    const response = await request(app)
      .post('/items/not-a-uuid?limit=500')
      .send({ name: '', extra: true });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Validation failed');
    const paths = (response.body.errors as { path: string }[]).map(({ path }) => path);
    expect(paths).toEqual(
      expect.arrayContaining(['params.id', 'query.limit', 'body.name', 'body']),
    );
  });
});
