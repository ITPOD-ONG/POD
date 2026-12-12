/**
 * POD Design Lab · Opus prototype · module namespace contract: window.PODBOOK (app/namespace.js). Types only; see
 * storage.d.ts for what that means here.
 *
 * Every module split out of book.js registers one value with define() and reads the others with require(). The modules
 * are classic scripts (the prototype has to run from file://, where native ES modules do not load), so the <script>
 * order in index.html is the dependency order; require() throws with the module's name when that order is wrong.
 * docs/prototype/CODEBASE_MAP.md lists every module and what it exports.
 */
export interface PodBook {
  /** Registers a module value under a unique name and returns it. Throws when the name is already defined. */
  define<T>(name: string, value: T): T;
  /** Returns a registered module value. Throws when that module has not loaded yet. */
  require<T = unknown>(name: string): T;
  /** The registered module names, in load order. */
  list(): string[];
}
