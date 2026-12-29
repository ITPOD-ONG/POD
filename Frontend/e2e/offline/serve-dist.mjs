// Serves a build of the app (dist/pod-frontend/browser) for the browser tests: the app's files as a host would serve
// them, every other address as index.html, and /api passed on to the API. No dependency: Node's own http.
//
// By default the production build, for the offline test: only that build has the service worker, so the dev server
// cannot be used for it. With POD_BUILD=development the development build ("npm run build:e2e"), which the other
// browser tests run against in CI (playwright.config.ts): the same app the dev server serves, without a dev server
// working beside the browser on the runner.
//
//   node e2e/offline/serve-dist.mjs            port 4320, API at http://127.0.0.1:4000
//   PORT=… POD_API=… POD_BUILD=development node e2e/offline/serve-dist.mjs
//
// For the test only, the server can be made unreachable: POST /__test/network?state=off, and every other request
// is dropped without an answer, as when the device has no network, until …?state=on. (A browser's own offline
// switch does not reach the service worker's requests in every engine.)
import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../dist/pod-frontend/browser/', import.meta.url));
const PORT = Number(process.env.PORT ?? 4320);
const API = new URL(process.env.POD_API ?? 'http://127.0.0.1:4000');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

// The two builds are told apart by the service worker, which only the production build has: the tests of one must
// never run against the other by mistake.
const DEVELOPMENT = process.env.POD_BUILD === 'development';
const hasWorker = existsSync(path.join(ROOT, 'ngsw-worker.js'));
if (DEVELOPMENT && (hasWorker || !existsSync(path.join(ROOT, 'index.html')))) {
  console.error('No development build in dist/: run "npm run build:e2e" first.');
  process.exit(1);
}
if (!DEVELOPMENT && !hasWorker) {
  console.error('No production build with a service worker in dist/: run "npm run build" first.');
  process.exit(1);
}

let reachable = true;

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/__test/network') {
      reachable = url.searchParams.get('state') !== 'off';
      res.writeHead(204).end();
      return;
    }
    if (!reachable) {
      req.socket.destroy();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      // The request as the browser sent it (its Host and Origin are the app's own, as behind a real proxy).
      const upstream = http.request(
        {
          host: API.hostname,
          port: API.port,
          path: req.url,
          method: req.method,
          headers: req.headers,
        },
        (answer) => {
          res.writeHead(answer.statusCode ?? 502, answer.headers);
          answer.pipe(res);
        },
      );
      upstream.on('error', () => {
        res.writeHead(502).end();
      });
      req.pipe(upstream);
      return;
    }
    const wanted = path.join(ROOT, path.normalize(decodeURIComponent(url.pathname)));
    const inside = wanted.startsWith(ROOT) && existsSync(wanted) && statSync(wanted).isFile();
    // A file that exists is itself; an address with an extension that does not is missing; anything else is a
    // page of the app.
    if (!inside && path.extname(url.pathname)) {
      res.writeHead(404).end();
      return;
    }
    const file = inside ? wanted : path.join(ROOT, 'index.html');
    const worker = /(^|[\\/])(ngsw-worker\.js|ngsw\.json|index\.html)$/.test(file);
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      // The worker, its manifest and the page are always asked for again; the hashed files never change. The
      // development build's files have no hash in their names: all of them are asked for again.
      'Cache-Control': worker || DEVELOPMENT ? 'no-cache' : 'public, max-age=31536000, immutable',
    });
    createReadStream(file).pipe(res);
  })
  .listen(PORT, '127.0.0.1', () => {
    const build = DEVELOPMENT ? 'development' : 'production';
    console.log(`${build} build on http://localhost:${String(PORT)} (API ${API.origin})`);
  });
