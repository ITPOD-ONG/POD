/*
 * The entry of the edge. Cloudflare's runtime accepts nothing but handlers among this file's exports, so the rules
 * themselves live in router.ts, where the tests reach them.
 */
import { handle, type Env } from './router';

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env);
  },
};
