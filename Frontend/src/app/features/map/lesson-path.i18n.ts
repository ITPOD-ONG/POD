import type { Locale } from '../../core/domain/locale';

/*
 * The learning path's interface text (Phase 8): the chapters, their five lessons and the teaching page. Every string
 * is the Phase 8 prototype's (i18n/strings.js at b59cf7c), unchanged; testing/lesson-path-copy.golden.json holds them
 * as the prototype returned them. Kept apart from map.i18n.ts, whose strings are checked against the baseline
 * prototype's own golden.
 *
 * Draft interface copy: it needs a native-speaker review before release. The "(prototípus)" / "(prototip)" wording
 * belongs to the lessons that still wait for approved content, and goes with them.
 */
const hu = {
  chapterN: '{0}. fejezet',
  stepLbl: '{0}. lecke',
  stepsOf: '{0}/{1} lecke',
  stepsList: 'A fejezet leckéi',
  catIntro:
    'Öt rövid lecke vezet a következő állomásig. Sorban haladj: mindig a következő lecke nyílik meg.',
  stepGo: 'Tovább: {0}. lecke',
  stepsAllDone: 'Mind az öt lecke kész.',
  stepPendingTitle: 'Készülő lecke',
  stepPending: 'Ennek a leckének a tananyaga még készül.',
  stepPendingNote:
    'A végleges feladatok a tananyag jóváhagyása után kerülnek ide. Ez a prototípus csak az utat és a sorrendet mutatja.',
  stepMark: 'Megjelölés késznek (prototípus)',
  stepMarkNote: 'Csak a bemutatóhoz: nem ad XP-t, deszkát vagy más jutalmat.',
  stepDoneNote: 'Ezt a leckét már teljesítetted.',
  stepCoreIntro: 'Ez a fejezet záró leckéje. Ha elvégzed, megnyílik a következő állomás.',
  stepLockedHint: 'Az előző lecke ({0}.) után nyílik meg.',
  stepLockedToast: 'Ez a lecke még zárva van. Haladj sorban!',
  chTabTeach: 'Tananyag',
  chTabLessons: 'Leckék',
  chPending: 'Készül',
  chPreview: 'Előnézet',
  chPreviewNote: 'A tananyagot a tanári csapat készíti. Jóváhagyva: {0}/{1} rész.',
  chPodiFirst:
    'Szia! Új fejezet kezdődik. Előbb nézzük meg együtt a tananyagot, aztán jöhet az első lecke.',
  chPodiFirstPending: 'Új fejezet! A tananyaga még készül, de az első leckével már elindulhatsz.',
  chPodiProgress: 'Jól haladsz: {0}/{1} lecke kész. Ha elakadsz, itt átismételheted a tananyagot.',
  chPodiProgressPending:
    'Jól haladsz: {0}/{1} lecke kész. A tananyag még készül; amint elkészül, itt átismételheted.',
  chPodiDone: 'Ezt a fejezetet befejezted! A tananyag itt marad, bármikor átismételheted.',
  chPodiDonePending:
    'Ezt a fejezetet befejezted! A tananyaga még készül; ha elkészül, itt megtalálod.',
  chGoals: 'Ebben a fejezetben megtanulod',
  chGoalsPending: 'A tanulási célok hamarosan itt lesznek.',
  chVideo: 'Bevezető videó',
  chVideoPending: 'A videó készül',
  chCaptions: 'Magyar és román felirat',
  chFull: 'Teljes képernyő',
  chTranscript: 'Átirat',
  chExplain: 'Magyarázat',
  chTextPending: 'A magyarázat szövege készül.',
  chFigurePending: 'Az illusztráció készül',
  chVocab: 'Szókincs',
  chVocabPending: 'A szókártyák képpel és hangfelvétellel érkeznek.',
  chExamples: 'Példamondatok',
  chExamplesPending: 'A példamondatok hangfelvétellel érkeznek.',
  chSay: 'Kiejtés meghallgatása: {0}',
  chSayPending: 'A hangfelvétel készül',
  chSoundOff: 'Kapcsold be a hangot a beállításoknál, és meghallod a kiejtést.',
  chSayFailed: 'A hangfelvételt most nem sikerült lejátszani.',
  chLessonsIntro:
    'Öt gyakorló lecke a fejezet tananyagára építve, egyre nehezebben. Sorban haladj!',
  chStart: 'Kezdjük: 1. lecke',
  chStartNote: 'A tananyag később is bármikor elérhető innen.',
  chRevise: 'A fejezet tananyaga',
  chStepLocked: 'A fejezet tananyagának megnyitása után indul.',
};

export type PathCopyKey = keyof typeof hu;

const ro: Readonly<Record<PathCopyKey, string>> = {
  chapterN: 'Capitolul {0}',
  stepLbl: 'Lecția {0}',
  stepsOf: '{0}/{1} lecții',
  stepsList: 'Lecțiile capitolului',
  catIntro:
    'Cinci lecții scurte duc la următoarea etapă. Mergi în ordine: se deschide mereu lecția următoare.',
  stepGo: 'Continuă: lecția {0}',
  stepsAllDone: 'Toate cele cinci lecții sunt gata.',
  stepPendingTitle: 'Lecție în pregătire',
  stepPending: 'Conținutul acestei lecții este încă în pregătire.',
  stepPendingNote:
    'Exercițiile finale vor fi adăugate după aprobarea curriculumului. Acest prototip arată doar traseul și ordinea lecțiilor.',
  stepMark: 'Marchează ca terminat (prototip)',
  stepMarkNote: 'Doar pentru demonstrație: nu oferă XP, scânduri sau alte recompense.',
  stepDoneNote: 'Ai terminat deja această lecție.',
  stepCoreIntro:
    'Aceasta este lecția de încheiere a capitolului. După ce o termini, se deschide următoarea etapă.',
  stepLockedHint: 'Se deblochează după lecția {0}.',
  stepLockedToast: 'Această lecție este încă blocată. Mergi în ordine!',
  chTabTeach: 'Materia',
  chTabLessons: 'Lecții',
  chPending: 'În pregătire',
  chPreview: 'Previzualizare',
  chPreviewNote: 'Materia este pregătită de echipa de profesori. Aprobate: {0}/{1} părți.',
  chPodiFirst:
    'Salut! Începe un capitol nou. Mai întâi vedem împreună materia, apoi urmează prima lecție.',
  chPodiFirstPending:
    'Un capitol nou! Materia lui este încă în pregătire, dar poți începe deja prima lecție.',
  chPodiProgress:
    'Progresezi frumos: {0}/{1} lecții gata. Dacă te încurci, aici poți recapitula materia.',
  chPodiProgressPending:
    'Progresezi frumos: {0}/{1} lecții gata. Materia este încă în pregătire; când e gata, o poți recapitula aici.',
  chPodiDone: 'Ai terminat acest capitol! Materia rămâne aici, o poți recapitula oricând.',
  chPodiDonePending:
    'Ai terminat acest capitol! Materia lui este încă în pregătire; când e gata, o găsești aici.',
  chGoals: 'În acest capitol vei învăța',
  chGoalsPending: 'Obiectivele de învățare vor apărea aici în curând.',
  chVideo: 'Video introductiv',
  chVideoPending: 'Video-ul este în pregătire',
  chCaptions: 'Subtitrare în maghiară și română',
  chFull: 'Ecran complet',
  chTranscript: 'Transcriere',
  chExplain: 'Explicație',
  chTextPending: 'Textul explicației este în pregătire.',
  chFigurePending: 'Ilustrația este în pregătire',
  chVocab: 'Vocabular',
  chVocabPending: 'Cartonașele cu cuvinte vor veni cu imagine și înregistrare.',
  chExamples: 'Propoziții-exemplu',
  chExamplesPending: 'Propozițiile vor veni cu înregistrare audio.',
  chSay: 'Ascultă pronunția: {0}',
  chSayPending: 'Înregistrarea este în pregătire',
  chSoundOff: 'Pornește sunetul din setări ca să auzi pronunția.',
  chSayFailed: 'Înregistrarea nu a putut fi redată acum.',
  chLessonsIntro:
    'Cinci lecții de exersare pe baza materiei capitolului, tot mai grele. Mergi în ordine!',
  chStart: 'Să începem: lecția 1',
  chStartNote: 'Materia rămâne oricând disponibilă aici.',
  chRevise: 'Materia capitolului',
  chStepLocked: 'Se deschide după ce începi materia capitolului.',
};

/** English (D-042): interface copy only, a draft not yet reviewed by a native-speaking editor. */
const en: Readonly<Record<PathCopyKey, string>> = {
  chapterN: 'Chapter {0}',
  stepLbl: 'Lesson {0}',
  stepsOf: '{0}/{1} lessons',
  stepsList: "The chapter's lessons",
  catIntro:
    'Five short lessons lead to the next stop. Go in order: the next lesson is always the one that opens.',
  stepGo: 'Continue: lesson {0}',
  stepsAllDone: 'All five lessons are done.',
  stepPendingTitle: 'Lesson in the making',
  stepPending: 'The material of this lesson is still being written.',
  stepPendingNote:
    'The final tasks will be put here once the material is approved. This prototype shows only the way and the order.',
  stepMark: 'Mark as done (prototype)',
  stepMarkNote: 'For the demonstration only: it gives no XP, plank or other reward.',
  stepDoneNote: 'You have already completed this lesson.',
  stepCoreIntro: 'This is the closing lesson of the chapter. Complete it and the next stop opens.',
  stepLockedHint: 'Opens after the previous lesson ({0}).',
  stepLockedToast: 'This lesson is still locked. Go in order!',
  chTabTeach: 'Material',
  chTabLessons: 'Lessons',
  chPending: 'In the making',
  chPreview: 'Preview',
  chPreviewNote: 'The material is written by the teaching team. Approved: {0}/{1} parts.',
  chPodiFirst:
    'Hi! A new chapter begins. Let us look at the material together first, then on to the first lesson.',
  chPodiFirstPending:
    'A new chapter! Its material is still being written, but you can already start with the first lesson.',
  chPodiProgress:
    'You are doing well: {0}/{1} lessons done. If you get stuck, you can go over the material here.',
  chPodiProgressPending:
    'You are doing well: {0}/{1} lessons done. The material is still being written; once it is ready, you can go over it here.',
  chPodiDone:
    'You have finished this chapter! The material stays here, you can go over it any time.',
  chPodiDonePending:
    'You have finished this chapter! Its material is still being written; once it is ready, you will find it here.',
  chGoals: 'In this chapter you will learn',
  chGoalsPending: 'The learning goals will be here soon.',
  chVideo: 'Introductory video',
  chVideoPending: 'The video is being made',
  chCaptions: 'Hungarian and Romanian subtitles',
  chFull: 'Full screen',
  chTranscript: 'Transcript',
  chExplain: 'Explanation',
  chTextPending: 'The text of the explanation is being written.',
  chFigurePending: 'The illustration is being made',
  chVocab: 'Vocabulary',
  chVocabPending: 'The word cards will come with a picture and a recording.',
  chExamples: 'Example sentences',
  chExamplesPending: 'The example sentences will come with a recording.',
  chSay: 'Listen to the pronunciation: {0}',
  chSayPending: 'The recording is being made',
  chSoundOff: 'Turn the sound on in the settings to hear the pronunciation.',
  chSayFailed: 'The recording could not be played just now.',
  chLessonsIntro:
    "Five practice lessons built on the chapter's material, each a little harder. Go in order!",
  chStart: "Let's start: lesson 1",
  chStartNote: 'The material stays available from here at any time.',
  chRevise: "The chapter's material",
  chStepLocked: "Starts once the chapter's material has been opened.",
};

export const pathCopy: Readonly<Record<Locale, Readonly<Record<PathCopyKey, string>>>> = {
  hu,
  ro,
  en,
};

/** The text for `key` in `locale`, with {0}, {1}… filled in. */
export function pathText(
  locale: Locale,
  key: PathCopyKey,
  ...args: readonly (string | number)[]
): string {
  return pathCopy[locale][key].replace(/\{(\d)\}/g, (_match, i: string) => String(args[Number(i)]));
}
