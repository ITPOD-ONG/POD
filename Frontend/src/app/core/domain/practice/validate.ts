import { z } from 'zod';
import { roundSignature } from './generators';
import { routeCells } from './games/traseu';
import {
  CAT_PLACES,
  DIRECTIONS,
  MIX_IDS,
  PRACTICE_GAME_IDS,
  PRODUCT_IDS,
  COLOUR_THINGS,
  SYLLABLE_PICTURES,
} from './types';
import type { PracticeGameId, PracticeLexicon, PracticePack, PracticeRound } from './types';

// Checks a content pack before any of it is played. Nothing is trusted as it comes and nothing is dropped in silence:
// a round that cannot be played is left out AND reported (severity "error"); a round that can be played but looks
// wrong for teaching is served AND reported (severity "warning"). The limits restate the supplied prototype's own
// validation (source: 12-validate.js), plus the checks it lacked.

export type PracticeIssue = Readonly<{
  code: string;
  severity: 'error' | 'warning';
  /** The round, or null for the pack itself. */
  roundId: string | null;
  game: PracticeGameId | null;
  detail: string;
}>;

export type ValidatedPack = Readonly<{ pack: PracticePack; issues: readonly PracticeIssue[] }>;

const id = z.string().regex(/^[a-z][a-z0-9_]*$/u);
const text = z.string().trim().min(1).max(120);
const word = z.string().trim().min(1).max(48);
const base = {
  id,
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  status: z.enum(['draft', 'approved']),
  source: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('studio'),
      position: z.number().int().positive(),
      lines: z.string(),
    }),
    z.object({ kind: z.literal('generated') }),
  ]),
};
const pairs = z.array(z.object({ id, ro: word, hu: word }));
const choices = z
  .array(
    z.object({
      id,
      text,
      note: z.enum(['agreement', 'first-plan', 'first-hour']).optional(),
    }),
  )
  .length(3);
const both = <T extends z.ZodType>(shape: T) => z.object({ ro: shape, hu: shape });
const syllables = z.object({
  syllables: z.array(z.string().min(1).max(7)).min(2).max(5),
  extra: z.array(z.string().min(1).max(7)).max(6),
});

const roundSchema: z.ZodType<PracticeRound> = z.discriminatedUnion('game', [
  z.object({
    ...base,
    game: z.literal('pisica'),
    places: z.array(z.enum(CAT_PLACES)).min(1).max(8),
  }),
  z.object({ ...base, game: z.literal('fire'), pairs: pairs.min(2).max(7) }),
  z.object({
    ...base,
    game: z.literal('traseu'),
    start: z.number().int().min(0).max(15),
    steps: z.array(z.enum(DIRECTIONS)).min(1).max(8),
    trees: z.array(z.number().int().min(0).max(15)).max(12),
  }),
  z.object({
    ...base,
    game: z.literal('piata'),
    items: z.array(z.enum(PRODUCT_IDS)).min(1).max(8),
  }),
  z.object({
    ...base,
    game: z.literal('silabe'),
    picture: z.enum(SYLLABLE_PICTURES),
    word: both(syllables),
  }),
  z.object({
    ...base,
    game: z.literal('culori'),
    goal: z.enum(MIX_IDS),
    thing: z.enum(COLOUR_THINGS),
    text: both(z.object({ sentence: text, choices, answerId: id })),
  }),
  z.object({
    ...base,
    game: z.literal('radio'),
    items: z.array(z.enum(PRODUCT_IDS)).min(1).max(8),
  }),
  z.object({
    ...base,
    game: z.literal('mesaj'),
    text: both(z.object({ first: text, correction: text, choices, answerId: id, hint: text })),
  }),
  z.object({ ...base, game: z.literal('scris'), pairs: pairs.min(1).max(7) }),
]);

const packSchema = z.object({
  id,
  title: z.string().min(1),
  version: z.number().int().positive(),
  status: z.enum(['draft', 'approved']),
  origin: z.string().min(1),
  rounds: z.array(z.unknown()),
});

const distinct = (values: readonly string[]) => new Set(values).size === values.length;

/** What makes a well-formed round impossible to play. An empty list means it can be served. */
function impossible(round: PracticeRound, lexicon: PracticeLexicon): string[] {
  const problems: string[] = [];
  const fail = (code: string, when: boolean) => {
    if (when) problems.push(code);
  };
  switch (round.game) {
    case 'fire':
    case 'scris':
      fail('pairs_ids_repeat', !distinct(round.pairs.map((pair) => pair.id)));
      fail('pairs_words_repeat', !distinct(round.pairs.map((pair) => pair.ro)));
      fail('pairs_words_repeat', !distinct(round.pairs.map((pair) => pair.hu)));
      break;
    case 'traseu': {
      const cells = routeCells(round);
      fail('route_blocked', cells === null);
      fail('route_returns_to_start', cells?.[cells.length - 1] === round.start);
      break;
    }
    case 'piata':
      fail(
        'product_without_plural',
        round.items.some((item) => lexicon.products[item].roMany === null),
      );
      break;
    case 'radio':
      fail('too_many_pictures', new Set(round.items).size > 4);
      break;
    case 'culori':
    case 'mesaj':
      if (round.game === 'culori') {
        // The easel shows `thing`: a sentence about something else would sit under the wrong picture.
        const thing = lexicon.colourObjects.find((object) => object.id === round.thing);
        fail(
          'picture_not_in_sentence',
          !thing ||
            !round.text.ro.sentence.startsWith(thing.ro) ||
            !round.text.hu.sentence.startsWith(thing.hu),
        );
      }
      for (const lang of ['ro', 'hu'] as const) {
        const part = round.text[lang];
        fail('choices_repeat', !distinct(part.choices.map((choice) => choice.id)));
        fail('choices_repeat', !distinct(part.choices.map((choice) => choice.text)));
        fail('answer_missing', !part.choices.some((choice) => choice.id === part.answerId));
        fail('gap_missing', round.game === 'culori' && !round.text[lang].sentence.includes('___'));
      }
      break;
    case 'pisica':
    case 'silabe':
      break;
  }
  return [...new Set(problems)];
}

/** What a playable round should be looked at for by the teaching team. */
function doubtful(round: PracticeRound): string[] {
  const notes: string[] = [];
  if (
    round.game === 'pisica' &&
    round.places.some((place, i) => i > 0 && place === round.places[i - 1])
  ) {
    notes.push('same_place_twice_in_a_row');
  }
  if (round.game === 'traseu') {
    const cells = routeCells(round) ?? [];
    const goal = cells[cells.length - 1];
    const beside = [1, -1, 4, -4].some((delta) => round.start + delta === goal);
    if (round.steps.length >= 3 && beside) notes.push('goal_beside_start');
    if (new Set(cells).size !== cells.length) notes.push('route_crosses_itself');
  }
  if (round.game === 'radio' && new Set(round.items).size === 1 && round.items.length > 1) {
    notes.push('one_word_repeated');
  }
  return notes;
}

/**
 * Validates unknown input as a practice pack. Never throws. The returned pack holds only the rounds that can be
 * played; every round left out and every doubtful round is in the issue list, in the order of the input.
 */
export function validatePack(input: unknown, lexicon: PracticeLexicon): ValidatedPack | null {
  const parsed = packSchema.safeParse(input);
  if (!parsed.success) return null;
  const issues: PracticeIssue[] = [];
  const rounds: PracticeRound[] = [];
  const ids = new Set<string>();
  const signatures = new Map<string, string>();
  parsed.data.rounds.forEach((raw, index) => {
    const round = roundSchema.safeParse(raw);
    const named = z.object({ id: z.string(), game: z.string() }).partial().safeParse(raw);
    const rawId = named.success && named.data.id ? named.data.id : `#${String(index + 1)}`;
    if (!round.success) {
      const rawGame = named.success ? named.data.game : undefined;
      const known = PRACTICE_GAME_IDS.find((game) => game === rawGame) ?? null;
      const first = round.error.issues[0];
      issues.push({
        code: known ? 'malformed_round' : 'unsupported_game',
        severity: 'error',
        roundId: rawId,
        game: known,
        detail: first ? `${first.path.join('.')}: ${first.message}` : 'not a round',
      });
      return;
    }
    const { data } = round;
    const report = (code: string, severity: PracticeIssue['severity'], detail: string) =>
      issues.push({ code, severity, roundId: data.id, game: data.game, detail });
    if (ids.has(data.id)) {
      report('duplicate_id', 'error', 'the id is used by an earlier round');
      return;
    }
    const problems = impossible(data, lexicon);
    if (problems.length > 0) {
      problems.forEach((code) => report(code, 'error', 'cannot be played'));
      return;
    }
    ids.add(data.id);
    rounds.push(data);
    doubtful(data).forEach((code) =>
      report(code, 'warning', 'playable; for the teaching team to review'),
    );
    const signature = roundSignature(data);
    const twin = signatures.get(signature);
    if (twin) report('same_exercise', 'warning', `asks the same as ${twin}`);
    else signatures.set(signature, data.id);
  });
  const { id: packId, title, version, status, origin } = parsed.data;
  return { pack: { id: packId, title, version, status, origin, lexicon, rounds }, issues };
}
