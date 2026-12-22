import type { Locale } from '../../../core/domain/locale';

/*
 * The roleplay hub and scene interface text (the prototype's roleplay/rp-ui-text.js), unchanged. The conversation
 * itself is content (the API). Placeholders {0}, {1} are filled in order by roleplayText().
 */
const hu = {
  hubKicker: 'Podi',
  hubTitle: 'Beszélgetés Podival',
  hubLede: 'Valódi helyzetek, románul. Lépj be a jelenetbe, és beszélj Podival!',
  start: 'Indítás',
  replay: 'Újrajátszás',
  done: 'Teljesítve',
  doneN: 'Teljesítve · {0}×',
  steps: '{0} lépés',
  mins: 'kb. {0} perc',
  close: 'Bezárás',
  back: 'Vissza',
  help: 'Segítség',
  tr: 'Magyar fordítás',
  skip: 'Átugrás',
  answerAsk: 'Válaszolj Podinak románul:',
  you: 'Te',
  podi: 'Podi',
  narrator: 'Mesélő',
  stepOf: '{0}. lépés / {1}',
  progress: 'Haladás',
  retryTag: 'Próbáld újra',
  okTag: 'Jó válasz',
  tipTitle: 'Tipp',
  wordsTitle: 'Szavak',
  hintLvl2: 'Figyeld ezt:',
  hintLvl3: 'Podi segít: a kiemelt válasz illik ide.',
  exitQ: 'Kilépsz a jelenetből?',
  exitBody: 'A beszélgetés nem mentődik – legközelebb elölről kezded.',
  stay: 'Maradok',
  exit: 'Kilépés',
  completeKicker: 'Beszélgetés teljesítve',
  timesN: '{0}×',
  phrases: 'Hasznos kifejezések',
  again: 'Újra',
  toHub: 'Beszélgetések',
  toMap: 'Vissza a térképre',
  legacyTitle: 'Írásos párbeszédek',
  legacyDesc: 'Bolt, orvos, rendőrség – válassz választ, vagy írj románul.',
  labBrand: 'Helyszín (Design Lab)',
  brandConcept: 'Mama Manu – koncepció',
  brandNeutral: 'Márka nélkül',
  labReset: 'Beszélgetések nullázása',
  resetDone: 'A beszélgetések állapota törölve.',
  hurry: 'Koppints a jelenetre a gyorsításhoz',
  sceneLabel: 'Jelenet: {0}',
  youSaid: 'Te mondtad',
  podiSaid: 'Podi mondta',
  noXp: 'Gyakorló jelenet: nem ad XP-t, és nem változtat a térképen.',
} as const;

export type RoleplayCopyKey = keyof typeof hu;

const ro: Readonly<Record<RoleplayCopyKey, string>> = {
  hubKicker: 'Podi',
  hubTitle: 'Conversații cu Podi',
  hubLede: 'Situații reale, în limba română. Intră în scenă și vorbește cu Podi!',
  start: 'Începe',
  replay: 'Joacă din nou',
  done: 'Finalizat',
  doneN: 'Finalizat · de {0} ori',
  steps: '{0} pași',
  mins: 'cca {0} minute',
  close: 'Închide',
  back: 'Înapoi',
  help: 'Ajutor',
  tr: 'Traducere în maghiară',
  skip: 'Sari peste',
  answerAsk: 'Răspunde-i lui Podi în română:',
  you: 'Tu',
  podi: 'Podi',
  narrator: 'Narator',
  stepOf: 'Pasul {0} din {1}',
  progress: 'Progres',
  retryTag: 'Mai încearcă',
  okTag: 'Răspuns bun',
  tipTitle: 'Indiciu',
  wordsTitle: 'Cuvinte',
  hintLvl2: 'Fii atent la:',
  hintLvl3: 'Podi te ajută: răspunsul evidențiat se potrivește aici.',
  exitQ: 'Ieși din scenă?',
  exitBody: 'Conversația nu se salvează – data viitoare începi de la capăt.',
  stay: 'Rămân',
  exit: 'Ieșire',
  completeKicker: 'Conversație finalizată',
  timesN: 'de {0} ori',
  phrases: 'Expresii utile',
  again: 'Din nou',
  toHub: 'Conversații',
  toMap: 'Înapoi la hartă',
  legacyTitle: 'Dialoguri în scris',
  legacyDesc: 'Magazin, doctor, poliție – alege un răspuns sau scrie în română.',
  labBrand: 'Locație (Design Lab)',
  brandConcept: 'Mama Manu – concept',
  brandNeutral: 'Fără marcă',
  labReset: 'Resetează conversațiile',
  resetDone: 'Starea conversațiilor a fost ștearsă.',
  hurry: 'Atinge scena ca să accelerezi',
  sceneLabel: 'Scenă: {0}',
  youSaid: 'Tu ai spus',
  podiSaid: 'Podi a spus',
  noXp: 'Scenă de exersare: nu oferă XP și nu schimbă harta.',
};

/** English (D-042): interface copy only, a draft not yet reviewed by a native-speaking editor. */
const en: Readonly<Record<RoleplayCopyKey, string>> = {
  hubKicker: 'Podi',
  hubTitle: 'Conversation with Podi',
  hubLede: 'Real situations, in Romanian. Step into the scene and talk with Podi!',
  start: 'Start',
  replay: 'Play again',
  done: 'Completed',
  doneN: 'Completed · {0}×',
  steps: '{0} steps',
  mins: 'about {0} min',
  close: 'Close',
  back: 'Back',
  help: 'Help',
  tr: 'Hungarian translation',
  skip: 'Skip',
  answerAsk: 'Answer Podi in Romanian:',
  you: 'You',
  podi: 'Podi',
  narrator: 'Narrator',
  stepOf: 'Step {0} of {1}',
  progress: 'Progress',
  retryTag: 'Try again',
  okTag: 'Good answer',
  tipTitle: 'Tip',
  wordsTitle: 'Words',
  hintLvl2: 'Look at this:',
  hintLvl3: 'Podi helps: the highlighted answer fits here.',
  exitQ: 'Leave the scene?',
  exitBody: 'The conversation is not saved – next time you start from the beginning.',
  stay: 'Stay',
  exit: 'Leave',
  completeKicker: 'Conversation completed',
  timesN: '{0}×',
  phrases: 'Useful phrases',
  again: 'Again',
  toHub: 'Conversations',
  toMap: 'Back to the map',
  legacyTitle: 'Written dialogues',
  legacyDesc: 'Shop, doctor, police – choose an answer or write in Romanian.',
  labBrand: 'Venue (Design Lab)',
  brandConcept: 'Mama Manu – concept',
  brandNeutral: 'Unbranded',
  labReset: 'Reset the conversations',
  resetDone: 'The state of the conversations was cleared.',
  hurry: 'Tap the scene to speed it up',
  sceneLabel: 'Scene: {0}',
  youSaid: 'You said',
  podiSaid: 'Podi said',
  noXp: 'A practice scene: it gives no XP and does not change the map.',
};

/** Every role-play interface text, by language. */
export const roleplayCopy = { hu, ro, en } as const;
const copy = roleplayCopy;

/** The text for `key` in `locale`, with {0}, {1}… filled in. */
export function roleplayText(
  locale: Locale,
  key: RoleplayCopyKey,
  ...args: readonly (string | number)[]
): string {
  const text: string = copy[locale][key];
  return text.replace(/\{(\d)\}/g, (_match, i: string) => String(args[Number(i)]));
}

/** A roleplay text by key, falling back to the Hungarian one and then to the key itself (rp-ui.js tx()). */
export function roleplayTextAny(
  locale: Locale,
  key: string,
  ...args: readonly (string | number)[]
): string {
  const table: Readonly<Record<string, string>> = copy[locale],
    hu: Readonly<Record<string, string>> = copy.hu;
  return (table[key] ?? hu[key] ?? key).replace(/\{(\d)\}/g, (_match, i: string) =>
    String(args[Number(i)]),
  );
}

/** The roleplay's own icons (24 × 24; the prototype's rp-ui-text.js IC). */
const IC: Readonly<Record<string, string>> = {
  back: '<path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  bulb: '<path d="M12 3.2a6.3 6.3 0 0 0-3.6 11.5c.7.5 1.1 1.2 1.1 2V18h5v-1.3c0-.8.4-1.5 1.1-2A6.3 6.3 0 0 0 12 3.2Z" fill="#FFD862" stroke="#9A6210" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 20.4h4.8" stroke="#9A6210" stroke-width="1.8" stroke-linecap="round"/><path d="M10 8.6a2.6 2.6 0 0 1 2.4-1.8" fill="none" stroke="#FFF6D2" stroke-width="1.6" stroke-linecap="round"/>',
  tr: '<path d="M3.6 5.5h9.2v7.6H8.2l-3 2.6v-2.6H3.6Z" fill="#E8F9F3" stroke="#127370" stroke-width="1.7" stroke-linejoin="round"/><path d="M11.2 10h9.2v7.6h-1.6v2.6l-3-2.6h-4.6Z" fill="#FFE7A6" stroke="#9A6210" stroke-width="1.7" stroke-linejoin="round"/>',
  retry:
    '<path d="M6.4 12a5.6 5.6 0 1 0 1.8-4.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7.6 4.4v3.9h3.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  check:
    '<path d="M5.5 12.5l4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  play: '<path d="M8.5 6.2v11.6c0 .9 1 1.4 1.7.9l8.4-5.8a1.1 1.1 0 0 0 0-1.8l-8.4-5.8c-.7-.5-1.7 0-1.7.9Z" fill="currentColor"/>',
  skip: '<path d="M6 6.5l6 5.5-6 5.5M12.5 6.5l6 5.5-6 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  map: '<path d="M4 7 9 5l6 2 5-2v12l-5 2-6-2-5 2Z" fill="#FFF7E2" stroke="#0F5853" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 5v12M15 7v12" stroke="#0F5853" stroke-width="1.6"/>',
  chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z" fill="#E8F9F3" stroke="#127370" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 9.5h7M8.5 12.5h4.5" stroke="#127370" stroke-width="1.8" stroke-linecap="round"/>',
  book: '<path d="M4 5.5c2.8-.9 5.4-.6 8 1 2.6-1.6 5.2-1.9 8-1v13c-2.8-.9-5.4-.6-8 1-2.6-1.6-5.2-1.9-8-1Z" fill="#FFF7E2" stroke="#0F5853" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.5v13" stroke="#0F5853" stroke-width="1.5"/>',
};
export const roleplayIcon = (k: string): string => IC[k] ?? '';
