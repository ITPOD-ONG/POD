import { PIATA_STALL } from './games/piata';
import { neighbour, TRASEU_CELLS } from './games/traseu';
import { CAT_PLACES, DIRECTIONS, fill, MIX_IDS, pick, PRODUCT_IDS, shuffled } from './types';
import type {
  CatPlace,
  Choice,
  CuloriText,
  Direction,
  MesajText,
  PracticeGameId,
  PracticeLang,
  PracticeLevel,
  PracticeLexicon,
  PracticeRandom,
  PracticeRound,
  ProductId,
  TraseuRound,
} from './types';

// Further rounds, recombined from the team's own word tables when the authored rounds of a level are used up
// (source: 11-generator.js). Nothing here writes new teaching content: words, forms and sentence patterns all come
// from the lexicon. Every generator is bounded (no retry without a limit) and returns a round that can be solved.

const ROUTE_TRIES = 40;
/** A route that always fits the map, used if no random walk is found within the tries. */
const FALLBACK_ROUTE: readonly Direction[] = [
  'right',
  'right',
  'right',
  'down',
  'left',
  'left',
  'left',
];

function route(
  length: number,
  random: PracticeRandom,
): Pick<TraseuRound, 'start' | 'steps' | 'trees'> {
  for (let attempt = 0; attempt < ROUTE_TRIES; attempt++) {
    const start = Math.min(TRASEU_CELLS - 1, Math.floor(random() * TRASEU_CELLS));
    const cells = [start];
    const steps: Direction[] = [];
    let at = start;
    while (steps.length < length) {
      const open = DIRECTIONS.flatMap((direction) => {
        const next = neighbour(at, direction);
        return next === null || cells.includes(next) ? [] : [{ direction, next }];
      });
      if (open.length === 0) break;
      const move = pick(open, random);
      steps.push(move.direction);
      cells.push(move.next);
      at = move.next;
    }
    // A goal right beside the start makes the dictated route a detour: try again.
    const beside = DIRECTIONS.some((direction) => neighbour(start, direction) === at);
    if (steps.length === length && (length < 3 || !beside))
      return withTrees(start, steps, cells, random);
  }
  const steps = FALLBACK_ROUTE.slice(0, length);
  const cells = steps.reduce<number[]>(
    (all, direction) => {
      const next = neighbour(all[all.length - 1] ?? 0, direction);
      return next === null ? all : [...all, next];
    },
    [0],
  );
  return withTrees(0, steps, cells, random);
}

function withTrees(
  start: number,
  steps: readonly Direction[],
  cells: readonly number[],
  random: PracticeRandom,
): Pick<TraseuRound, 'start' | 'steps' | 'trees'> {
  const free = Array.from({ length: TRASEU_CELLS }, (_, cell) => cell).filter(
    (cell) => !cells.includes(cell),
  );
  return { start, steps, trees: shuffled(free, random).slice(0, 5) };
}

function places(length: number, random: PracticeRandom): CatPlace[] {
  const out: CatPlace[] = [];
  while (out.length < length) {
    const last = out[out.length - 1];
    out.push(
      pick(
        CAT_PLACES.filter((place) => place !== last),
        random,
      ),
    );
  }
  return out;
}

function listened(level: PracticeLevel, random: PracticeRandom): ProductId[] {
  const options = shuffled(PRODUCT_IDS, random).slice(0, Math.min(4, 2 + level));
  const items = Array.from({ length: level + 1 }, () => pick(options, random));
  // A list that says one word over and over is no exercise: the last word becomes another one.
  if (new Set(items).size === 1) {
    items[items.length - 1] = options.find((id) => id !== items[0]) ?? items[0] ?? 'apple';
  }
  return items;
}

function colourText(
  lang: PracticeLang,
  lexicon: PracticeLexicon,
  goal: (typeof MIX_IDS)[number],
  thing: PracticeLexicon['colourObjects'][number],
): CuloriText {
  const forms = lexicon.colourForms;
  const form = (id: keyof typeof forms): string =>
    lang === 'hu' ? forms[id].hu : thing.feminine ? forms[id].f : forms[id].m;
  const sentence = lang === 'hu' ? `${thing.hu} ___.` : `${thing.ro} este ___.`;
  // Only Romanian orange has two forms: there the second choice is the right colour in the wrong form.
  const twoForms = lang === 'ro' && forms[goal].m !== forms[goal].f;
  const second: Choice = twoForms
    ? { id: 'c2', text: thing.feminine ? forms[goal].m : forms[goal].f, note: 'agreement' }
    : { id: 'c2', text: form('red') };
  return {
    sentence,
    choices: [{ id: 'c1', text: form(goal) }, second, { id: 'c3', text: form('blue') }],
    answerId: 'c1',
  };
}

function messageText(
  target: PracticeLang,
  lexicon: PracticeLexicon,
  level: PracticeLevel,
  seed: Readonly<{ a: number; b: number; c: number; hour: number }>,
): MesajText {
  const familiar: PracticeLang = target === 'ro' ? 'hu' : 'ro';
  const m = lexicon.messages;
  const [a, b, c] = [m.places[seed.a], m.places[seed.b], m.places[seed.c]];
  if (!a || !b || !c) throw new Error('practice: the message places are missing');
  const later = level >= 3;
  const hour = later ? seed.hour + 1 : seed.hour;
  const relay = (place: typeof a, at: number) => fill(m.relay[familiar], place[familiar], at);
  return {
    first: fill(m.first[target], a[target], seed.hour),
    correction: fill((later ? m.laterHour : m.sameHour)[target], b[target]),
    choices: [
      { id: 'c1', text: relay(b, hour) },
      { id: 'c2', text: relay(a, hour), note: 'first-plan' },
      later
        ? { id: 'c3', text: relay(b, seed.hour), note: 'first-hour' }
        : { id: 'c3', text: relay(c, seed.hour) },
    ],
    answerId: 'c1',
    hint: m.hint[familiar],
  };
}

/** A new round of one game at one level. `serial` makes its id unique within a session. */
export function generateRound(
  game: PracticeGameId,
  level: PracticeLevel,
  lexicon: PracticeLexicon,
  random: PracticeRandom,
  serial: number,
): PracticeRound {
  const base = {
    id: `gen_${game}_${String(serial)}`,
    level,
    status: 'draft',
    source: { kind: 'generated' },
  } as const;
  switch (game) {
    case 'pisica':
      return { ...base, game, places: places(level + 1, random) };
    case 'fire':
      return {
        ...base,
        game,
        pairs: shuffled(pick(lexicon.themes, random).pairs, random).slice(0, level + 2),
      };
    case 'scris':
      return {
        ...base,
        game,
        pairs: shuffled(pick(lexicon.themes, random).pairs, random).slice(0, level + 1),
      };
    case 'traseu':
      return { ...base, game, ...route(level + 2, random) };
    case 'piata':
      return {
        ...base,
        game,
        items: Array.from({ length: level + 1 }, () => pick(PIATA_STALL, random)),
      };
    case 'radio':
      return { ...base, game, items: listened(level, random) };
    case 'silabe': {
      const long = lexicon.syllableWords.filter(
        (word) => word.ro.length >= 3 || word.hu.length >= 3,
      );
      const word = pick(level >= 4 && long.length > 0 ? long : lexicon.syllableWords, random);
      const extra = (lang: PracticeLang) => (level >= 3 ? [lexicon.syllableExtra[lang]] : []);
      return {
        ...base,
        game,
        picture: word.picture,
        word: {
          ro: { syllables: word.ro, extra: extra('ro') },
          hu: { syllables: word.hu, extra: extra('hu') },
        },
      };
    }
    case 'culori': {
      const goal = pick(MIX_IDS, random);
      const thing = pick(lexicon.colourObjects, random);
      return {
        ...base,
        game,
        goal,
        thing: thing.id,
        text: {
          ro: colourText('ro', lexicon, goal, thing),
          hu: colourText('hu', lexicon, goal, thing),
        },
      };
    }
    case 'mesaj': {
      const [a = 0, b = 1, c = 2] = shuffled(
        lexicon.messages.places.map((_, index) => index),
        random,
      );
      const seed = { a, b, c, hour: 10 + Math.min(7, Math.floor(random() * 8)) };
      return {
        ...base,
        game,
        text: {
          ro: messageText('ro', lexicon, level, seed),
          hu: messageText('hu', lexicon, level, seed),
        },
      };
    }
  }
}

const OUTSIDE = ['id', 'level', 'status', 'source'];

/** What a round asks, apart from its id, level and origin: two rounds with one signature are the same exercise. */
export function roundSignature(round: PracticeRound): string {
  return JSON.stringify(round, (key, value: unknown) =>
    OUTSIDE.includes(key) ? undefined : value,
  );
}
