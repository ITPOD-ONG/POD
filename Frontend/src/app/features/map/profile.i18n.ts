import type { AccountLocale } from '../../core/domain/locale';
import type { SuggestionWhy } from '../../core/domain/map/learning-goal';

// The text of D-047 and D-048 (the Profile tab's "Edit Podi" button left with D-064): the names of the settings gear, which opens
// every setting now (the interface's language with the sound and the animations), and the progress panel with the
// daily learning-time goal and the suggestions. Kept apart from map.i18n.ts, whose text is the prototype's, string for
// string. {0} and {1} are filled in by fill().

export type ProfileCopy = Readonly<
  {
    /** The settings gear's name, with the state of the sound its badge shows. */
    gearOn: string;
    gearOff: string;
    gearMuted: string;
    /** The settings' box of the sounds, and the name of its one switch (D-063). */
    sounds: string;
    /**
     * The settings' box of the graphics quality (D-066): its name, the three choices, what the map shows now (the
     * full or the lighter detail, and whether Automatic chose it), what the choices do, and the toast when Automatic
     * lowers the detail.
     */
    quality: string;
    q_auto: string;
    q_high: string;
    q_low: string;
    qualityNowFull: string;
    qualityNowLight: string;
    qualityNowSlow: string;
    qualityDesc: string;
    qualityLowered: string;
    /** The progress panel's title. */
    progressTitle: string;
    /** The daily goal: its label, "minutes learned / goal", and what counts. */
    timeGoal: string;
    timeVal: string;
    timeNote: string;
    /** The line under the goal: nothing learned yet (goal), minutes left, goal reached. */
    leadNone: string;
    leadLeft: string;
    leadDone: string;
    suggestTitle: string;
    /** A chapter's lesson: its number and how many the chapter has. */
    stepOf: string;
    /** About how long it takes. */
    about: string;
    /** A suggestion's button: to the lesson, the chapter's page, the test, or a finished lesson again. */
    goLesson: string;
    goChapter: string;
    goTest: string;
    goRepeat: string;
    /** Nothing is left to suggest. */
    allDone: string;
  } & Record<`why_${SuggestionWhy}`, string>
>;

export const profileCopy = {
  en: {
    gearOn: 'Settings · sound on',
    gearOff: 'Settings · sound off',
    gearMuted: 'Settings · muted',
    sounds: 'Sounds',
    quality: 'Graphics quality',
    q_auto: 'Automatic',
    q_high: 'High',
    q_low: 'Low',
    qualityNowFull: 'Now: the map with every detail.',
    qualityNowLight: 'Now: a simpler map.',
    qualityNowSlow: 'Now: a simpler map, because this device was running slowly.',
    qualityDesc:
      'Automatic watches how smoothly the map runs and makes it simpler if this device cannot keep 30 frames a second. High always shows every detail. Low always shows the simpler map.',
    qualityLowered: 'The map is simpler now, so that it runs smoothly.',
    progressTitle: 'Progress',
    timeGoal: 'Learning time today',
    timeVal: '{0} / {1} min',
    timeNote: 'Counted while a lesson, a teaching page or a conversation is open.',
    leadNone: 'You have not learned yet today. {0} minutes are enough.',
    leadLeft: '{0} min to go to today’s goal.',
    leadDone: 'Today’s goal is reached. Well done!',
    suggestTitle: 'What to learn now',
    stepOf: 'Lesson {0} of {1}',
    about: 'about {0} min',
    goLesson: 'Go to the lesson',
    goChapter: 'Open the chapter',
    goTest: 'Go to the test',
    goRepeat: 'Repeat the lesson',
    allDone: 'You have finished everything on the map.',
    why_goal: 'Your next lesson.',
    why_bridge: 'A lesson today adds a plank to your bridge.',
    why_extra: 'The goal is reached. If you feel like more, go on.',
    why_test: 'The level test is waiting for you.',
    why_chapter: 'A new chapter: read its teaching page first.',
    why_repeat: 'Repeat a finished lesson, so the words stay.',
  },
  hu: {
    gearOn: 'Beállítások · hang bekapcsolva',
    gearOff: 'Beállítások · hang kikapcsolva',
    gearMuted: 'Beállítások · némítva',
    sounds: 'Hangok',
    quality: 'Grafikai minőség',
    q_auto: 'Automatikus',
    q_high: 'Magas',
    q_low: 'Alacsony',
    qualityNowFull: 'Most: a térkép minden részlettel.',
    qualityNowLight: 'Most: egyszerűbb térkép.',
    qualityNowSlow: 'Most: egyszerűbb térkép, mert ez az eszköz lassan futott.',
    qualityDesc:
      'Az Automatikus figyeli, mennyire simán fut a térkép, és egyszerűbbre vált, ha ez az eszköz nem tart másodpercenként 30 képkockát. A Magas mindig minden részletet megmutat. Az Alacsony mindig az egyszerűbb térképet mutatja.',
    qualityLowered: 'A térkép most egyszerűbb, hogy simán fusson.',
    progressTitle: 'Haladás',
    timeGoal: 'Mai tanulási idő',
    timeVal: '{0} / {1} perc',
    timeNote: 'Akkor számoljuk, amikor lecke, tananyag vagy beszélgetés van nyitva.',
    leadNone: 'Ma még nem tanultál. {0} perc elég.',
    leadLeft: 'Még {0} perc a mai célig.',
    leadDone: 'A mai cél megvan. Szép munka!',
    suggestTitle: 'Mit tanulj most',
    stepOf: '{0}. lecke, összesen {1}',
    about: 'kb. {0} perc',
    goLesson: 'Ugrás a leckéhez',
    goChapter: 'Fejezet megnyitása',
    goTest: 'Ugrás a felmérőhöz',
    goRepeat: 'Lecke ismétlése',
    allDone: 'A térképen mindent befejeztél.',
    why_goal: 'A következő leckéd.',
    why_bridge: 'Egy mai lecke új deszkát tesz a hidadra.',
    why_extra: 'A cél megvan. Ha van még kedved, folytasd.',
    why_test: 'Vár a szintfelmérő.',
    why_chapter: 'Új fejezet: előbb olvasd el a tananyagát.',
    why_repeat: 'Ismételj át egy kész leckét, hogy megmaradjanak a szavak.',
  },
  ro: {
    gearOn: 'Setări · sunet pornit',
    gearOff: 'Setări · sunet oprit',
    gearMuted: 'Setări · fără sunet',
    sounds: 'Sunete',
    quality: 'Calitate grafică',
    q_auto: 'Automat',
    q_high: 'Înaltă',
    q_low: 'Scăzută',
    qualityNowFull: 'Acum: harta cu toate detaliile.',
    qualityNowLight: 'Acum: o hartă mai simplă.',
    qualityNowSlow: 'Acum: o hartă mai simplă, pentru că dispozitivul rula încet.',
    qualityDesc:
      'Automat urmărește cât de fluent rulează harta și o simplifică dacă dispozitivul nu ține 30 de cadre pe secundă. Înaltă arată mereu toate detaliile. Scăzută arată mereu harta mai simplă.',
    qualityLowered: 'Harta este mai simplă acum, ca să ruleze fluent.',
    progressTitle: 'Progres',
    timeGoal: 'Timpul de învățare de azi',
    timeVal: '{0} / {1} min',
    timeNote: 'Se numără cât timp e deschisă o lecție, o pagină de predare sau o conversație.',
    leadNone: 'Azi încă nu ai învățat. {0} minute sunt de ajuns.',
    leadLeft: 'Mai ai {0} min până la obiectivul de azi.',
    leadDone: 'Obiectivul de azi este atins. Bravo!',
    suggestTitle: 'Ce să înveți acum',
    stepOf: 'Lecția {0} din {1}',
    about: 'cam {0} min',
    goLesson: 'Mergi la lecție',
    goChapter: 'Deschide capitolul',
    goTest: 'Mergi la test',
    goRepeat: 'Repetă lecția',
    allDone: 'Ai terminat tot ce este pe hartă.',
    why_goal: 'Următoarea ta lecție.',
    why_bridge: 'O lecție azi mai pune o scândură la podul tău.',
    why_extra: 'Obiectivul e atins. Dacă mai ai chef, continuă.',
    why_test: 'Te așteaptă testul de nivel.',
    why_chapter: 'Un capitol nou: citește întâi pagina de predare.',
    why_repeat: 'Repetă o lecție terminată, ca să rămână cuvintele.',
  },
} as const satisfies Record<AccountLocale, ProfileCopy>;

/** `text` with its {0}, {1}… replaced by `args`. */
export const fill = (text: string, ...args: readonly (string | number)[]): string =>
  text.replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ''));
