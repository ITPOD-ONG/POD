// Where the parity tools find the app and the prototype, relative to this folder (Frontend/tools/parity).
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
/** The Frontend project folder. */
export const FRONTEND = resolve(here, '../..').replace(/\\/g, '/');
/** Screenshots and captures; git-ignored. */
export const OUT = resolve(here, 'out').replace(/\\/g, '/');
/**
 * The prototype's read-only reference export (docs/prototype/TESTING.md, "Making a reference copy"), outside the
 * repository: by default ../pod-reference next to the repository, or POD_REFERENCE.
 */
export const REFERENCE = pathToFileURL(
  process.env.POD_REFERENCE || resolve(FRONTEND, '../../pod-reference/index.html'),
).href;
