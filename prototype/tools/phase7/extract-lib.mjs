// Phase 7 extraction helpers shared by the later extraction scripts (Batch D step 2 onwards).
// The method: code moves between files as text. A script checks every anchor and the layout around it, computes which
// identifiers the moved code uses that the source file declares (each must be provided explicitly), and writes
// nothing unless every check passes. See tools/phase7/README.md.
import fs from 'node:fs';
import path from 'node:path';

export const expect = (cond, msg) => { if (!cond) throw new Error('check failed: ' + msg); };
export const indent = (arr, n) => arr.map(l => (l ? ' '.repeat(n) + l : l));
/** Exact text replacement that must match exactly once. */
export const once = (text, from, to, what) => {
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error(`${what}: "${from.slice(0, 70)}" found ${n} times`);
  return text.replace(from, () => to);
};
export const lineCount = t => t.split('\n').length - (t.endsWith('\n') ? 1 : 0);

const REGEX_AFTER = /[(,=:[!&|?{};+\-*%<>~^]$/, REGEX_KEYWORD = /(^|[^\w$])(return|typeof|case|in|of|delete|void|throw|new|else|do)$/;
function skipRegex(text, i) {   // i at the opening "/"; returns the index after the flags
  let cls = false; i++;
  while (i < text.length && (text[i] !== '/' || cls)) { if (text[i] === '\\') i++; else if (text[i] === '[') cls = true; else if (text[i] === ']') cls = false; i++; }
  i++; while (/[a-z]/.test(text[i] || '')) i++;
  return i;
}
/** The code of `text` with comments removed and string, template and regex text replaced by ` 0 ` (`${…}` kept). */
export function codeOnly(text) {
  let out = '', i = 0, mode = 'code';
  const stack = [];
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (mode === 'code') {
      if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/') { const prev = out.trimEnd(); if (!prev || REGEX_KEYWORD.test(prev) || REGEX_AFTER.test(prev)) { i = skipRegex(text, i); out += ' 0 '; continue; } }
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
  return out;
}
/** Identifiers used as code (not in comments, string text, template text, regex literals, property names or keys). */
export function codeIdentifiers(text) {
  const out = codeOnly(text);
  const ids = new Set();
  for (const m of out.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const before = out.slice(0, m.index).trimEnd(), after = out.slice(m.index + m[0].length).trimStart();
    if (before.endsWith('.') && !before.endsWith('...')) continue;
    if (after.startsWith(':') && !after.startsWith('::') && /[{,]$/.test(before)) continue;
    ids.add(m[0]);
  }
  return ids;
}
/** Line numbers (1-based, in `text`) where `name` is used outside every brace scope that declares
 *  `const <name> = <getter>();` (by default `const P = core();`). Used to prove that a moved function reads a late-bound
 *  handle (the core, the roleplay host, the roleplay UI) before using it. */
export function freeCoreUses(text, name = 'P', getter = 'core') {
  const bad = [], scopes = [false], tpl = [], decl = `const ${name} = ${getter}();`;
  let out = '', i = 0, mode = 'code';
  const lineAt = k => text.slice(0, k).split('\n').length;
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (mode === 'tpl') {
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { mode = 'code'; i++; out += ' 0 '; continue; }
      if (c === '$' && n === '{') { tpl.push(0); mode = 'code'; i += 2; out += ' ('; continue; }
      i++; continue;
    }
    if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
    if (c === '/') { const prev = out.trimEnd(); if (!prev || REGEX_KEYWORD.test(prev) || REGEX_AFTER.test(prev)) { i = skipRegex(text, i); out += ' 0 '; continue; } }
    if (c === "'" || c === '"') { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === '\\') i++; i++; } i++; out += ' 0 '; continue; }
    if (c === '`') { mode = 'tpl'; i++; continue; }
    if (c === '{') { if (tpl.length) tpl[tpl.length - 1]++; scopes.push(false); out += c; i++; continue; }
    if (c === '}') {
      if (tpl.length && tpl[tpl.length - 1] === 0) { tpl.pop(); mode = 'tpl'; i++; out += ') '; continue; }
      if (tpl.length) tpl[tpl.length - 1]--;
      scopes.pop(); out += c; i++; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i; while (j < text.length && /[\w$]/.test(text[j])) j++;
      const id = text.slice(i, j), before = out.trimEnd();
      if (id === 'const' && text.startsWith(decl, i)) scopes[scopes.length - 1] = true;
      if (id === name && !(before.endsWith('.') && !before.endsWith('...'))) {
        const isKey = text.slice(j).trimStart().startsWith(':') && /[{,]$/.test(before);
        if (!isKey && !scopes.some(Boolean)) bad.push(lineAt(i));
      }
      out += id; i = j; continue;
    }
    out += c; i++;
  }
  return bad;
}
/** Top-level names a file declares at the given indent (2: inside one IIFE), multi-line destructures included. */
export function topLevelNames(all, pad = 2) {
  const names = new Map(), sp = ' '.repeat(pad);
  const fnRe = new RegExp(`^${sp}(?:async\\s+)?(?:function\\*?|class)\\s+([A-Za-z_$][\\w$]*)`), varRe = new RegExp(`^${sp}(?:const|let|var)\\s+(.*)$`);
  all.forEach((l, i) => {
    let m = l.match(fnRe);
    if (m) { names.set(m[1], i); return; }
    m = l.match(varRe);
    if (!m) return;
    let head = m[1];
    if (head.startsWith('{')) {
      for (let j = i + 1; !head.includes('}') && j < all.length; j++) head += ' ' + all[j];
      head.slice(1, head.indexOf('}')).split(',').map(s => s.trim().split(/[:\s=]/).pop()).filter(Boolean).forEach(n => names.set(n, i));
      return;
    }
    let depth = 0, tok = '', expectName = true;
    for (const ch of head) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (depth === 0 && expectName && /[\w$]/.test(ch)) { tok += ch; continue; }
      if (expectName && tok) { names.set(tok, i); tok = ''; expectName = false; }
      if (depth === 0 && ch === ',') expectName = true;
      if (ch === '`' || ch === "'" || ch === '"') break;
    }
    if (tok) names.set(tok, i);
  });
  return names;
}

/** A line editor over one source file (LF only). */
export function editor(file) {
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes('\r')) throw new Error(`${file} has CR characters; expected LF only`);
  const ed = { file, lines: src.split('\n') };
  /** The index of the one line that starts (after indentation) with `start`. */
  ed.findIn = (start, from = 0) => {
    const hits = [];
    ed.lines.forEach((l, i) => { if (i >= from && l.trim().startsWith(start)) hits.push(i); });
    if (hits.length !== 1) throw new Error(`anchor "${start}" found ${hits.length} times`);
    return hits[0];
  };
  ed.take = (a, b) => ed.lines.slice(a, b + 1);
  ed.replace = (a, b, newLines) => { ed.lines = [...ed.lines.slice(0, a), ...newLines, ...ed.lines.slice(b + 1)]; };
  ed.insertAfter = (i, newLines) => { ed.lines.splice(i + 1, 0, ...newLines); };
  ed.text = () => ed.lines.join('\n');
  /** Every identifier the block uses that this file declares at its top level must be provided, declared by the block
   *  itself, or a named local shadow (declared inside the block). Every provided name must be used. A shadow is a name,
   *  checked as `const|let <name> =`, or [name, regex] for one declared another way (a parameter, a destructure). */
  ed.checkDeps = (what, blockText, provided, declaredHere, localShadows = [], pad = 2) => {
    const book = topLevelNames(ed.lines, pad), used = codeIdentifiers(blockText);
    const shadows = localShadows.map(s => (Array.isArray(s) ? s : [s, new RegExp(`(const|let)\\s+${s}\\s*=`)]));
    shadows.forEach(([n, re]) => expect(re.test(blockText), `${what}: ${n} is declared locally`));
    const shadowNames = shadows.map(([n]) => n);
    const missing = [...used].filter(x => book.has(x) && !declaredHere.includes(x) && !provided.includes(x) && !shadowNames.includes(x));
    if (missing.length) throw new Error(`${what}: uses names that are not provided: ${missing.join(', ')}`);
    const unused = provided.filter(x => !used.has(x));
    if (unused.length) throw new Error(`${what}: provides names it does not use: ${unused.join(', ')}`);
    return used;
  };
  return ed;
}

/** Collects new files as <path>.next and renames them only in commit(), after every check passed. */
export function writer(APP) {
  const files = [];
  return {
    add(rel, text) { fs.mkdirSync(path.dirname(path.join(APP, rel)), { recursive: true }); fs.writeFileSync(path.join(APP, rel + '.next'), text); files.push(rel); },
    commit() { for (const rel of files) fs.renameSync(path.join(APP, rel + '.next'), path.join(APP, rel)); },
    files
  };
}
