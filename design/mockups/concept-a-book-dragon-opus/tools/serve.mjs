#!/usr/bin/env node
/**
 * Minimal static file server for reviewing the Opus prototype or a standalone export over HTTP.
 * No dependencies. Listens on 127.0.0.1 only, serves files read-only and never lists folders.
 *
 * Usage (from the repository root):
 *   node design/mockups/concept-a-book-dragon-opus/tools/serve.mjs [--root <folder>] [--port 8080]
 *
 * --root defaults to the design/ folder, so the prototype is at
 *   http://127.0.0.1:8080/mockups/concept-a-book-dragon-opus/index.html
 * For an export, pass its folder and open http://127.0.0.1:8080/
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const root = path.resolve(arg('--root', path.resolve(TOOL_DIR, '..', '..', '..')));
const port = Number(arg('--port', 8080));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  let file = path.resolve(root, '.' + rel);
  if (path.relative(root, file).startsWith('..')) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
});

server.listen(port, '127.0.0.1', () => console.log(`serving ${root}\n  -> http://127.0.0.1:${port}/`));
