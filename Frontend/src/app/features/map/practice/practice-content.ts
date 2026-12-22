import { InjectionToken } from '@angular/core';
import { defer, type Observable } from 'rxjs';
import type { PracticeLangs, PracticeRandom } from '../../../core/domain/practice/types';
import { validatePack, type ValidatedPack } from '../../../core/domain/practice/validate';

/**
 * Where the practice rounds come from. Today: the team's draft pack shipped with the app, loaded on demand and
 * validated like anything from outside (a round that cannot be played is left out and reported, never repaired).
 *
 * Hand-over point for the backend: once the API serves practice rounds, provide this token from a service that loads
 * them and passes the answer through validatePack(). Nothing else in Practice changes (docs/PRACTICE.md).
 */
export type PracticeContentSource = Readonly<{ load: () => Observable<ValidatedPack> }>;

export const PRACTICE_CONTENT = new InjectionToken<PracticeContentSource>('PRACTICE_CONTENT', {
  providedIn: 'root',
  factory: () => ({
    load: () =>
      defer(async () => {
        const { DRAFT_PACK, DRAFT_LEXICON } = await import('./content/draft-pack');
        const checked = validatePack(DRAFT_PACK, DRAFT_LEXICON);
        if (!checked) throw new Error('practice: the content pack is not well formed');
        return checked;
      }),
  }),
});

/** The random source of shuffles and recombined rounds. Tests provide a seeded one. */
export const PRACTICE_RANDOM = new InjectionToken<PracticeRandom>('PRACTICE_RANDOM', {
  providedIn: 'root',
  factory: () => Math.random,
});

/**
 * Recordings of the target language, for when approved human recordings exist (D-012 forbids synthetic speech, so
 * nothing is ever spoken by the device). Today there are none: `has()` answers false and the games say so.
 */
export type PracticeVoice = Readonly<{
  /** Whether a recording exists for this text. */
  has: (text: string) => boolean;
  play: (texts: readonly string[]) => void;
  stop: () => void;
}>;

export const PRACTICE_VOICE = new InjectionToken<PracticeVoice>('PRACTICE_VOICE', {
  providedIn: 'root',
  factory: () => ({ has: () => false, play: () => undefined, stop: () => undefined }),
});

const WORLD_LANGS: Readonly<Record<string, PracticeLangs>> = {
  ro0: { target: 'ro', familiar: 'hu' },
};
const DEFAULT_LANGS: PracticeLangs = { target: 'ro', familiar: 'hu' };

/**
 * What a world teaches and which language its learners already know. It follows the world, never the interface
 * language: "Română de la 0" teaches Romanian to Hungarian speakers whichever language the menus are in.
 */
export const practiceLangs = (world: string): PracticeLangs => WORLD_LANGS[world] ?? DEFAULT_LANGS;
