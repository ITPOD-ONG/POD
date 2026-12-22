import { DRAFT_LEXICON } from './draft-lexicon';
import { DRAFT_ROUNDS } from './draft-rounds';

// The practice content shipped with the app until the API serves it: the team's Studio project, as drafts.
// Unvalidated on purpose: the practice session validates it like anything that comes from outside.

export const DRAFT_PACK = {
  id: 'expeditie_80_pod',
  title: 'Expediția lui Podi',
  version: 1,
  status: 'draft',
  origin:
    'Team-supplied draft: POD-Mini-Game-Studio.html, project "Expediția lui Podi" (id expeditie-80-pod, format pod.ministudio/1, approved: false), with the word tables of aventura-lui-podi-v1.zip.',
  rounds: DRAFT_ROUNDS,
} as const;

export { DRAFT_LEXICON };
