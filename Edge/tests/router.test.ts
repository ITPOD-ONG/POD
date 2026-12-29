import { describe, expect, it } from 'vitest';
import { CLIENT_IP_HEADER, handle, ORIGIN_SECRET_HEADER, type Env } from '../src/router';

const APP = 'https://pod.example';
const API = 'https://pod-api.example';
const SECRET = 'a-synthetic-edge-secret-of-forty-characters';
const INDEX = '<!doctype html><title>POD</title>';

/** The build as the platform holds it: only index.html matters to the worker. */
function env(overrides: Partial<Env> = {}): Env & { asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    ASSETS: {
      fetch: (request) => {
        asked.push(new URL(request.url).pathname);
        return Promise.resolve(
          new Response(INDEX, { headers: { 'content-type': 'text/html; charset=utf-8' } }),
        );
      },
    },
    API_ORIGIN: API,
    ORIGIN_SECRET: SECRET,
    ...overrides,
  };
}

/** An API that records what it was sent and answers as told. */
function api(answer: () => Response = () => Response.json({ success: true, payload: {} })) {
  const received: Request[] = [];
  return {
    received,
    send: (request: Request) => {
      received.push(request);
      return Promise.resolve(answer());
    },
  };
}

describe('pages', () => {
  it.each([
    '/',
    '/login',
    '/register',
    '/worlds',
    '/worlds/',
    '/ro-zero',
    '/ro-zero/learn',
    '/ro-zero/practice',
    '/ro-zero/podi',
    '/ro-zero/opportunities',
    '/ro-zero/social',
    '/ro-zero/profile',
    '/map',
    '/map/',
  ])('answers %s with the app', async (path) => {
    const e = env();
    const response = await handle(new Request(`${APP}${path}?world=ro0`), e);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(INDEX);
    expect(e.asked).toEqual(['/index.html']);
  });

  it('answers any other address with the app and 404, so the app shows its own 404 page', async () => {
    for (const path of [
      '/nowhere',
      '/map/extra',
      '/worlds/extra',
      '/ro-zero/opps',
      '/ro-zero/learn/extra',
      '/school/learn',
      '/hu',
      '/ro',
      '/hu/lesson',
      '/en',
      '/LOGIN',
    ]) {
      const response = await handle(new Request(`${APP}${path}`), env());
      expect(response.status, path).toBe(404);
      expect(await response.text(), path).toBe(INDEX);
    }
  });

  it('never lets a page be kept: the app and its worker are asked for again every time', async () => {
    const response = await handle(new Request(`${APP}/map`), env());
    expect(response.headers.get('cache-control')).toBe('no-cache');
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
  });

  it('sends the page with its protection headers, and HSTS over https only', async () => {
    const secure = await handle(new Request(`${APP}/login`), env());
    expect(secure.headers.get('x-content-type-options')).toBe('nosniff');
    expect(secure.headers.get('x-frame-options')).toBe('DENY');
    expect(secure.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(secure.headers.get('strict-transport-security')).toContain('max-age=31536000');

    const local = await handle(new Request('http://localhost:8787/login'), env());
    expect(local.headers.get('strict-transport-security')).toBeNull();
  });

  it('answers a missing file with a plain 404, not with the app', async () => {
    const e = env();
    for (const path of ['/chunk-GONE.js', '/assets/missing.svg', '/favicon.ico']) {
      const response = await handle(new Request(`${APP}${path}`), e);
      expect(response.status, path).toBe(404);
      expect(await response.text(), path).toBe('');
    }
    expect(e.asked).toEqual([]);
  });

  it('refuses to change a page, and answers HEAD without a body', async () => {
    const posted = await handle(new Request(`${APP}/map`, { method: 'POST', body: 'x' }), env());
    expect(posted.status).toBe(405);
    expect(posted.headers.get('allow')).toBe('GET, HEAD');

    const head = await handle(new Request(`${APP}/map`, { method: 'HEAD' }), env());
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
  });

  it('says so when the build is missing, rather than answering with an empty page', async () => {
    const broken = env({
      ASSETS: { fetch: () => Promise.resolve(new Response(null, { status: 404 })) },
    });
    expect((await handle(new Request(`${APP}/map`), broken)).status).toBe(503);
  });
});

describe('/api', () => {
  it('passes a request on to the API as it was sent, with the proof and the browser address', async () => {
    const upstream = api(() =>
      Response.json(
        { success: true, payload: { user: 1 } },
        { status: 201, headers: { 'set-cookie': 'pod_session=abc; Path=/api; HttpOnly' } },
      ),
    );
    const response = await handle(
      new Request(`${APP}/api/v1/auth/login?x=1`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: APP,
          cookie: 'pod_session=old',
          'cf-connecting-ip': '203.0.113.7',
        },
        body: JSON.stringify({ email: 'learner@pod.test' }),
      }),
      env(),
      upstream.send,
    );

    const sent = upstream.received[0];
    expect(sent?.url).toBe(`${API}/api/v1/auth/login?x=1`);
    expect(sent?.method).toBe('POST');
    expect(sent?.headers.get('origin')).toBe(APP);
    expect(sent?.headers.get('cookie')).toBe('pod_session=old');
    expect(sent?.headers.get(ORIGIN_SECRET_HEADER)).toBe(SECRET);
    expect(sent?.headers.get(CLIENT_IP_HEADER)).toBe('203.0.113.7');
    expect(await sent?.json()).toEqual({ email: 'learner@pod.test' });

    // The answer is the API's own, session cookie included.
    expect(response.status).toBe(201);
    expect(response.headers.get('set-cookie')).toContain('pod_session=abc');
    expect(await response.json()).toEqual({ success: true, payload: { user: 1 } });
  });

  it('never passes on a proof or an address that the client wrote itself', async () => {
    const upstream = api();
    await handle(
      new Request(`${APP}/api/v1/health`, {
        headers: { [ORIGIN_SECRET_HEADER]: 'guessed', [CLIENT_IP_HEADER]: '198.51.100.1' },
      }),
      { ASSETS: env().ASSETS, API_ORIGIN: API },
      upstream.send,
    );
    expect(upstream.received[0]?.headers.get(ORIGIN_SECRET_HEADER)).toBeNull();
    expect(upstream.received[0]?.headers.get(CLIENT_IP_HEADER)).toBeNull();
  });

  it("answers 502 in the API's own format when the API cannot be reached", async () => {
    const response = await handle(new Request(`${APP}/api/v1/progress/map`), env(), () =>
      Promise.reject(new TypeError('fetch failed')),
    );
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      success: false,
      message: 'The service is temporarily unavailable',
    });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it("passes the API's refusals on unchanged", async () => {
    const upstream = api(() =>
      Response.json({ success: false, message: 'Sign in to continue' }, { status: 401 }),
    );
    const response = await handle(new Request(`${APP}/api/v1/auth/me`), env(), upstream.send);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ success: false, message: 'Sign in to continue' });
  });

  it('treats only /api and what is under it as the API', async () => {
    const upstream = api();
    const response = await handle(new Request(`${APP}/apis`), env(), upstream.send);
    expect(upstream.received).toEqual([]);
    expect(response.status).toBe(404);
  });
});

describe('the entry file', () => {
  it('exports its handler and nothing else: the runtime refuses any other export', async () => {
    const entry: Record<string, unknown> = await import('../src/worker');
    expect(Object.keys(entry)).toEqual(['default']);
  });
});
