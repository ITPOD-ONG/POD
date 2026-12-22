import type { PracticeContext, PracticeLexicon, PracticeRound } from '../types';
import { seededRandom } from '../types';

// A small lexicon and one round per game for the rule tests. Synthetic test data, not teaching content.

export const TEST_LEXICON: PracticeLexicon = {
  places: {
    under: { ro: 'sub masă', hu: 'az asztal alatt' },
    on: { ro: 'pe masă', hu: 'az asztalon' },
    left: { ro: 'în stânga mesei', hu: 'az asztaltól balra' },
    right: { ro: 'în dreapta mesei', hu: 'az asztaltól jobbra' },
  },
  catSentence: { ro: 'Pisica este {0}.', hu: 'A macska {0} van.' },
  products: {
    apple: { ro: 'măr', hu: 'alma', roOne: 'un', roTwo: 'două', roMany: 'mere' },
    pear: { ro: 'pară', hu: 'körte', roOne: 'o', roTwo: 'două', roMany: 'pere' },
    plum: { ro: 'prună', hu: 'szilva', roOne: 'o', roTwo: 'două', roMany: 'prune' },
    lemon: { ro: 'lămâie', hu: 'citrom', roOne: 'o', roTwo: 'două', roMany: 'lămâi' },
    carrot: { ro: 'morcov', hu: 'sárgarépa', roOne: 'un', roTwo: 'doi', roMany: 'morcovi' },
    tomato: { ro: 'roșie', hu: 'paradicsom', roOne: 'o', roTwo: 'două', roMany: 'roșii' },
    bread: { ro: 'pâine', hu: 'kenyér', roOne: 'o', roTwo: 'două', roMany: null },
    milk: { ro: 'lapte', hu: 'tej', roOne: 'o', roTwo: 'două', roMany: null },
  },
  numerals: {
    ro: ['trei', 'patru', 'cinci', 'șase', 'șapte', 'opt'],
    hu: ['egy', 'két', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc'],
  },
  and: { ro: ' și ', hu: ' és ' },
  directions: {
    up: { ro: 'sus', hu: 'fel' },
    down: { ro: 'jos', hu: 'le' },
    left: { ro: 'stânga', hu: 'balra' },
    right: { ro: 'dreapta', hu: 'jobbra' },
  },
  paints: {
    yellow: { ro: 'galben', hu: 'sárga' },
    blue: { ro: 'albastru', hu: 'kék' },
    red: { ro: 'roșu', hu: 'piros' },
    green: { ro: 'verde', hu: 'zöld' },
    orange: { ro: 'portocaliu', hu: 'narancssárga' },
    purple: { ro: 'mov', hu: 'lila' },
  },
  mixes: { green: ['yellow', 'blue'], orange: ['yellow', 'red'], purple: ['blue', 'red'] },
  mixPrompt: {
    green: { ro: 'Obține verde.', hu: 'Keverj zöldet!' },
    orange: { ro: 'Obține portocaliu.', hu: 'Keverj narancssárgát!' },
    purple: { ro: 'Obține mov.', hu: 'Keverj lilát!' },
  },
  headlines: {},
  themes: [
    {
      id: 'test',
      pairs: Array.from({ length: 8 }, (_, i) => ({
        id: `test_${String(i + 1)}`,
        ro: `ro${String(i + 1)}`,
        hu: `hu${String(i + 1)}`,
      })),
    },
  ],
  syllableWords: [
    { picture: 'cat', ro: ['pi', 'si', 'că'], hu: ['macs', 'ka'] },
    { picture: 'door', ro: ['u', 'șă'], hu: ['aj', 'tó'] },
  ],
  syllableExtra: { ro: 'nu', hu: 'ki' },
  messages: {
    sender: { ro: 'Bunica', hu: 'Nagymama' },
    places: [
      { id: 'gara', ro: 'la gară', hu: 'az állomáson' },
      { id: 'pod', ro: 'la pod', hu: 'a hídnál' },
      { id: 'parc', ro: 'în parc', hu: 'a parkban' },
      { id: 'magazin', ro: 'la magazin', hu: 'a boltnál' },
    ],
    first: { ro: 'Ne vedem {0} la ora {1}.', hu: '{1} órakor találkozunk {0}.' },
    sameHour: {
      ro: 'Mai bine vino {0} la aceeași oră.',
      hu: 'Inkább {0} találkozzunk, ugyanakkor.',
    },
    laterHour: {
      ro: 'Mai bine vino {0} cu o oră mai târziu.',
      hu: 'Inkább {0} találkozzunk, egy órával később.',
    },
    relay: { ro: 'Te așteaptă {0} la ora {1}.', hu: '{1} órakor vár {0}.' },
    hint: { ro: 'Verifică locul și ora.', hu: 'Figyeld a helyszínt és az időpontot!' },
  },
  colourObjects: [
    { id: 'rochia', ro: 'Rochia', hu: 'A ruha', feminine: true },
    { id: 'caietul', ro: 'Caietul', hu: 'A füzet', feminine: false },
  ],
  colourForms: {
    green: { m: 'verde', f: 'verde', hu: 'zöld' },
    orange: { m: 'portocaliu', f: 'portocalie', hu: 'narancssárga' },
    purple: { m: 'mov', f: 'mov', hu: 'lila' },
    red: { m: 'roșu', f: 'roșie', hu: 'piros' },
    blue: { m: 'albastru', f: 'albastră', hu: 'kék' },
  },
};

/** Target Romanian, familiar Hungarian (the only world today), with a seeded random source. */
export const testContext = (seed = 7): PracticeContext => ({
  langs: { target: 'ro', familiar: 'hu' },
  lexicon: TEST_LEXICON,
  random: seededRandom(seed),
});

const base = { level: 1, status: 'draft', source: { kind: 'generated' } } as const;

export const ROUNDS = {
  pisica: { ...base, id: 't_pisica', game: 'pisica', places: ['under', 'left', 'on'] },
  fire: {
    ...base,
    id: 't_fire',
    game: 'fire',
    pairs: [
      { id: 'p1', ro: 'măr', hu: 'alma' },
      { id: 'p2', ro: 'pară', hu: 'körte' },
      { id: 'p3', ro: 'lapte', hu: 'tej' },
    ],
  },
  // Starts at cell 5 (second row, second column) and walks 5 → 6 → 10 → 14; trees at 1 (above the start) and 9.
  traseu: {
    ...base,
    id: 't_traseu',
    game: 'traseu',
    start: 5,
    steps: ['right', 'down', 'down'],
    trees: [1, 9],
  },
  piata: { ...base, id: 't_piata', game: 'piata', items: ['apple', 'apple', 'carrot'] },
  silabe: {
    ...base,
    id: 't_silabe',
    game: 'silabe',
    picture: 'banana',
    word: {
      ro: { syllables: ['ba', 'na', 'nă'], extra: ['na'] },
      hu: { syllables: ['ba', 'nán'], extra: [] },
    },
  },
  culori: {
    ...base,
    id: 't_culori',
    game: 'culori',
    goal: 'orange',
    thing: 'rochia',
    text: {
      ro: {
        sentence: 'Rochia este ___.',
        choices: [
          { id: 'c1', text: 'portocalie' },
          { id: 'c2', text: 'portocaliu', note: 'agreement' },
          { id: 'c3', text: 'albastră' },
        ],
        answerId: 'c1',
      },
      hu: {
        sentence: 'A ruha ___.',
        choices: [
          { id: 'c1', text: 'narancssárga' },
          { id: 'c2', text: 'piros' },
          { id: 'c3', text: 'kék' },
        ],
        answerId: 'c1',
      },
    },
  },
  radio: { ...base, id: 't_radio', game: 'radio', items: ['plum', 'bread', 'plum'] },
  mesaj: {
    ...base,
    id: 't_mesaj',
    game: 'mesaj',
    text: {
      ro: {
        first: 'Ne vedem la pod la ora 14.',
        correction: 'Mai bine vino la magazin la aceeași oră.',
        choices: [
          { id: 'c1', text: '14 órakor vár a boltnál.' },
          { id: 'c2', text: '14 órakor vár a hídnál.', note: 'first-plan' },
          { id: 'c3', text: '14 órakor vár a piacon.' },
        ],
        answerId: 'c1',
        hint: 'Figyeld a helyszínt és az időpontot!',
      },
      hu: {
        first: '14 órakor találkozunk a hídnál.',
        correction: 'Inkább a boltnál találkozzunk, ugyanakkor.',
        choices: [
          { id: 'c1', text: 'Te așteaptă la magazin la ora 14.' },
          { id: 'c2', text: 'Te așteaptă la pod la ora 14.', note: 'first-plan' },
          { id: 'c3', text: 'Te așteaptă la piață la ora 14.' },
        ],
        answerId: 'c1',
        hint: 'Verifică locul și ora.',
      },
    },
  },
  scris: {
    ...base,
    id: 't_scris',
    game: 'scris',
    pairs: [
      { id: 'p1', ro: 'pisică', hu: 'macska' },
      { id: 'p2', ro: 'Mulțumesc!', hu: 'Köszönöm!' },
    ],
  },
} as const satisfies { [G in PracticeRound['game']]: Extract<PracticeRound, { game: G }> };
