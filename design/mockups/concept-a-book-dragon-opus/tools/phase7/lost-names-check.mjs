// Phase 7 check: names the reference book.js declared at its top level that the new book.js still uses but no longer
// declares. Each one must come back through a module require/create, or be a local of the same name (checked by hand).
// usage: node lost-names-check.mjs <reference book.js> <new book.js>
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const [refPath, newPath] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
// reuse the tokenizer of moved-names-check.mjs (same file folder)
const src = fs.readFileSync(path.join(here, 'moved-names-check.mjs'), 'utf8');
const codeIdentifiers = new Function(src.match(/function codeIdentifiers[\s\S]*?\n}\n/)[0] + '\nreturn codeIdentifiers;')();

/** Top-level names (2-space indent inside the book.js IIFE), multi-line destructures included. */
function topLevelNames(all) {
  const names = new Map();
  all.forEach((l, i) => {
    let m = l.match(/^  function\s+([A-Za-z_$][\w$]*)/);
    if (m) { names.set(m[1], i + 1); return; }
    m = l.match(/^  (?:const|let|var)\s+(.*)$/);
    if (!m) return;
    let head = m[1];
    if (head.startsWith('{')) {
      for (let j = i + 1; !head.includes('}') && j < all.length; j++) head += ' ' + all[j];
      head.slice(1, head.indexOf('}')).split(',').map(s => s.trim().split(/[:\s=]/).pop()).filter(Boolean).forEach(n => names.set(n, i + 1));
      return;
    }
    let depth = 0, tok = '', expectName = true;
    for (const ch of head) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (depth === 0 && expectName && /[\w$]/.test(ch)) { tok += ch; continue; }
      if (expectName && tok) { names.set(tok, i + 1); tok = ''; expectName = false; }
      if (depth === 0 && ch === ',') expectName = true;
      if (ch === '`' || ch === "'" || ch === '"') break;
    }
    if (tok) names.set(tok, i + 1);
  });
  return names;
}

const ref = fs.readFileSync(refPath, 'utf8'), cur = fs.readFileSync(newPath, 'utf8');
const refTop = topLevelNames(ref.split('\n')), curTop = topLevelNames(cur.split('\n'));
const curUsed = codeIdentifiers(cur);
const lost = [...refTop.keys()].filter(n => !curTop.has(n) && curUsed.has(n)).sort();
console.log(`reference top-level names: ${refTop.size}; new book.js top-level names: ${curTop.size}`);
console.log(`still used but no longer declared at the top level (${lost.length}): ${lost.join(' ') || 'none'}`);
const curLines = cur.split('\n');
for (const n of lost) {
  const re = new RegExp(`(?<![\\w$.])${n.replace(/\$/g, '\\$')}(?![\\w$])`);
  const hits = curLines.map((l, i) => [i + 1, l]).filter(([, l]) => re.test(l.replace(/\/\/.*$/, '')));
  console.log(`  ${n}: ${hits.slice(0, 4).map(([i, l]) => `${i}: ${l.trim().slice(0, 110)}`).join('\n      ')}`);
}
