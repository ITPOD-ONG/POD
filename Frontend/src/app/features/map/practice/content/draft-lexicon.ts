import type { PracticeLexicon } from '../../../../core/domain/practice/types';
import { DRAFT_THEMES } from './draft-themes';

// The word tables of the team's prototype "Aventura lui Podi" (src/00-core.js, 01-pisica.js, 03-traseu.js,
// 06-culori.js, 11-generator.js), as data: what the rounds refer to by name and what further rounds are recombined
// from. DRAFT content: not reviewed, not approved (CNT-002). Nothing here was written for POD; every word, form and
// sentence pattern is the team's.

export const DRAFT_LEXICON: PracticeLexicon = {
  places: {
    under: { ro: 'sub masă', hu: 'az asztal alatt' },
    on: { ro: 'pe masă', hu: 'az asztalon' },
    left: { ro: 'în stânga mesei', hu: 'az asztaltól balra' },
    right: { ro: 'în dreapta mesei', hu: 'az asztaltól jobbra' },
  },
  catSentence: { ro: 'Pisica este {0}.', hu: 'A macska {0} van.' },
  // The article and numeral forms are those of the prototype's shopping(): only the first six products have a plural
  // there, so only they are sold at the market.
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
  headlines: {
    fire: { ro: 'Leagă perechile.', hu: 'Kösd össze a párokat!' },
    traseu: { ro: 'Ajută-l pe Podi!', hu: 'Segíts Podinak!' },
    silabe: { ro: 'Construiește cuvântul.', hu: 'Rakd ki a szót!' },
  },
  themes: DRAFT_THEMES,
  // The prototype's sixteen words less the five that are a single syllable in Hungarian.
  syllableWords: [
    { picture: 'cat', ro: ['pi', 'si', 'că'], hu: ['macs', 'ka'] },
    { picture: 'car', ro: ['ma', 'și', 'nă'], hu: ['au', 'tó'] },
    { picture: 'door', ro: ['u', 'șă'], hu: ['aj', 'tó'] },
    { picture: 'banana', ro: ['ba', 'na', 'nă'], hu: ['ba', 'nán'] },
    { picture: 'tomato', ro: ['ro', 'și', 'e'], hu: ['pa', 'ra', 'di', 'csom'] },
    { picture: 'phone', ro: ['te', 'le', 'fon'], hu: ['te', 'le', 'fon'] },
    { picture: 'flower', ro: ['floa', 're'], hu: ['vi', 'rág'] },
    { picture: 'plane', ro: ['a', 'vi', 'on'], hu: ['re', 'pü', 'lő'] },
    { picture: 'window', ro: ['fe', 'reas', 'tră'], hu: ['ab', 'lak'] },
    { picture: 'school', ro: ['școa', 'lă'], hu: ['is', 'ko', 'la'] },
    { picture: 'frog', ro: ['broas', 'că'], hu: ['bé', 'ka'] },
  ],
  syllableExtra: { ro: 'nu', hu: 'ki' },
  messages: {
    sender: { ro: 'Bunica', hu: 'Nagymama' },
    places: [
      { id: 'gara', ro: 'la gară', hu: 'az állomáson' },
      { id: 'scoala', ro: 'la școală', hu: 'az iskolánál' },
      { id: 'piata', ro: 'la piață', hu: 'a piacon' },
      { id: 'pod', ro: 'la pod', hu: 'a hídnál' },
      { id: 'parc', ro: 'în parc', hu: 'a parkban' },
      { id: 'intrare', ro: 'la intrare', hu: 'a bejáratnál' },
      { id: 'cafenea', ro: 'la cafenea', hu: 'a kávézóban' },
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
    hint: {
      ro: 'Verifică locul și ora după ultimul mesaj.',
      hu: 'Figyeld a helyszínt és az időpontot!',
    },
  },
  colourObjects: [
    { id: 'masina', ro: 'Mașina', hu: 'Az autó', feminine: true },
    { id: 'mingea', ro: 'Mingea', hu: 'A labda', feminine: true },
    { id: 'rochia', ro: 'Rochia', hu: 'A ruha', feminine: true },
    { id: 'geanta', ro: 'Geanta', hu: 'A táska', feminine: true },
    { id: 'caietul', ro: 'Caietul', hu: 'A füzet', feminine: false },
    { id: 'tricoul', ro: 'Tricoul', hu: 'A póló', feminine: false },
    { id: 'creionul', ro: 'Creionul', hu: 'A ceruza', feminine: false },
    { id: 'pantoful', ro: 'Pantoful', hu: 'A cipő', feminine: false },
  ],
  colourForms: {
    green: { m: 'verde', f: 'verde', hu: 'zöld' },
    orange: { m: 'portocaliu', f: 'portocalie', hu: 'narancssárga' },
    purple: { m: 'mov', f: 'mov', hu: 'lila' },
    red: { m: 'roșu', f: 'roșie', hu: 'piros' },
    blue: { m: 'albastru', f: 'albastră', hu: 'kék' },
  },
};
