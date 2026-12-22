// Practice (Phase 9, D-044): the typed content model of the nine mini games. Framework-free.
// Practice awards nothing: no type here carries XP, streaks, rewards or map progress.

export const PRACTICE_GAME_IDS = [
  'pisica',
  'fire',
  'traseu',
  'piata',
  'silabe',
  'culori',
  'radio',
  'mesaj',
  'scris',
] as const;
export type PracticeGameId = (typeof PRACTICE_GAME_IDS)[number];

export const isPracticeGameId = (value: unknown): value is PracticeGameId =>
  typeof value === 'string' && (PRACTICE_GAME_IDS as readonly string[]).includes(value);

/** The two languages of the supplied content. Not the interface language. */
export type PracticeLang = 'ro' | 'hu';
/** What the learner studies and the language they already know (taken from the world, never from the interface). */
export type PracticeLangs = Readonly<{ target: PracticeLang; familiar: PracticeLang }>;
export type Bi = Readonly<Record<PracticeLang, string>>;

export const PRACTICE_LEVELS = [1, 2, 3, 4, 5] as const;
/** Practice difficulty. Its own scale: unrelated to lesson difficulty and to the path's stones. */
export type PracticeLevel = (typeof PRACTICE_LEVELS)[number];

/** Review state of educational content. The supplied rounds are drafts (CNT-002). */
export type ContentStatus = 'draft' | 'approved';

/** Where a round comes from: a position in the team's Studio project, or recombined from its word tables. */
export type RoundSource =
  Readonly<{ kind: 'studio'; position: number; lines: string }> | Readonly<{ kind: 'generated' }>;

export const CAT_PLACES = ['under', 'on', 'left', 'right'] as const;
export type CatPlace = (typeof CAT_PLACES)[number];
export const PRODUCT_IDS = [
  'apple',
  'pear',
  'plum',
  'lemon',
  'carrot',
  'tomato',
  'bread',
  'milk',
] as const;
export type ProductId = (typeof PRODUCT_IDS)[number];
export const PAINT_IDS = ['yellow', 'blue', 'red'] as const;
export type PaintId = (typeof PAINT_IDS)[number];
export const MIX_IDS = ['green', 'orange', 'purple'] as const;
export type MixId = (typeof MIX_IDS)[number];
/** What a Colour Workshop sentence is about, and so what is painted on the easel: one drawing each. */
export const COLOUR_THINGS = [
  'masina',
  'mingea',
  'rochia',
  'geanta',
  'caietul',
  'tricoul',
  'creionul',
  'pantoful',
] as const;
export type ColourThing = (typeof COLOUR_THINGS)[number];
export const DIRECTIONS = ['up', 'down', 'left', 'right'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export const SYLLABLE_PICTURES = [
  'cat',
  'car',
  'door',
  'banana',
  'tomato',
  'phone',
  'flower',
  'plane',
  'window',
  'school',
  'frog',
] as const;
export type SyllablePicture = (typeof SYLLABLE_PICTURES)[number];

type RoundBase<G extends PracticeGameId> = Readonly<{
  /** Stable, lowercase, never derived from a display position. */
  id: string;
  game: G;
  level: PracticeLevel;
  status: ContentStatus;
  source: RoundSource;
}>;

export type WordPair = Readonly<{ id: string; ro: string; hu: string }>;
/** `note` marks a wrong choice the game can explain: the right colour in the wrong form, the place before the correction, or the hour before it. */
export type Choice = Readonly<{
  id: string;
  text: string;
  note?: 'agreement' | 'first-plan' | 'first-hour' | undefined;
}>;

export type PisicaRound = RoundBase<'pisica'> & Readonly<{ places: readonly CatPlace[] }>;
export type FireRound = RoundBase<'fire'> & Readonly<{ pairs: readonly WordPair[] }>;
/** A 4 × 4 map, cells 0–15 row by row. */
export type TraseuRound = RoundBase<'traseu'> &
  Readonly<{ start: number; steps: readonly Direction[]; trees: readonly number[] }>;
export type PiataRound = RoundBase<'piata'> & Readonly<{ items: readonly ProductId[] }>;
export type SilabeWord = Readonly<{ syllables: readonly string[]; extra: readonly string[] }>;
export type SilabeRound = RoundBase<'silabe'> &
  Readonly<{ picture: SyllablePicture; word: Readonly<Record<PracticeLang, SilabeWord>> }>;
export type CuloriText = Readonly<{
  sentence: string;
  choices: readonly Choice[];
  answerId: string;
}>;
/** `text` is keyed by the target language; `thing` is the object its sentences name, which the easel shows. */
export type CuloriRound = RoundBase<'culori'> &
  Readonly<{
    goal: MixId;
    thing: ColourThing;
    text: Readonly<Record<PracticeLang, CuloriText>>;
  }>;
export type RadioRound = RoundBase<'radio'> & Readonly<{ items: readonly ProductId[] }>;
/** The two messages are in the target language; the choices and the hint in the familiar one. */
export type MesajText = Readonly<{
  first: string;
  correction: string;
  choices: readonly Choice[];
  answerId: string;
  hint: string;
}>;
/** `text` is keyed by the target language. */
export type MesajRound = RoundBase<'mesaj'> &
  Readonly<{ text: Readonly<Record<PracticeLang, MesajText>> }>;
export type ScrisRound = RoundBase<'scris'> & Readonly<{ pairs: readonly WordPair[] }>;

export type PracticeRound =
  | PisicaRound
  | FireRound
  | TraseuRound
  | PiataRound
  | SilabeRound
  | CuloriRound
  | RadioRound
  | MesajRound
  | ScrisRound;

/** The team's word tables: what rounds refer to by id and what further rounds are recombined from. */
export type PracticeLexicon = Readonly<{
  places: Readonly<Record<CatPlace, Bi>>;
  /** `{0}` is the place. */
  catSentence: Bi;
  products: Readonly<
    Record<
      ProductId,
      Readonly<{ ro: string; hu: string; roOne: string; roTwo: string; roMany: string | null }>
    >
  >;
  /** Numerals from 3 to 8 in Romanian, from 1 to 8 in Hungarian (Hungarian nouns stay singular after a numeral). */
  numerals: Readonly<{ ro: readonly string[]; hu: readonly string[] }>;
  and: Bi;
  directions: Readonly<Record<Direction, Bi>>;
  paints: Readonly<Record<PaintId | MixId, Bi>>;
  mixes: Readonly<Record<MixId, readonly [PaintId, PaintId]>>;
  mixPrompt: Readonly<Record<MixId, Bi>>;
  /** Target-language headlines of the games that have one. */
  headlines: Readonly<Partial<Record<PracticeGameId, Bi>>>;
  themes: readonly Readonly<{ id: string; pairs: readonly WordPair[] }>[];
  syllableWords: readonly Readonly<{
    picture: SyllablePicture;
    ro: readonly string[];
    hu: readonly string[];
  }>[];
  syllableExtra: Bi;
  messages: Readonly<{
    sender: Bi;
    places: readonly Readonly<{ id: string; ro: string; hu: string }>[];
    /** `{0}` place, `{1}` hour. */
    first: Bi;
    /** `{0}` place. */
    sameHour: Bi;
    laterHour: Bi;
    /** `{0}` place, `{1}` hour: what the familiar-language choices say. */
    relay: Bi;
    hint: Bi;
  }>;
  colourObjects: readonly Readonly<{
    id: ColourThing;
    ro: string;
    hu: string;
    feminine: boolean;
  }>[];
  colourForms: Readonly<
    Record<MixId | 'red' | 'blue', Readonly<{ m: string; f: string; hu: string }>>
  >;
}>;

export type PracticePack = Readonly<{
  id: string;
  title: string;
  version: number;
  status: ContentStatus;
  /** Provenance of the pack as a whole (CNT-003). */
  origin: string;
  lexicon: PracticeLexicon;
  rounds: readonly PracticeRound[];
}>;

/** A random source: a number in [0, 1). Injected, so rules and tests are deterministic. */
export type PracticeRandom = () => number;

export function shuffled<T>(items: readonly T[], random: PracticeRandom): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

export function pick<T>(items: readonly [T, ...T[]] | readonly T[], random: PracticeRandom): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))] as T;
}

/** A small seeded source for tests and reproducible sessions (mulberry32). */
export function seededRandom(seed: number): PracticeRandom {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What one action did. `reason` is a stable code the interface turns into feedback. */
export type StepEvent = 'none' | 'progress' | 'mistake' | 'solved';
export type Step<S> = Readonly<{ state: S; event: StepEvent; reason?: string }>;
export const step = <S>(state: S, event: StepEvent, reason?: string): Step<S> =>
  reason === undefined ? { state, event } : { state, event, reason };

export const fill = (template: string, ...values: readonly (string | number)[]): string =>
  template.replace(/\{(\d)\}/gu, (_, i: string) => String(values[Number(i)] ?? ''));

/** What a round is played with. `random` is used when a round starts (shuffles), never while it is played. */
export type PracticeContext = Readonly<{
  langs: PracticeLangs;
  lexicon: PracticeLexicon;
  random: PracticeRandom;
}>;
