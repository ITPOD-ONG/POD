/**
 * Test environment shared by the browser suites: which copy of the prototype to test and where Playwright is.
 *
 *   POD_APP           URL of the prototype's index.html (file:// or http://). Default: the index.html of this
 *                     working copy. Point it at a standalone export to test that export instead, e.g.
 *                     file:///<export folder>/mockups/concept-a-book-dragon-opus/index.html
 *   POD_REF_APP       Second URL for the A/B equivalence suite (the reference copy). No default.
 *   POD_NODE_MODULES  A node_modules folder that contains @playwright/test, for checkouts without their own
 *                     install (for example a Git worktree). Default: normal Node resolution from this folder.
 */
const path = require('path');
const { pathToFileURL } = require('url');

const DEFAULT_APP = pathToFileURL(path.resolve(__dirname, '..', '..', 'index.html')).href;
const stripQuery = u => u.replace(/[?#].*$/, '');

/** URL of the prototype under test, without a query string. */
function appUrl() { return stripQuery(process.env.POD_APP || DEFAULT_APP); }

/** URL of the reference prototype (A/B suites), or null when not configured. */
function refAppUrl() { return process.env.POD_REF_APP ? stripQuery(process.env.POD_REF_APP) : null; }

/** The @playwright/test module. */
function playwright() {
  const attempts = [
    () => require('@playwright/test'),
    () => process.env.POD_NODE_MODULES && require(path.join(process.env.POD_NODE_MODULES, '@playwright', 'test'))
  ];
  for (const attempt of attempts) {
    try { const m = attempt(); if (m) return m; } catch (e) { /* try the next location */ }
  }
  throw new Error('Playwright was not found. Run `pnpm install` at the repository root, or set POD_NODE_MODULES to a node_modules folder that contains @playwright/test.');
}

module.exports = { appUrl, refAppUrl, playwright };
