#!/usr/bin/env node
/**
 * Source inventory for the Opus prototype and the shared Design Lab runtime it loads.
 * Prints Markdown tables (sizes, line density, globals, listeners, timers, loops, storage keys, CSS cost signals),
 * used for the architecture audit and to compare the codebase before and after a refactoring batch.
 *
 *   node design/mockups/concept-a-book-dragon-opus/tools/audit-inventory.mjs [--json]
 *
 * Counts are lexical (regular expressions over the source), so treat them as indicators, not exact call counts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHARED = path.resolve(APP, '..', 'shared');
const asJson = process.argv.includes('--json');

/** Runtime files in index.html load order (CSS first), then anything else under the app folder. */
function runtimeFiles() {
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g)].map(m => path.resolve(APP, m[1]));
  return [...new Set(refs)].filter(f => fs.existsSync(f));
}

const GLOBALS = ['POD', 'PODI', 'AVATAR', 'PODWEATHER', 'PODTALK', 'DRAGON', 'PODLIFE', 'PODPLUS', 'PODAUDIO', 'PODGUI', 'PODRP', 'PODBOOK'];
const count = (text, re) => (text.match(re) || []).length;

/** Source without block comments and whole-line // comments (string contents such as URLs are left alone). */
const code = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

function jsStats(text) {
  const src = code(text);
  const defines = [...src.matchAll(/window\.([A-Z][A-Z0-9_]*)\s*=(?!=)/g)].map(m => m[1]);
  // A use is NAME.member, or window.NAME that is not an assignment (window.PODRP && …, window.PODAUDIO ? … : …).
  const uses = GLOBALS.filter(g => !defines.includes(g) &&
    new RegExp(`(?<![\\w.])${g}\\.|window\\.${g}\\b(?!\\s*=(?!=))`).test(src));
  return {
    defines: [...new Set(defines)], uses,
    listeners: count(text, /addEventListener\(/g), timeouts: count(text, /setTimeout\(/g), intervals: count(text, /setInterval\(/g),
    raf: count(text, /requestAnimationFrame\(/g), observers: count(text, /new (?:Intersection|Resize|Mutation)Observer/g),
    storageKeys: [...new Set([...text.matchAll(/(?:const\s+\w*KEY\w*\s*=\s*)'([^']+)'/g)].map(m => m[1]))],
    innerHTML: count(text, /\.innerHTML\s*=/g), random: count(text, /Math\.random\(/g)
  };
}

function cssStats(text) {
  const noComments = text.replace(/\/\*[\s\S]*?\*\//g, '');
  return {
    rules: count(noComments, /\{/g), media: count(noComments, /@media/g), keyframes: count(noComments, /@keyframes/g),
    infinite: count(noComments, /\binfinite\b/g), filters: count(noComments, /(?<!backdrop-)filter\s*:/g),
    backdrop: count(noComments, /backdrop-filter\s*:/g), important: count(noComments, /!important/g),
    customProps: count(noComments, /(?:^|[;{\s])--[\w-]+\s*:/g), willChange: count(noComments, /will-change/g)
  };
}

const rows = runtimeFiles().map(file => {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split('\n');
  const rel = path.relative(path.resolve(APP, '..'), file).split(path.sep).join('/');
  const base = { file: rel, bytes: Buffer.byteLength(text), lines: lines.length - (text.endsWith('\n') ? 1 : 0),
    maxLine: Math.max(...lines.map(l => l.length)), avgLine: Math.round(Buffer.byteLength(text) / lines.length) };
  return file.endsWith('.css') ? { ...base, kind: 'css', ...cssStats(text) } : { ...base, kind: 'js', ...jsStats(text) };
});

if (asJson) { console.log(JSON.stringify(rows, null, 2)); process.exit(0); }

const kb = n => (n / 1024).toFixed(1);
const js = rows.filter(r => r.kind === 'js'), css = rows.filter(r => r.kind === 'css');
console.log('### JavaScript (index.html load order)\n');
console.log('| File | KB | Lines | Avg/max line | Defines | Uses | Listeners | setTimeout | setInterval | rAF | Observers | innerHTML= | Storage keys |');
console.log('|---|--:|--:|--:|---|---|--:|--:|--:|--:|--:|--:|---|');
for (const r of js) console.log(`| ${r.file} | ${kb(r.bytes)} | ${r.lines} | ${r.avgLine}/${r.maxLine} | ${r.defines.join(', ') || '–'} | ${r.uses.join(', ') || '–'} | ${r.listeners} | ${r.timeouts} | ${r.intervals} | ${r.raf} | ${r.observers} | ${r.innerHTML} | ${r.storageKeys.join(', ') || '–'} |`);
console.log(`\nJS total: ${kb(js.reduce((s, r) => s + r.bytes, 0))} KB, ${js.reduce((s, r) => s + r.lines, 0)} lines\n`);
console.log('### CSS (cascade order)\n');
console.log('| File | KB | Lines | Avg/max line | Rule blocks | @media | @keyframes | infinite | filter | backdrop-filter | !important | custom props |');
console.log('|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|');
for (const r of css) console.log(`| ${r.file} | ${kb(r.bytes)} | ${r.lines} | ${r.avgLine}/${r.maxLine} | ${r.rules} | ${r.media} | ${r.keyframes} | ${r.infinite} | ${r.filters} | ${r.backdrop} | ${r.important} | ${r.customProps} |`);
console.log(`\nCSS total: ${kb(css.reduce((s, r) => s + r.bytes, 0))} KB, ${css.reduce((s, r) => s + r.lines, 0)} lines`);
