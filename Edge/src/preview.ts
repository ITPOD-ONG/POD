/*
 * A private preview (D-053, D-009). Where PREVIEW_KEY is set, the edge answers nothing (no page, no file, no API)
 * to a browser that has not given the key once. The key is exchanged for a cookie, so the app, its service worker and
 * its API requests then work unchanged. The API itself answers only the edge, so the gate cannot be walked around.
 *
 * It keeps strangers from registering on a preview; it is not the sign-in of the app and says nothing about a person.
 */

export const PREVIEW_COOKIE = 'pod_preview';
/** Where the key is sent (the form below). */
export const PREVIEW_PATH = '/__preview';
const THIRTY_DAYS = 30 * 24 * 60 * 60;

const PRIVATE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

/** What the cookie holds: never the key itself. */
async function tokenOf(key: string): Promise<string> {
  const bytes = new TextEncoder().encode(`pod-preview:${key}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Equal or not, in the same time whatever was sent. */
function same(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < b.length; i++)
    difference |= (a.charCodeAt(i % Math.max(a.length, 1)) || 0) ^ b.charCodeAt(i);
  return difference === 0;
}

function cookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return undefined;
}

function form(wrong: boolean): Response {
  const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>POD preview</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FBF8F3;color:#1E2A3B;font:16px/1.5 system-ui,sans-serif}
main{width:min(22rem,calc(100vw - 3rem))}
h1{font-size:1.5rem;margin:0 0 .5rem}
label{display:block;margin:1.25rem 0 .375rem;font-weight:600}
input{box-sizing:border-box;width:100%;padding:.75rem;border:2px solid #1E2A3B;border-radius:.5rem;font:inherit}
button{margin-top:1rem;width:100%;padding:.75rem;border:0;border-radius:.5rem;background:#127370;color:#fff;font:inherit;font-weight:600}
input:focus-visible,button:focus-visible{outline:3px solid #FFC83D;outline-offset:2px}
[role=alert]{margin:1rem 0 0;font-weight:600}
</style>
</head>
<body>
<main>
<h1>POD preview</h1>
<p>This is a private preview for the POD team. Enter the preview key to continue.</p>
<form method="post" action="${PREVIEW_PATH}">
<label for="key">Preview key</label>
<input id="key" name="key" type="password" autocomplete="off" required autofocus>
<button type="submit">Continue</button>
</form>
${wrong ? '<p role="alert">That key is not right. Check it and try again.</p>' : ''}
</main>
</body>
</html>`;
  return new Response(body, {
    status: 401,
    headers: { ...PRIVATE, 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY' },
  });
}

/**
 * Null when the browser has given the key (the request goes on); otherwise the answer: the form for a page, the
 * cookie for the right key, and a bare 401 for everything else.
 */
export async function previewGate(
  request: Request,
  url: URL,
  key: string,
): Promise<Response | null> {
  const token = await tokenOf(key);
  const held = cookie(request, PREVIEW_COOKIE);
  if (held !== undefined && same(held, token)) return null;

  if (url.pathname === PREVIEW_PATH && request.method === 'POST') {
    let given = '';
    try {
      const sent = (await request.formData()).get('key');
      if (typeof sent === 'string') given = sent.trim();
    } catch {
      // Not a form: the same answer as a wrong key.
    }
    if (!same(await tokenOf(given), token)) return form(true);
    const secure = url.protocol === 'https:' ? '; Secure' : '';
    return new Response(null, {
      status: 303,
      headers: {
        ...PRIVATE,
        location: '/',
        'set-cookie': `${PREVIEW_COOKIE}=${token}; Path=/; Max-Age=${String(THIRTY_DAYS)}; HttpOnly; SameSite=Lax${secure}`,
      },
    });
  }

  if (url.pathname === '/api' || url.pathname.startsWith('/api/'))
    return new Response(JSON.stringify({ success: false, message: 'This preview is private' }), {
      status: 401,
      headers: { ...PRIVATE, 'content-type': 'application/json; charset=utf-8' },
    });
  const wantsPage =
    request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html');
  return wantsPage ? form(false) : new Response(null, { status: 401, headers: PRIVATE });
}
