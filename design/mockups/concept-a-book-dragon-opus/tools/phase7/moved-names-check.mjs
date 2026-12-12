// Phase 7 check: every name declared at the top of a moved block (module level or inside create()) that book.js still
// uses must be handed back to book.js (destructured from the module). usage: node moved-names-check.mjs <app> <module>...
import fs from 'node:fs';
import path from 'node:path';

const [APP, ...mods] = process.argv.slice(2);
const book = fs.readFileSync(path.join(APP, 'book.js'), 'utf8');

// identifiers used as code (comments, strings, template text, property names and object keys skipped)
function codeIdentifiers(text) {
  let out = '', i = 0, mode = 'code';
  const stack = [];
  const regexAllowed = () => {
    const prev = out.trimEnd();
    if (!prev) return true;
    if (/(^|[^\w$])(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(prev)) return true;
    return /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev);
  };
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (mode === 'code') {
      if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && regexAllowed()) {
        let cls = false; i++;
        while (i < text.length && (text[i] !== '/' || cls)) { if (text[i] === '\\') i++; else if (text[i] === '[') cls = true; else if (text[i] === ']') cls = false; i++; }
        i++; while (/[a-z]/.test(text[i] || '')) i++;
        out += ' 0 '; continue;
      }
      if (c === "'" || c === '"') { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === '\\') i++; i++; } i++; out += ' 0 '; continue; }
      if (c === '`') { mode = 'tpl'; i++; out += ' '; continue; }
      if (stack.length && c === '{') stack[stack.length - 1]++;
      if (stack.length && c === '}') { if (stack[stack.length - 1] === 0) { stack.pop(); mode = 'tpl'; i++; out += ' '; continue; } stack[stack.length - 1]--; }
      out += c; i++; continue;
    }
    if (c === '\\') { i += 2; continue; }
    if (c === '`') { mode = 'code'; i++; out += ' 0 '; continue; }
    if (c === '$' && n === '{') { stack.push(0); mode = 'code'; i += 2; out += ' '; continue; }
    i++;
  }
  const ids = new Set();
  for (const m of out.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const before = out.slice(0, m.index).trimEnd(), after = out.slice(m.index + m[0].length).trimStart();
    if (before.endsWith('.') && !before.endsWith('...')) continue;
    if (after.startsWith(':') && !after.startsWith('::') && /[{,]$/.test(before)) continue;
    ids.add(m[0]);
  }
  return ids;
}
// names a line declares at a given indent: function x, const/let x = …, const a = …, b = … (depth 0 only)
function declared(lines, indent) {
  const names = new Set(), pad = ' '.repeat(indent);
  for (const l of lines) {
    if (!l.startsWith(pad) || l[indent] === ' ') continue;
    let m = l.slice(indent).match(/^function\s+([A-Za-z_$][\w$]*)/);
    if (m) { names.add(m[1]); continue; }
    m = l.slice(indent).match(/^(?:const|let|var)\s+(.*)$/);
    if (!m) continue;
    let head = m[1];
    if (head.startsWith('{')) { head.slice(1, head.indexOf('}')).split(',').map(s => s.trim().split(/[:\s=]/).pop()).filter(Boolean).forEach(n => names.add(n)); continue; }
    let depth = 0, tok = '', expectName = true;
    for (const ch of head) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (depth === 0 && expectName && /[\w$]/.test(ch)) { tok += ch; continue; }
      if (expectName && tok) { names.add(tok); tok = ''; expectName = false; }
      if (depth === 0 && ch === ',') expectName = true;
      if (ch === '`' || ch === "'" || ch === '"') break;
    }
    if (tok) names.add(tok);
  }
  return names;
}

const bookLines = book.split('\n');
const bookDeclared = declared(bookLines, 2);
const bookUsed = codeIdentifiers(book);
let bad = 0;
for (const mod of mods) {
  const lines = fs.readFileSync(path.join(APP, mod), 'utf8').split('\n');
  const names = new Set([...declared(lines, 2), ...declared(lines, 4)]);
  names.delete('create');
  const needed = [...names].filter(n => bookUsed.has(n));
  const missing = needed.filter(n => !bookDeclared.has(n));
  console.log(`${mod}: declares ${names.size} names; book.js uses ${needed.length} of them; not handed back: ${missing.length ? missing.join(' ') : 'none'}`);
  if (missing.length) bad++;
}
process.exit(bad ? 1 : 0);
