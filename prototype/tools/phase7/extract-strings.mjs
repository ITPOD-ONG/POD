// One-off Phase 7 Batch B step: move the HU/RO copy block of book.js (verbatim) into i18n/strings.js.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
const bookPath = path.join(APP, 'book.js');
const src = fs.readFileSync(bookPath, 'utf8');
if (src.includes('\r')) throw new Error('book.js has CR characters; expected LF only');
const lines = src.split('\n');

// 1-based: line 16 is the section comment, 17 opens STR, 272 closes the last Object.assign, 273 is blank.
const first = 16, last = 272;
if (!lines[first - 1].includes('copy (extends shared HU/RO)')) throw new Error('unexpected line 16: ' + lines[first - 1]);
if (lines[first].trim() !== 'const STR = {') throw new Error('unexpected line 17: ' + lines[first]);
if (lines[last - 1].trim() !== '});') throw new Error('unexpected line 272: ' + lines[last - 1]);
if (lines[last].trim() !== '' || !lines[last + 1].startsWith('  const WORLDS = [')) throw new Error('unexpected lines 273/274');

const block = lines.slice(first, last); // lines 17..272 (without the section comment)
const header = `/*
 * POD Design Lab · Opus prototype · interface copy (HU/RO) of the Living Picture-Book world.
 * Moved verbatim from book.js in Phase 7 (Batch B). Edit wording here; keys are referenced from book.js as P.t('key').
 *
 * These strings extend the shared HU/RO copy in ../shared/core.js and never replace it: book.js passes this object to
 * POD.register({ strings }) and the core merges each language into its own table. Placeholders {0}, {1} are filled
 * by P.t(key, a, b). Keep every key in both languages and keep Romanian and Hungarian diacritics as written
 * (ă â î ș ț / á é í ó ö ő ú ü ű); the POD Baloo font covers all of them.
 *
 * Module: PODBOOK.define('i18n/strings', { hu: {...}, ro: {...} })
 */
(function () {
  'use strict';
`;
const footer = `
  PODBOOK.define('i18n/strings', STR);
})();
`;
fs.mkdirSync(path.join(APP, 'i18n'), { recursive: true });
fs.writeFileSync(path.join(APP, 'i18n', 'strings.js'), header + block.join('\n') + '\n' + footer);

const replacement = [
  '  /* ================================================================== copy (extends shared HU/RO): i18n/strings.js */',
  "  const STR = PODBOOK.require('i18n/strings');"
];
const out = [...lines.slice(0, first - 1), ...replacement, ...lines.slice(last)];
fs.writeFileSync(bookPath, out.join('\n'));
console.log('moved lines', first + 1, '-', last, '(' + block.length + ' lines) to i18n/strings.js; book.js now', out.length - (out[out.length - 1] === '' ? 1 : 0), 'lines');
