// Read-only: for a block of book.js (from the first line starting with <start> to the line before the first line
// starting with <stop>), print the top-level names it declares, the book.js names it uses (its dependencies), and
// which of its names the rest of book.js uses (what a module would have to export). Code-only identifiers: comments,
// string text and template text are ignored, `${…}` expressions are read; property names and object keys are skipped.
// Works on any file whose code sits in one IIFE indented by two spaces (book.js, roleplay/rp-engine.js). The marker
// texts are matched against lines with their indentation removed.
//   node deps-of.mjs <book.js> "<start line text>" "<stop line text>"
import fs from 'node:fs';

const [file, startText, stopText] = process.argv.slice(2);
const all = fs.readFileSync(file, 'utf8').split('\n');
const a = all.findIndex(l => l.trimStart().startsWith(startText));
const b = all.findIndex((l, i) => i > a && l.trimStart().startsWith(stopText));
if (a < 0 || b < 0) throw new Error(`markers not found: start ${a}, stop ${b}`);

function codeIdentifiers(text) {
  let out = '', i = 0, mode = 'code';
  const stack = [];
  const regexAllowed = () => {   // a "/" starts a regex literal after an operator, an opening bracket or a keyword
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
      if (c === '/' && regexAllowed()) {   // skip the regex literal and its flags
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
    if (after.startsWith(':') && /[{,]$/.test(before)) continue;
    ids.add(m[0]);
  }
  return ids;
}
function topLevel(lines, offset = 0) {
  const names = new Map();
  lines.forEach((l, i) => {
    let m = l.match(/^  (?:async\s+)?function\s+([A-Za-z_$][\w$]*)/);
    if (m) { names.set(m[1], { line: i + offset, kind: 'function' }); return; }
    m = l.match(/^  class\s+([A-Za-z_$][\w$]*)/);
    if (m) { names.set(m[1], { line: i + offset, kind: 'class' }); return; }
    m = l.match(/^  (const|let|var)\s+(.*)$/);
    if (!m) return;
    let head = m[2];
    if (head.startsWith('{')) {
      for (let j = i + 1; !head.includes('}') && j < lines.length; j++) head += ' ' + lines[j];
      head.slice(1, head.indexOf('}')).split(',').map(s => s.trim().split(/[:\s=]/).pop()).filter(Boolean).forEach(x => names.set(x, { line: i + offset, kind: m[1] }));
      return;
    }
    let depth = 0, tok = '', expectName = true;
    for (const ch of head) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (ch === '`' || ch === "'" || ch === '"') break;
      if (depth === 0 && expectName && /[\w$]/.test(ch)) { tok += ch; continue; }
      if (expectName && tok) { names.set(tok, { line: i + offset, kind: m[1] }); tok = ''; expectName = false; }
      if (depth === 0 && ch === ',') expectName = true;
    }
    if (tok) names.set(tok, { line: i + offset, kind: m[1] });
  });
  return names;
}
const book = topLevel(all);
const block = all.slice(a, b);
const own = topLevel(block, a);
const used = codeIdentifiers(block.join('\n'));
const deps = [...used].filter(x => book.has(x) && !own.has(x)).sort();
const rest = [...all.slice(0, a), ...all.slice(b)].join('\n');
const restIds = codeIdentifiers(rest);
const restWords = rest.replace(/\/\*[\s\S]*?\*\//g, '');   // safety net: plain whole-word search (may over-include)
const exports = [...own.keys()].filter(x => restIds.has(x) || new RegExp(`(?<![\\w$.])${x.replace(/\$/g, '\\$')}(?![\\w$])`).test(restWords));
const viaWordsOnly = exports.filter(x => !restIds.has(x));
if (viaWordsOnly.length) console.log(`(found only by the plain word search, check by hand: ${viaWordsOnly.join(' ')})`);
const fmt = x => { const d = book.get(x); return `${x}${d.kind === 'let' ? '(let)' : ''}${d.line > a ? '(after)' : ''}`; };
console.log(`block lines ${a + 1}-${b} (${b - a} lines)`);
console.log(`declares (${own.size}): ${[...own.keys()].join(' ')}`);
console.log(`uses from book.js (${deps.length}): ${deps.map(fmt).join(' ')}`);
console.log(`used by the rest of book.js (${exports.length}): ${exports.join(' ')}`);
