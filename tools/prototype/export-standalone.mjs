#!/usr/bin/env node
/**
 * Standalone export of the Opus prototype (Concept A · Living Picture-Book Dragon · Opus).
 *
 * Copies the allowlisted runtime files (export-allowlist.mjs) from the prototype folder into a self-contained
 * static folder that runs from file:// or from any static web server. The prototype's layout is kept, so no
 * file is rewritten: every exported runtime file is byte-identical to its source, and the export's index.html is
 * the prototype itself.
 *
 * Usage (from the repository root, Windows or macOS):
 *   node tools/prototype/export-standalone.mjs --out <folder> [options]
 *   pnpm.cmd run export:prototype --out <folder> [options]
 *
 * Options:
 *   --out <dir>        Export folder (required). Must be outside the repository.
 *   --source <dir>     The prototype folder to read. Default: this repository's prototype/ folder.
 *   --query <string>   Also write start.html, which opens the prototype with this query string, e.g.
 *                      "world=ro0&lang=ro". Default: none (index.html starts on the world-selection screen,
 *                      in Hungarian).
 *   --force            Replace an existing export. Refused unless the folder holds only a previous export.
 *   --readonly         Mark the exported files read-only (immutable reference copies).
 *   --dry-run          Build and validate in a temporary folder only; write nothing to --out.
 *
 * Nothing is published. Deployment is always a separate, deliberate step.
 *
 * Validation (the export is refused, and --out left untouched, if any check fails):
 *   - every allowlisted file exists; nothing outside the allowlist is exported;
 *   - every src/href in the entry page and every url() in a stylesheet resolves inside the export;
 *   - no runtime file contains an email address, a credential-like assignment, a Windows drive path or a
 *     /reference/ path.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOL_VERSION = 2;   // v2: prototype/ layout (Phase 7.1); v1 exported the Design Lab layout
const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SOURCE = path.resolve(TOOL_DIR, '..', '..', 'prototype');
const MANIFEST_NAME = 'EXPORT-MANIFEST.json';
const START_PAGE = 'start.html';   // only with --query

const FORBIDDEN = [
  ['email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.(?:com|net|org|ro|hu|io)\b/g],
  ['credential-like assignment', /(?:api[_-]?key|secret|password|access[_-]?token)\s*[:=]/gi],
  ['Windows drive path', /(?<![-\w])[A-Za-z]:\\+[A-Za-z][\w .-]*\\/g],
  ['private /reference/ path', /\/reference\//gi]
];

function parseArgs(argv) {
  const opts = { source: DEFAULT_SOURCE, query: '', force: false, readonly: false, dryRun: false, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => { if (i + 1 >= argv.length) fail(`${a} needs a value`); return argv[++i]; };
    if (a === '--out') opts.out = path.resolve(value());
    else if (a === '--source') opts.source = path.resolve(value());
    else if (a === '--query') opts.query = value().replace(/^\?/, '');
    else if (a === '--force') opts.force = true;
    else if (a === '--readonly') opts.readonly = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--help' || a === '-h') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]); process.exit(0); }
    else fail(`unknown option ${a} (try --help)`);
  }
  if (!opts.out && !opts.dryRun) fail('--out <folder> is required');
  return opts;
}

function fail(msg) {
  console.error(`EXPORT FAILED: ${msg}`);
  process.exit(1);
}

const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const toPosix = p => p.split(path.sep).join('/');
const isInside = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};

function repoRootOf(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return null; }
}

/** Commit, branch and the number of uncommitted (modified or untracked) files under the source folder. */
function gitInfo(dir) {
  try {
    const run = args => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const pending = run(['status', '--porcelain=v1', '-uall', '--', '.']).split('\n').filter(Boolean).length;
    return { commit: run(['rev-parse', 'HEAD']), branch: run(['rev-parse', '--abbrev-ref', 'HEAD']), uncommittedFilesUnderSource: pending };
  } catch { return null; }
}

/** Resolve the export file list: explicit files plus the files of the allowlisted asset folders. */
function collectFiles(source, allow) {
  const files = new Set();
  for (const rel of allow.files) {
    const abs = path.join(source, rel);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) fail(`allowlisted file is missing: ${rel}`);
    files.add(rel);
  }
  for (const { dir, ext } of allow.assetDirs || []) {
    const abs = path.join(source, dir);
    if (!fs.existsSync(abs)) fail(`allowlisted asset folder is missing: ${dir}`);
    for (const name of fs.readdirSync(abs).sort()) {
      const full = path.join(abs, name);
      if (fs.statSync(full).isFile() && ext.includes(path.extname(name).toLowerCase())) files.add(`${dir}/${name}`);
    }
  }
  return [...files].sort();
}

/** Local references (src/href in HTML, url() in CSS), resolved relative to the referencing file. */
function localRefs(rel, text) {
  const out = [];
  const add = ref => {
    if (!ref || /^(?:[a-z]+:|#|\/\/|data:)/i.test(ref)) return;
    const clean = ref.split(/[?#]/)[0];
    if (clean) out.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel), clean)));
  };
  if (rel.endsWith('.html')) for (const m of text.matchAll(/\b(?:src|href)\s*=\s*"([^"]+)"/g)) add(m[1]);
  if (rel.endsWith('.css')) for (const m of text.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) add(m[2]);
  return out;
}

function validate(stage, files, allow) {
  const problems = [];
  const set = new Set(files);
  for (const rel of files) {
    if (!/\.(?:html|css|js)$/.test(rel)) continue;
    const text = fs.readFileSync(path.join(stage, rel), 'utf8');
    for (const ref of localRefs(rel, text)) {
      if (ref.startsWith('..')) problems.push(`${rel}: reference escapes the export root -> ${ref}`);
      else if (!set.has(ref)) problems.push(`${rel}: references a file that is not exported -> ${ref}`);
    }
    for (const [label, re] of FORBIDDEN) {
      for (const m of text.matchAll(re)) problems.push(`${rel}: ${label} -> '${m[0]}'`);
    }
  }
  if (!set.has(allow.entry)) problems.push(`entry page is not in the allowlist: ${allow.entry}`);
  const stray = walk(stage).filter(rel => !set.has(rel) && rel !== START_PAGE && rel !== MANIFEST_NAME);
  for (const rel of stray) problems.push(`file outside the allowlist: ${rel}`);
  return problems;
}

function walk(root, base = root) {
  const out = [];
  for (const name of fs.readdirSync(root)) {
    const full = path.join(root, name);
    if (fs.statSync(full).isDirectory()) out.push(...walk(full, base));
    else out.push(toPosix(path.relative(base, full)));
  }
  return out.sort();
}

function redirectPage(entry, query) {
  const target = entry + (query ? `?${query}` : '');
  const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<!DOCTYPE html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<title>POD prototype</title>
</head>
<body>
<p><a href="${esc(target)}">POD prototype</a></p>
</body>
</html>
`;
}

/** Only replace a folder that holds nothing but a previous export (its manifest lists every file). */
function assertReplaceable(out, force) {
  if (!fs.existsSync(out)) return;
  const entries = fs.readdirSync(out);
  if (!entries.length) return;
  const manifestPath = path.join(out, MANIFEST_NAME);
  if (!fs.existsSync(manifestPath)) fail(`${out} is not empty and is not a previous export (no ${MANIFEST_NAME}); refusing to touch it`);
  if (!force) fail(`${out} already holds an export; pass --force to replace it`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const known = new Set([...Object.keys(manifest.files || {}), 'index.html', START_PAGE, MANIFEST_NAME]);
  const stray = walk(out).filter(rel => !known.has(rel));
  if (stray.length) fail(`${out} contains files that are not part of the previous export; refusing to replace it:\n  ${stray.join('\n  ')}`);
}

function emptyFolder(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    makeWritable(full);
    fs.rmSync(full, { recursive: true, force: true });
  }
}

function makeWritable(p) {
  const st = fs.lstatSync(p);
  if (st.isDirectory()) for (const n of fs.readdirSync(p)) makeWritable(path.join(p, n));
  else fs.chmodSync(p, 0o644);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(opts.source, 'index.html')) || !fs.existsSync(path.join(opts.source, 'shared', 'core.js'))) fail(`not a prototype folder (index.html and shared/core.js expected): ${opts.source}`);
  const allow = (await import(pathToFileURL(path.join(TOOL_DIR, 'export-allowlist.mjs')).href)).default;

  const repo = repoRootOf(opts.source);
  if (opts.out && repo && isInside(opts.out, path.resolve(repo))) fail(`the export folder must be outside the repository (${repo})`);
  if (opts.out && !opts.dryRun) assertReplaceable(opts.out, opts.force);

  const files = collectFiles(opts.source, allow);
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-opus-export-'));
  try {
    const manifest = {
      tool: `export-standalone.mjs v${TOOL_VERSION}`,
      exportedAt: new Date().toISOString(),
      entry: allow.entry,
      query: opts.query,
      git: gitInfo(opts.source),
      files: {}
    };
    for (const rel of files) {
      const buf = fs.readFileSync(path.join(opts.source, rel));
      const dest = path.join(stage, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      manifest.files[rel] = { bytes: buf.length, sha256: sha256(buf) };
    }
    if (opts.query) fs.writeFileSync(path.join(stage, START_PAGE), redirectPage(allow.entry, opts.query));

    const problems = validate(stage, files, allow);
    if (problems.length) fail(`validation problems:\n  ${problems.join('\n  ')}`);
    fs.writeFileSync(path.join(stage, MANIFEST_NAME), JSON.stringify(manifest, null, 2) + '\n');

    const bytes = files.reduce((s, rel) => s + manifest.files[rel].bytes, 0);
    console.log(`validation ok: ${files.length} runtime files, ${(bytes / 1024).toFixed(0)} KB`);
    if (opts.dryRun) { console.log('dry run: nothing written'); return; }

    fs.mkdirSync(opts.out, { recursive: true });
    emptyFolder(opts.out);   // emptied rather than deleted, so an Explorer/Finder window on it does not block the export
    fs.cpSync(stage, opts.out, { recursive: true });
    if (opts.readonly) for (const rel of walk(opts.out)) fs.chmodSync(path.join(opts.out, rel), 0o444);
    console.log(`EXPORT OK -> ${opts.out}${opts.readonly ? ' (read-only)' : ''}`);
    console.log(`open ${path.join(opts.out, 'index.html')} or serve the folder over HTTP (node tools/prototype/serve.mjs --root <folder>)`);
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

main().catch(e => fail(e && e.stack || String(e)));
