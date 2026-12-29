/*
 * The edge of POD (D-053): the one public address. It answers a request for a page with the app (the Angular build),
 * passes `/api/` on to the API, and leaves every existing file to the platform, which serves it without running this
 * code. The browser therefore sees one origin, which the session cookie needs (SameSite=Strict, path /api).
 *
 * What reaches this code: `/api/*` (wrangler.jsonc, run_worker_first) and every address that is not a file of the build.
 * In a private preview (preview.ts) every request reaches it, files included, so that nothing is answered without the key.
 */
import { previewGate } from './preview';

/** The header that proves to the API that a request came through the edge (Backend: middleware/edgeOnly.ts). */
export const ORIGIN_SECRET_HEADER = 'x-origin-secret';
/** The header in which the edge tells the API which browser it answers for. */
export const CLIENT_IP_HEADER = 'x-client-ip';
/** Where Cloudflare puts the address of the browser. */
const CONNECTING_IP_HEADER = 'cf-connecting-ip';

/** The addresses that are pages of the app (Frontend: app.routes.ts). Any other address gets the app's 404 page. */
export const PAGES: ReadonlySet<string> = new Set([
  '/',
  '/login',
  '/register',
  '/worlds',
  '/ro-zero',
  '/ro-zero/learn',
  '/ro-zero/practice',
  '/ro-zero/podi',
  '/ro-zero/opportunities',
  '/ro-zero/social',
  // The Social tab's address while it was the Profile tab (before D-072): the app leads it to the new one.
  '/ro-zero/profile',
  // The map's address before D-059: the app leads it to the new one.
  '/map',
]);

export type Env = Readonly<{
  /** The Angular build. */
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** The API's own address, for example https://pod-api-….a.run.app. */
  API_ORIGIN: string;
  /** Shared with the API (its ORIGIN_SECRET). Without it nothing is added, and an API that expects it refuses. */
  ORIGIN_SECRET?: string;
  /** Set only for a private preview: the key a browser must give once before anything is answered (preview.ts). */
  PREVIEW_KEY?: string;
}>;

type Fetcher = (request: Request) => Promise<Response>;

const API_UNREACHABLE = JSON.stringify({
  success: false,
  message: 'The service is temporarily unavailable',
});

/** Headers of every page: the worker and the page are always asked for again; the hashed files never change. */
function pageHeaders(url: URL, from: Headers): Headers {
  const headers = new Headers();
  headers.set('content-type', from.get('content-type') ?? 'text/html; charset=utf-8');
  headers.set('cache-control', 'no-cache');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-frame-options', 'DENY');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  if (url.protocol === 'https:')
    headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
  return headers;
}

/** `/api/…` as the browser sent it, to the API, with the proof that it came through here. */
async function toApi(request: Request, url: URL, env: Env, send: Fetcher): Promise<Response> {
  const upstream = new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request);
  // Whatever a client put in these two is dropped: only the edge may say them.
  upstream.headers.delete(ORIGIN_SECRET_HEADER);
  upstream.headers.delete(CLIENT_IP_HEADER);
  if (env.ORIGIN_SECRET) upstream.headers.set(ORIGIN_SECRET_HEADER, env.ORIGIN_SECRET);
  const client = request.headers.get(CONNECTING_IP_HEADER);
  if (client) upstream.headers.set(CLIENT_IP_HEADER, client);
  try {
    return await send(upstream);
  } catch {
    // The app treats 502 as "no answer" and keeps what was played on the device (D-041).
    return new Response(API_UNREACHABLE, {
      status: 502,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
}

/** An address that is not a file: the app, with 200 for its pages and 404 for anything else. */
async function page(request: Request, url: URL, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  // A file's address that reached this code names no file of the build.
  const last = url.pathname.slice(url.pathname.lastIndexOf('/') + 1);
  if (last.includes('.')) return new Response(null, { status: 404 });

  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  const index = await env.ASSETS.fetch(new Request(new URL('/index.html', url)));
  if (!index.ok) return new Response(null, { status: 503 });
  return new Response(request.method === 'HEAD' ? null : index.body, {
    status: PAGES.has(path) ? 200 : 404,
    headers: pageHeaders(url, index.headers),
  });
}

export async function handle(request: Request, env: Env, send: Fetcher = fetch): Promise<Response> {
  const url = new URL(request.url);
  if (env.PREVIEW_KEY) {
    const refused = await previewGate(request, url, env.PREVIEW_KEY);
    if (refused) return refused;
  }
  if (url.pathname === '/api' || url.pathname.startsWith('/api/'))
    return toApi(request, url, env, send);
  // In a preview the platform serves no file by itself: this code hands it out once the gate has passed.
  if (env.PREVIEW_KEY && (request.method === 'GET' || request.method === 'HEAD')) {
    const file = await env.ASSETS.fetch(request);
    if (file.status !== 404) return file;
  }
  return page(request, url, env);
}
