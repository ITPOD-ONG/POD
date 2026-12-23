// Stands between the browser and the edge (../Edge, run by "wrangler dev") in the offline browser test, and does one
// thing the edge must never do itself: go silent on request. Everything else passes through untouched, so the answers
// the test sees are the edge's own. No dependency: Node's own http.
//
//   node e2e/offline/edge-gate.mjs             port 4321, the edge at http://127.0.0.1:8787
//   PORT=… POD_EDGE=… node e2e/offline/edge-gate.mjs
//
// The switch is the one of serve-dist.mjs: POST /__test/network?state=off, and every other request is dropped
// without an answer, as when the device has no network, until …?state=on.
import http from 'node:http';

const PORT = Number(process.env.PORT ?? 4321);
const EDGE = new URL(process.env.POD_EDGE ?? 'http://127.0.0.1:8787');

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
    // The request as the browser sent it: its Host and Origin stay the address the browser knows.
    const upstream = http.request(
      {
        host: EDGE.hostname,
        port: EDGE.port,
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
      if (res.headersSent) res.destroy();
      else res.writeHead(502).end();
    });
    req.pipe(upstream);
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`the edge (${EDGE.origin}) on http://localhost:${String(PORT)}`);
  });
