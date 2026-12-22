import type { Locale } from '../../core/domain/locale';

// The development page's interface text, unchanged from the former DevelopmentLessonPanel. loadError and retry are
// new: the lesson now comes from the API, which can fail.

export type DevelopmentCopy = Readonly<{
  eyebrow: string;
  title: string;
  warning: string;
  start: string;
  submit: string;
  next: string;
  reset: string;
  xp: string;
  bridge: string;
  regions: string;
  complete: string;
  restored: string;
  checkDiacritics: string;
  unavailable: string;
  storageError: string;
  loadError: string;
  retry: string;
}>;

export const developmentCopy = {
  hu: {
    eyebrow: 'Mérnöki tesztfelület',
    title: 'POD alkalmazásalap',
    warning: 'Szemléltető tartalom — nem jóváhagyott tananyag vagy végleges dizájn.',
    start: 'Mintalecke indítása',
    submit: 'Válasz ellenőrzése',
    next: 'Következő feladat',
    reset: 'Fejlesztői profil törlése',
    xp: 'XP',
    bridge: 'Hídelemek',
    regions: 'Feloldott régiók',
    complete: 'A mintalecke kész.',
    restored: 'A fejlődés helyben, verziózott böngészőtárban marad.',
    checkDiacritics: 'Ellenőrizd az ékezeteket.',
    unavailable: 'Ez a feladat jelenleg nem érhető el.',
    storageError: 'A mentés sikertelen. Próbáld újra.',
    loadError: 'A lecke nem tölthető be.',
    retry: 'Próbáld újra',
  },
  ro: {
    eyebrow: 'Interfață tehnică temporară',
    title: 'Fundația aplicației POD',
    warning: 'Conținut ilustrativ — nu este curriculum aprobat sau design final.',
    start: 'Pornește lecția demonstrativă',
    submit: 'Verifică răspunsul',
    next: 'Exercițiul următor',
    reset: 'Resetează profilul de dezvoltare',
    xp: 'XP',
    bridge: 'Elemente de pod',
    regions: 'Regiuni deblocate',
    complete: 'Lecția demonstrativă este completă.',
    restored: 'Progresul rămâne local într-un format versionat.',
    checkDiacritics: 'Verifică diacriticele.',
    unavailable: 'Acest exercițiu nu este disponibil momentan.',
    storageError: 'Progresul nu a putut fi salvat. Încearcă din nou.',
    loadError: 'Lecția nu a putut fi încărcată.',
    retry: 'Încearcă din nou',
  },
  en: {
    eyebrow: 'Engineering test page',
    title: 'POD application base',
    warning: 'Illustrative content — not approved learning material or final design.',
    start: 'Start the sample lesson',
    submit: 'Check the answer',
    next: 'Next task',
    reset: 'Clear the developer profile',
    xp: 'XP',
    bridge: 'Bridge pieces',
    regions: 'Unlocked regions',
    complete: 'The sample lesson is done.',
    restored: 'Progress stays on this device, in versioned browser storage.',
    checkDiacritics: 'Check the accents.',
    unavailable: 'This task is not available at the moment.',
    storageError: 'Saving failed. Try again.',
    loadError: 'The lesson cannot be loaded.',
    retry: 'Try again',
  },
} as const satisfies Record<Locale, DevelopmentCopy>;
