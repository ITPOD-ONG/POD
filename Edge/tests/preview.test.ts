import { describe, expect, it } from 'vitest';
import { PREVIEW_COOKIE, PREVIEW_PATH } from '../src/preview';
import { handle, ORIGIN_SECRET_HEADER, type Env } from '../src/router';

const APP = 'https://pod-preview.example';
const KEY = 'a-synthetic-preview-key-for-tests';
const INDEX = '<!doctype html><title>POD</title>';
const FILE = 'console.log("the app")';

/** A preview: the build holds index.html and one script; the API records what reaches it. */
function preview() {
  const api: Request[] = [];
  const env: Env = {
    ASSETS: {
      fetch: (request) => {
        const path = new URL(request.url).pathname;
        if (path === '/index.html') return Promise.resolve(new Response(INDEX));
        if (path === '/main-ABC.js') return Promise.resolve(new Response(FILE));
        return Promise.resolve(new Response(null, { status: 404 }));
      },
    },
    API_ORIGIN: 'https://pod-api.example',
    ORIGIN_SECRET: 'a-synthetic-edge-secret-of-forty-characters',
    PREVIEW_KEY: KEY,
  };
  const send = (request: Request) => {
    api.push(request);
    return Promise.resolve(Response.json({ success: true, payload: {} }));
  };
  return { env, api, ask: (request: Request) => handle(request, env, send) };
}

const page = (path: string, headers: Record<string, string> = {}) =>
  new Request(`${APP}${path}`, { headers: { accept: 'text/html,*/*', ...headers } });
const giveKey = (key: string) =>
  new Request(`${APP}${PREVIEW_PATH}`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ key }),
  });

/** The cookie a browser would hold after giving the right key. */
async function admitted(ask: (request: Request) => Promise<Response>): Promise<string> {
  const response = await ask(giveKey(KEY));
  return (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('a private preview (PREVIEW_KEY set)', () => {
  it('answers a page with the key form, and nothing of the app', async () => {
    const { ask } = preview();
    const response = await ask(page('/map'));
    expect(response.status).toBe(401);
    const body = await response.text();
    expect(body).toContain('name="key"');
    expect(body).not.toContain(INDEX);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('hands out no file and passes nothing on to the API without the key', async () => {
    const { ask, api } = preview();
    const file = await ask(new Request(`${APP}/main-ABC.js`));
    expect(file.status).toBe(401);
    expect(await file.text()).toBe('');

    const register = await ask(
      new Request(`${APP}/api/v1/auth/register`, { method: 'POST', body: '{}' }),
    );
    expect(register.status).toBe(401);
    expect(await register.json()).toEqual({ success: false, message: 'This preview is private' });
    expect(api).toEqual([]);
  });

  it('refuses a wrong key, an empty one and a guessed cookie', async () => {
    const { ask, api } = preview();
    for (const wrong of ['', 'guess', `${KEY}x`, KEY.slice(0, -1)]) {
      const response = await ask(giveKey(wrong));
      expect(response.status, wrong).toBe(401);
      expect(response.headers.get('set-cookie'), wrong).toBeNull();
      expect(await response.text(), wrong).toContain('role="alert"');
    }
    const guessed = await ask(page('/map', { cookie: `${PREVIEW_COOKIE}=${KEY}` }));
    expect(guessed.status).toBe(401);
    expect(api).toEqual([]);
  });

  it('gives the right key a cookie that does not hold the key, and sends the browser to the app', async () => {
    const { ask } = preview();
    const response = await ask(giveKey(KEY));
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/');
    const set = response.headers.get('set-cookie') ?? '';
    expect(set).toMatch(new RegExp(`^${PREVIEW_COOKIE}=[0-9a-f]{64}; `));
    expect(set).not.toContain(KEY);
    expect(set).toContain('HttpOnly');
    expect(set).toContain('Secure');
    expect(set).toContain('SameSite=Lax');
  });

  it('then serves the pages, the files and the API as the edge always does', async () => {
    const { ask, api } = preview();
    const cookie = await admitted(ask);

    const map = await ask(page('/map', { cookie }));
    expect(map.status).toBe(200);
    expect(await map.text()).toBe(INDEX);

    const file = await ask(new Request(`${APP}/main-ABC.js`, { headers: { cookie } }));
    expect(file.status).toBe(200);
    expect(await file.text()).toBe(FILE);

    expect((await ask(page('/nowhere', { cookie }))).status).toBe(404);
    expect((await ask(new Request(`${APP}/gone.js`, { headers: { cookie } }))).status).toBe(404);

    const me = await ask(
      new Request(`${APP}/api/v1/auth/me`, { headers: { cookie: `${cookie}; pod_session=abc` } }),
    );
    expect(me.status).toBe(200);
    expect(api[0]?.headers.get(ORIGIN_SECRET_HEADER)).toBeTruthy();
    expect(api[0]?.headers.get('cookie')).toContain('pod_session=abc');
  });

  it('no longer admits a browser once the key has changed', async () => {
    const first = preview();
    const cookie = await admitted(first.ask);
    const second = preview();
    const changed = { ...second.env, PREVIEW_KEY: 'another-synthetic-preview-key' };
    const response = await handle(page('/map', { cookie }), changed);
    expect(response.status).toBe(401);
  });
});

describe('without PREVIEW_KEY', () => {
  it('has no gate: the form address is just an unknown address', async () => {
    const { env } = preview();
    const open: Env = { ASSETS: env.ASSETS, API_ORIGIN: env.API_ORIGIN };
    expect((await handle(page('/map'), open)).status).toBe(200);
    expect((await handle(page(PREVIEW_PATH), open)).status).toBe(404);
  });
});
