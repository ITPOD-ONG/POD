/** HTML escaping for text written into the prototype's markup strings (shared/core.js esc). */
const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const esc = (s: string | number): string =>
  String(s).replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
