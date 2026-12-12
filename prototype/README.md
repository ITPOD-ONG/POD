# POD prototype (Opus · Living Picture-Book Dragon)

The playable design prototype of POD's learning map: the learner's avatar and Podi, the dragon companion, travel the
"Română de la 0" world. Plain HTML, CSS and classic scripts: no build, no install, no network.

- **Open it:** double-click `index.html`, or run `pnpm.cmd run dev:prototype` at the repository root and open
  <http://127.0.0.1:8080/>.
- **Test it:** `pnpm.cmd run test:prototype` (unit tests and browser suites).
- **Export it:** `pnpm.cmd run export:prototype --out <a new folder outside the repository>`.

This folder holds what the page loads, its type contracts (`contracts/`) and this README. The frozen `shared/` core
also keeps its weather notes and the plush build tool (`docs/prototype/CODEBASE_MAP.md`). The guides are in
`docs/prototype/` (start with `docs/prototype/START_HERE.md`), the tests in `tests/prototype/` and the tools in
`tools/prototype/`.

| Folder | What is in it |
|---|---|
| `index.html`, `book.js` | The page and its composition root |
| `app/`, `i18n/`, `config/`, `ui/`, `art/`, `features/` | The modules (`PODBOOK.define`) |
| `roleplay/` | The conversation engine, its art and the Mama Manu scenario |
| `engines/` | Podi's dragon art, the living world, audio, art and interface libraries |
| `styles/` | The prototype's stylesheets |
| `assets/brand/`, `assets/fonts/` | The POD logo files, and the Baloo 2 font with its licence |
| `shared/` | The former Design Lab core, moved unchanged. Frozen: changing it needs the owner's approval. |
| `contracts/` | TypeScript types of the browser APIs and stored data (never loaded) |

It is a design prototype with synthetic data, not the product: the product is the Next.js application in `src/`.
Read the repository's `AGENTS.md` before changing anything.
