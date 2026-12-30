import type { CourseLang } from '../../../core/domain/course/types';
import type { AccountLocale } from '../../../core/domain/locale';

/*
 * The course's interface text (Phase 10, D-061), in the three interface languages (D-052). Instructions, feedback and
 * buttons only: what is taught (the Romanian words, their Hungarian meanings) is content and comes from the pack,
 * shown with its own `lang` whatever the interface language is.
 *
 * `art` names each illustration for a learner who cannot see it. A name describes the picture and never says the word
 * the picture stands for, in any language: it must not give the answer away.
 *
 * Draft copy: it needs a native-speaker review before release, like the rest of the interface.
 */
const en = {
  close: 'Close the lesson',
  lessonName: 'Lesson',
  next: 'Continue',
  check: 'Check',
  startOver: 'Start over',
  resumed: 'You are back where you stopped.',
  intro: 'Listen and look at the picture. This is how you say it {0}.',
  introGuided: 'Let’s look at this one again, calmly.',
  listenImage: 'Listen! Which picture goes with it?',
  readImage: 'Read the word! Which picture goes with it?',
  imageWord: 'Look at the picture! Which word goes with it?',
  match: 'Match each word with its picture!',
  matchHint: 'Tap a word, then its picture, or drag one onto the other.',
  missingLetter: 'Which letter is missing?',
  writeWord: 'Write the word {0}!',
  missingWord: 'Which word is missing from the sentence?',
  substitute: 'Change the word to match the picture!',
  pronounce: 'Now you say it!',
  right: 'Correct!',
  wrong: 'Not yet. This is the right answer:',
  wrongLetter: 'Not this letter. Try another one!',
  letterOk: 'Correct! The word is whole.',
  wrongPair: 'These two do not go together. Try again!',
  pairOk: 'You found a pair!',
  allPairs: 'You found every pair!',
  marks: 'Almost! Mind the diacritics: {0}',
  writeRetry: 'Not yet. Try once more!',
  writeReveal: 'This is how it is written:',
  review: 'Practising again',
  guided: 'Let’s look again',
  extra: 'Extra · not in the score',
  listen: 'Listen',
  listenAgain: 'Listen again',
  nowPlaying: 'The recording is playing',
  soundOff: 'The sound is off. Turn it on to hear the recordings!',
  soundOn: 'Turn the sound on',
  soundFailed: 'The recording could not be played just now. Tap the speaker and we will try again.',
  soundMissing: 'There is no recording for this word yet.',
  showWord: 'Show me the word instead',
  wordShown: 'You see the word because the recording cannot be heard just now.',
  meaning: 'It means:',
  words: 'Words',
  pictures: 'Pictures',
  paired: 'paired',
  blank: 'the missing letter',
  letterKey: 'letter {0}',
  answerLabel: 'Your answer',
  diacritics: 'Letters with diacritics',
  insert: 'Insert {0}',
  recModel: 'The model recording',
  recStart: 'Start recording',
  recStop: 'Stop recording',
  recAgain: 'Record again',
  recYours: 'Your recording',
  recNote:
    'Your recording stays on this device only and is deleted as soon as you go on. Nobody scores it.',
  recBusy: 'Recording… {0} s left',
  recDenied: 'The microphone is not available just now.',
  recUnsupported: 'This browser cannot record sound.',
  doneTitle: 'Lesson complete!',
  scoreLine: '{0} of {1} answers right at the first try',
  scoreLabel: 'Result: {0}%',
  bandHigh: 'Excellent work!',
  bandMid: 'Well done! A little more practice and you will know them for sure.',
  bandLow:
    'You made it to the end! Repeat the lesson whenever you like: every round makes it easier.',
  recapTitle: 'What you learned',
  finish: 'Continue',
  again: 'Repeat the lesson',
  failed: 'This lesson cannot be opened just now.',
  back: 'Back to the map',
  sheetIntro:
    'In this lesson you learn these words: you listen to them, recognise them, match them and write them.',
  lessonsLead:
    'Short lessons lead to the next stop. Take them in order: the next lesson always opens.',
  lessonsAllDone: 'Every lesson of the chapter is done.',
  answersOf: '{0} of {1} answers given',
  chipNew: 'New word',
  chipSpeak: 'Speaking practice',
  chipRecall: 'Do you remember?',
  buildPhrase: 'Put the words in order!',
  buildHintWords: 'Tap a word to place it. Tap a placed word to take it back.',
  buildTilesWords: 'Words to choose from',
  buildPlaceWord: 'Place the word {0}',
  buildTakeWord: 'Take back the word {0}',
  welcome: 'Hi! Come with me to the village: today we learn {0} new expressions.',
  guidedLine: 'No hurry. Look and listen once more, then we go on together.',
  alsoHere: 'You say it here too:',
  fits: 'Is this the right thing to say here?',
  fitsYes: 'Yes, it fits',
  fitsNo: 'No, it does not fit',
  fitsRight: 'Correct!',
  fitsWrongYes: 'Not quite: this is not what you say here.',
  fitsWrongNo: 'Not quite: this is exactly what you say here.',
  hereSay: 'Here you say:',
  bubbleSays: 'In the speech bubble',
  bubbleEmpty: 'An empty speech bubble',
  buildWord: 'Put the letters in order!',
  buildHint: 'Tap a letter to place it. Tap a placed letter to take it back.',
  buildSlots: 'Your word',
  buildTiles: 'Letters to choose from',
  buildEmpty: 'empty place',
  buildPlace: 'Place the letter {0}',
  buildTake: 'Take back the letter {0}',
  buildWrong: 'Not yet. Change the order and check again!',
  buildReveal: 'This is the right order:',
  dialogue: 'What do you say here? Fill the speech bubble!',
  story: 'A day in the village: fill both speech bubbles!',
  storyPart: 'Picture {0} of {1}',
  storyFirst: 'First',
  storyLater: 'Later',
  storyNext: 'Right! Now the next picture.',
  storyDone: 'The story is complete!',
  sayListen: 'Listen to the word first',
  recPlay: 'Play my recording',
  recStopPlay: 'Stop',
  sayReady: 'Well done! Listen to yourself, record again, or go on.',
  noMic: 'I cannot use the microphone now',
  sayAloud: 'Say the word aloud, twice. Tap the button when you have said it.',
  saidIt: 'I said it aloud',
  saidThanks: 'Thank you! You can go on.',
  useMic: 'I will record after all',
  sayFirst: 'Record yourself, or choose the way without a microphone, to go on.',
  answerShown: 'The right answer:',
  micAsk: 'When you tap the microphone, your browser asks whether POD may use it. You decide.',
  sayTurn: 'Your turn',
  matchPair: 'pair {0}',
  lessonsIntro: 'The lessons of the chapter build on one another. Take them in order!',
};

export type CourseCopyKey = keyof typeof en;
type Table = Readonly<Record<CourseCopyKey, string>>;

const hu: Table = {
  close: 'Lecke bezárása',
  lessonName: 'Lecke',
  next: 'Tovább',
  check: 'Ellenőrzés',
  startOver: 'Újrakezdem',
  resumed: 'Ott folytatod, ahol abbahagytad.',
  intro: 'Hallgasd meg, és nézd meg a képet! Így mondják {0}.',
  introGuided: 'Nézzük meg ezt még egyszer, nyugodtan!',
  listenImage: 'Hallgasd meg! Melyik kép illik hozzá?',
  readImage: 'Olvasd el a szót! Melyik kép illik hozzá?',
  imageWord: 'Nézd meg a képet! Melyik szó illik hozzá?',
  match: 'Párosítsd a szavakat a képekkel!',
  matchHint: 'Koppints egy szóra, majd a képére, vagy húzd az egyiket a másikra.',
  missingLetter: 'Melyik betű hiányzik?',
  writeWord: 'Írd le a szót {0}!',
  missingWord: 'Melyik szó hiányzik a mondatból?',
  substitute: 'Cseréld ki a szót a kép szerint!',
  pronounce: 'Most mondd ki te is!',
  right: 'Helyes!',
  wrong: 'Még nem. Ez a helyes válasz:',
  wrongLetter: 'Nem ez a betű. Próbálj egy másikat!',
  letterOk: 'Helyes! Megvan az egész szó.',
  wrongPair: 'Ez a kettő nem tartozik össze. Próbáld újra!',
  pairOk: 'Megvan egy pár!',
  allPairs: 'Minden pár megvan!',
  marks: 'Majdnem! Figyelj az ékezetekre: {0}',
  writeRetry: 'Még nem. Próbáld meg még egyszer!',
  writeReveal: 'Így kell írni:',
  review: 'Ismétlés',
  guided: 'Nézzük meg újra',
  extra: 'Ráadás · nem számít az eredménybe',
  listen: 'Meghallgatom',
  listenAgain: 'Újra meghallgatom',
  nowPlaying: 'Szól a felvétel',
  soundOff: 'A hang ki van kapcsolva. Kapcsold be, hogy halld a felvételeket!',
  soundOn: 'Hang bekapcsolása',
  soundFailed:
    'A felvételt most nem sikerült lejátszani. Koppints a hangszóróra, és megpróbáljuk újra.',
  soundMissing: 'Ehhez a szóhoz még nincs hangfelvétel.',
  showWord: 'Inkább mutasd a szót',
  wordShown: 'A szót azért látod, mert a felvétel most nem hallható.',
  meaning: 'Jelentése:',
  words: 'Szavak',
  pictures: 'Képek',
  paired: 'párosítva',
  blank: 'a hiányzó betű',
  letterKey: '{0} betű',
  answerLabel: 'A válaszod',
  diacritics: 'Ékezetes betűk',
  insert: '{0} beszúrása',
  recModel: 'A mintafelvétel',
  recStart: 'Felvétel indítása',
  recStop: 'Felvétel leállítása',
  recAgain: 'Újra felveszem',
  recYours: 'A te felvételed',
  recNote:
    'A felvételed csak ezen az eszközön marad, és törlődik, amint továbblépsz. Senki sem pontozza.',
  recBusy: 'Felvétel… még {0} mp',
  recDenied: 'A mikrofon most nem érhető el.',
  recUnsupported: 'Ez a böngésző nem tud hangot felvenni.',
  doneTitle: 'Lecke kész!',
  scoreLine: '{1} válaszból {0} elsőre helyes',
  scoreLabel: 'Eredmény: {0}%',
  bandHigh: 'Kiváló munka!',
  bandMid: 'Szép munka! Még egy kis gyakorlás, és biztosan menni fog.',
  bandLow:
    'Végigcsináltad! Ismételd meg a leckét, amikor csak szeretnéd: minden körrel könnyebb lesz.',
  recapTitle: 'Ezt tanultad',
  finish: 'Tovább',
  again: 'Megismétlem a leckét',
  failed: 'Ezt a leckét most nem lehet megnyitni.',
  back: 'Vissza a térképre',
  sheetIntro:
    'Ebben a leckében ezeket a szavakat tanulod meg: meghallgatod, felismered, párosítod és leírod őket.',
  lessonsLead:
    'Rövid leckék vezetnek a következő állomásig. Sorban haladj: mindig a következő lecke nyílik meg.',
  lessonsAllDone: 'A fejezet minden leckéje kész.',
  answersOf: '{1} válaszból {0} megvan',
  chipNew: 'Új szó',
  chipSpeak: 'Kiejtés gyakorlása',
  chipRecall: 'Emlékszel még?',
  buildPhrase: 'Rakd sorba a szavakat!',
  buildHintWords: 'Koppints egy szóra, hogy a helyére kerüljön. Ha visszavennéd, koppints rá újra.',
  buildTilesWords: 'Választható szavak',
  buildPlaceWord: '{0} szó lerakása',
  buildTakeWord: '{0} szó visszavétele',
  welcome: 'Szia! Gyere velem a faluba: ma {0} új kifejezést tanulunk.',
  guidedLine: 'Nem sietünk. Nézd és hallgasd meg még egyszer, aztán megyünk tovább együtt.',
  alsoHere: 'Itt is ezt mondod:',
  fits: 'Ezt kell itt mondani?',
  fitsYes: 'Igen, ide illik',
  fitsNo: 'Nem, nem illik ide',
  fitsRight: 'Helyes!',
  fitsWrongYes: 'Nem egészen: itt nem ezt mondod.',
  fitsWrongNo: 'Nem egészen: itt pontosan ezt mondod.',
  hereSay: 'Itt ezt mondod:',
  bubbleSays: 'A szövegbuborékban',
  bubbleEmpty: 'Üres szövegbuborék',
  buildWord: 'Rakd sorba a betűket!',
  buildHint: 'Koppints egy betűre, hogy a helyére kerüljön. Ha visszavennéd, koppints rá újra.',
  buildSlots: 'A te szavad',
  buildTiles: 'Választható betűk',
  buildEmpty: 'üres hely',
  buildPlace: '{0} betű lerakása',
  buildTake: '{0} betű visszavétele',
  buildWrong: 'Még nem. Változtass a sorrenden, és ellenőrizd újra!',
  buildReveal: 'Ez a helyes sorrend:',
  dialogue: 'Mit mondasz itt? Töltsd ki a szövegbuborékot!',
  story: 'Egy nap a faluban: töltsd ki mindkét szövegbuborékot!',
  storyPart: '{0}. kép, összesen {1}',
  storyFirst: 'Először',
  storyLater: 'Később',
  storyNext: 'Így van! Jöhet a következő kép.',
  storyDone: 'Kész a történet!',
  sayListen: 'Először hallgasd meg a szót',
  recPlay: 'Visszahallgatom',
  recStopPlay: 'Leállítom',
  sayReady: 'Szép volt! Hallgasd vissza, vedd fel újra, vagy lépj tovább.',
  noMic: 'Most nem tudom használni a mikrofont',
  sayAloud: 'Mondd ki hangosan a szót, kétszer. Ha kimondtad, koppints a gombra.',
  saidIt: 'Kimondtam hangosan',
  saidThanks: 'Köszönöm! Mehetsz tovább.',
  useMic: 'Mégis felveszem',
  sayFirst: 'A továbblépéshez vedd fel magad, vagy válaszd a mikrofon nélküli utat.',
  answerShown: 'A helyes válasz:',
  micAsk: 'Ha a mikrofonra koppintasz, a böngésző megkérdezi, használhatja-e a POD. Te döntesz.',
  sayTurn: 'Te jössz',
  matchPair: '{0}. pár',
  lessonsIntro: 'A fejezet leckéi egymásra épülnek. Sorban haladj!',
};

const ro: Table = {
  close: 'Închide lecția',
  lessonName: 'Lecție',
  next: 'Continuă',
  check: 'Verifică',
  startOver: 'O iau de la început',
  resumed: 'Continui de unde ai rămas.',
  intro: 'Ascultă și privește imaginea! Așa se spune {0}.',
  introGuided: 'Hai să ne mai uităm o dată, cu calm!',
  listenImage: 'Ascultă! Care imagine se potrivește?',
  readImage: 'Citește cuvântul! Care imagine se potrivește?',
  imageWord: 'Privește imaginea! Care cuvânt se potrivește?',
  match: 'Leagă fiecare cuvânt de imaginea lui!',
  matchHint: 'Atinge un cuvânt, apoi imaginea lui, sau trage unul peste celălalt.',
  missingLetter: 'Ce literă lipsește?',
  writeWord: 'Scrie cuvântul {0}!',
  missingWord: 'Ce cuvânt lipsește din propoziție?',
  substitute: 'Schimbă cuvântul după imagine!',
  pronounce: 'Acum spune și tu!',
  right: 'Corect!',
  wrong: 'Încă nu. Acesta este răspunsul corect:',
  wrongLetter: 'Nu este litera aceasta. Încearcă alta!',
  letterOk: 'Corect! Cuvântul este întreg.',
  wrongPair: 'Acestea două nu se potrivesc. Mai încearcă!',
  pairOk: 'Ai găsit o pereche!',
  allPairs: 'Ai găsit toate perechile!',
  marks: 'Aproape! Ai grijă la diacritice: {0}',
  writeRetry: 'Încă nu. Mai încearcă o dată!',
  writeReveal: 'Așa se scrie:',
  review: 'Mai exersăm',
  guided: 'Ne mai uităm o dată',
  extra: 'În plus · nu intră în rezultat',
  listen: 'Ascultă',
  listenAgain: 'Ascultă din nou',
  nowPlaying: 'Se aude înregistrarea',
  soundOff: 'Sunetul este oprit. Pornește-l ca să auzi înregistrările!',
  soundOn: 'Pornește sunetul',
  soundFailed: 'Înregistrarea nu a putut fi redată acum. Atinge difuzorul și încercăm din nou.',
  soundMissing: 'Pentru acest cuvânt nu există încă o înregistrare.',
  showWord: 'Arată-mi mai bine cuvântul',
  wordShown: 'Vezi cuvântul pentru că înregistrarea nu se aude acum.',
  meaning: 'Înseamnă:',
  words: 'Cuvinte',
  pictures: 'Imagini',
  paired: 'pereche găsită',
  blank: 'litera care lipsește',
  letterKey: 'litera {0}',
  answerLabel: 'Răspunsul tău',
  diacritics: 'Litere cu diacritice',
  insert: 'Inserează {0}',
  recModel: 'Înregistrarea-model',
  recStart: 'Pornește înregistrarea',
  recStop: 'Oprește înregistrarea',
  recAgain: 'Înregistrez din nou',
  recYours: 'Înregistrarea ta',
  recNote:
    'Înregistrarea ta rămâne doar pe acest dispozitiv și se șterge imediat ce mergi mai departe. Nimeni nu o notează.',
  recBusy: 'Se înregistrează… încă {0} s',
  recDenied: 'Microfonul nu este disponibil acum.',
  recUnsupported: 'Acest browser nu poate înregistra sunet.',
  doneTitle: 'Lecție terminată!',
  scoreLine: '{0} din {1} răspunsuri corecte din prima',
  scoreLabel: 'Rezultat: {0}%',
  bandHigh: 'Excelent!',
  bandMid: 'Bravo! Încă puțin exercițiu și le vei ști sigur.',
  bandLow: 'Ai ajuns până la capăt! Repetă lecția oricând vrei: cu fiecare rundă devine mai ușor.',
  recapTitle: 'Ce ai învățat',
  finish: 'Continuă',
  again: 'Repet lecția',
  failed: 'Lecția nu poate fi deschisă acum.',
  back: 'Înapoi la hartă',
  sheetIntro:
    'În această lecție înveți aceste cuvinte: le asculți, le recunoști, le potrivești și le scrii.',
  lessonsLead:
    'Lecții scurte duc la următoarea etapă. Mergi în ordine: se deschide mereu lecția următoare.',
  lessonsAllDone: 'Toate lecțiile capitolului sunt gata.',
  answersOf: '{0} din {1} răspunsuri date',
  chipNew: 'Cuvânt nou',
  chipSpeak: 'Exersăm pronunția',
  chipRecall: 'Îți mai amintești?',
  buildPhrase: 'Pune cuvintele în ordine!',
  buildHintWords: 'Atinge un cuvânt ca să îl așezi. Atinge un cuvânt așezat ca să îl iei înapoi.',
  buildTilesWords: 'Cuvinte din care alegi',
  buildPlaceWord: 'Așază cuvântul {0}',
  buildTakeWord: 'Ia înapoi cuvântul {0}',
  welcome: 'Bine ai venit! Vino cu mine în sat: azi învățăm {0} expresii noi.',
  guidedLine: 'Nu ne grăbim. Privește și ascultă încă o dată, apoi mergem mai departe împreună.',
  alsoHere: 'Și aici spui la fel:',
  fits: 'Asta se spune aici?',
  fitsYes: 'Da, se potrivește',
  fitsNo: 'Nu, nu se potrivește',
  fitsRight: 'Corect!',
  fitsWrongYes: 'Nu chiar: aici nu spui asta.',
  fitsWrongNo: 'Nu chiar: aici spui exact asta.',
  hereSay: 'Aici spui:',
  bubbleSays: 'În balonul de dialog',
  bubbleEmpty: 'Un balon de dialog gol',
  buildWord: 'Pune literele în ordine!',
  buildHint: 'Atinge o literă ca să o așezi. Atinge o literă așezată ca să o iei înapoi.',
  buildSlots: 'Cuvântul tău',
  buildTiles: 'Litere din care alegi',
  buildEmpty: 'loc liber',
  buildPlace: 'Așază litera {0}',
  buildTake: 'Ia înapoi litera {0}',
  buildWrong: 'Încă nu. Schimbă ordinea și verifică din nou!',
  buildReveal: 'Aceasta este ordinea corectă:',
  dialogue: 'Ce spui aici? Completează balonul de dialog!',
  story: 'O zi în sat: completează ambele baloane de dialog!',
  storyPart: 'Imaginea {0} din {1}',
  storyFirst: 'Mai întâi',
  storyLater: 'Mai târziu',
  storyNext: 'Așa e! Urmează imaginea următoare.',
  storyDone: 'Povestea este gata!',
  sayListen: 'Ascultă mai întâi cuvântul',
  recPlay: 'Ascult înregistrarea mea',
  recStopPlay: 'Oprește',
  sayReady: 'Bravo! Ascultă-te, înregistrează din nou sau mergi mai departe.',
  noMic: 'Nu pot folosi microfonul acum',
  sayAloud: 'Spune cuvântul cu voce tare, de două ori. Când l-ai spus, atinge butonul.',
  saidIt: 'L-am spus cu voce tare',
  saidThanks: 'Mulțumesc! Poți merge mai departe.',
  useMic: 'Înregistrez totuși',
  sayFirst: 'Ca să mergi mai departe, înregistrează-te sau alege calea fără microfon.',
  answerShown: 'Răspunsul corect:',
  micAsk: 'Când atingi microfonul, browserul te întreabă dacă POD îl poate folosi. Tu hotărăști.',
  sayTurn: 'E rândul tău',
  matchPair: 'perechea {0}',
  lessonsIntro: 'Lecțiile capitolului se construiesc una pe alta. Mergi în ordine!',
};

export const courseCopy: Readonly<Record<AccountLocale, Table>> = { en, hu, ro };

/** "in Romanian", as the instruction says it: the language that is taught, named in the interface language. */
export const IN_LANG: Readonly<Record<AccountLocale, Readonly<Record<CourseLang, string>>>> = {
  en: { ro: 'in Romanian', hu: 'in Hungarian' },
  hu: { ro: 'románul', hu: 'magyarul' },
  ro: { ro: 'în română', hu: 'în maghiară' },
};

/** What each illustration shows, by its id. Never the word it stands for. */
export const ART_NAMES: Readonly<Record<AccountLocale, Readonly<Record<string, string>>>> = {
  en: {
    'hello.street':
      'A village street: two children have walked up to each other and clap their hands together',
    'hello.door':
      'A child with flowers in hand has come up to the door of a house; a friend stands in the open door with a hand raised',
    'hello.bakery':
      'In front of the bakery two children have walked up to each other and shake hands; the baker stands in the door with a hand raised',
    'hello.podi':
      'A child has come along the path to the wooden fence where Podi is, and reaches out to Podi with both arms',
    'hello.park':
      'In the park two children run up to each other with open arms; a ball lies beside them',
    'bye.gate':
      'A child with a basket walks away from the village gate and looks back with a hand raised; far behind, a friend stays in the gateway',
    'bye.door':
      'A child with a backpack walks out of the garden, away from the house, and looks back with a hand raised; a friend stays in the open door',
    'bye.path':
      'A child walks away along the path over the hill and looks back; another child stays behind with a hand raised',
    'bye.podi':
      'A child walks away from the wooden fence and looks back at Podi with a hand raised',
    'bye.park':
      'In the park two children walk away from each other in opposite directions, far apart, each looking back with a hand raised',
    'hi.gate':
      'In front of the village gate two children have walked up to each other and shake hands',
    'hi.market':
      'A child with a basket has come to the market stall; the man behind it holds out an apple to her',
    'hi.path':
      'At the signpost on the path two children have walked up to each other and clap their hands together',
    'hi.bakery':
      'A child with a backpack has come to the bakery door with both arms out; the baker in the door holds out a loaf',
    'hi.park':
      'In the park two children have walked up to each other; one holds out a ball to the other',
    'goodbye.bakery':
      'A child with a loaf walks away from the bakery and looks back with a hand raised; the baker stays in the door with a hand raised',
    'goodbye.gate':
      'A child with a backpack walks away from the village gate and looks back with a hand raised; a grandmother stays in the gateway',
    'goodbye.market':
      'A child with a basket walks away from the market stall and looks back with a hand raised; the man stays behind his stall with a hand raised',
    'goodbye.house':
      'A child with a basket walks out of the garden, away from the house, and looks back with a hand raised; a grandmother stays in the open door',
    'goodbye.street':
      'A child with a backpack walks out of the village street and looks back with a hand raised; far behind, a friend stays at her door',
    'morning.street':
      'The sun comes up over the roofs and a rooster crows; two children with school bags have walked up to each other in the street and clap their hands together',
    'morning.bed':
      'The sun comes up in the window of a bedroom; a child in pyjamas stretches beside the bed, and a grandmother looks in at the door',
    'morning.podi':
      'The sun comes up over the meadow and a rooster crows on the fence; a child reaches out to Podi with both arms',
    'morning.bakery':
      'The sun comes up behind the hills and a rooster crows; a child with a basket comes to the bakery, where the baker stands in the door with a fresh loaf',
    'morning.door':
      'The sun comes up and a rooster crows on the fence; a child in pyjamas stretches in the open door of a house, and a friend with a school bag comes up the path',
    'night.door':
      'The moon and stars are out and the windows are lit; a child with a lantern walks away from the house and looks back, and a friend in pyjamas stays in the open door',
    'night.bed':
      'The moon shines in the window of a bedroom and the bedside lamp is lit; a child lies in bed with eyes shut, and a grandmother stands at the door with a hand raised',
    'night.podi':
      'The moon and stars are out over the meadow; a child with a lantern walks away from the wooden fence and looks back at Podi',
    'night.street':
      'The moon and stars are out over the street, its windows and lamp lit; a child with a lantern walks away and looks back, and a friend in pyjamas stays at her door',
    'night.gate':
      'The moon and stars are out over the village gate, its lamp lit; a child with a lantern walks away and looks back, and a friend stays in the gateway',
    '': 'A picture that is not ready yet',
  },
  hu: {
    'hello.street': 'Falusi utca: két gyerek odalépett egymáshoz, és összecsapják a tenyerüket',
    'hello.door':
      'Egy gyerek virággal a kezében a ház ajtajához érkezett; a barátja a nyitott ajtóban áll, felemelt kézzel',
    'hello.bakery':
      'A pékség előtt két gyerek odalépett egymáshoz, és kezet fognak; a pék az ajtóban áll, felemelt kézzel',
    'hello.podi':
      'Egy gyerek az ösvényen a fakerítéshez érkezett, ahol Podi van, és mindkét karját Podi felé nyújtja',
    'hello.park':
      'A parkban két gyerek kitárt karral szalad egymás felé; mellettük egy labda van a földön',
    'bye.gate':
      'Egy kosaras gyerek elsétál a falu kapujától, visszanéz, és felemeli a kezét; a barátja messze mögötte a kapuban marad',
    'bye.door':
      'Egy hátizsákos gyerek kisétál a kertből, távolodik a háztól, visszanéz, és felemeli a kezét; a barátja a nyitott ajtóban marad',
    'bye.path':
      'Egy gyerek a dombon át vezető ösvényen távolodik, és visszanéz; egy másik gyerek ott marad, felemelt kézzel',
    'bye.podi': 'Egy gyerek elsétál a fakerítéstől, visszanéz Podira, és felemeli a kezét',
    'bye.park':
      'A parkban két gyerek ellenkező irányba távolodik egymástól, már messze járnak; mindketten visszanéznek, felemelt kézzel',
    'hi.gate': 'A falu kapuja előtt két gyerek odalépett egymáshoz, és kezet fognak',
    'hi.market':
      'Egy kosaras gyerek a piaci standhoz érkezett; az árus a pult mögül almát nyújt felé',
    'hi.path':
      'Az ösvény útjelző táblájánál két gyerek odalépett egymáshoz, és összecsapják a tenyerüket',
    'hi.bakery':
      'Egy hátizsákos gyerek kitárt karral a pékség ajtajához érkezett; a pék az ajtóból egy cipót nyújt felé',
    'hi.park': 'A parkban két gyerek odalépett egymáshoz; az egyik labdát nyújt a másiknak',
    'goodbye.bakery':
      'Egy gyerek cipóval a kezében elsétál a pékségtől, visszanéz, és felemeli a kezét; a pék az ajtóban marad, felemelt kézzel',
    'goodbye.gate':
      'Egy hátizsákos gyerek elsétál a falu kapujától, visszanéz, és felemeli a kezét; a nagymama a kapuban marad',
    'goodbye.market':
      'Egy kosaras gyerek elsétál a piaci standtól, visszanéz, és felemeli a kezét; az árus a pultja mögött marad, felemelt kézzel',
    'goodbye.house':
      'Egy kosaras gyerek kisétál a kertből, távolodik a háztól, visszanéz, és felemeli a kezét; a nagymama a nyitott ajtóban marad',
    'goodbye.street':
      'Egy hátizsákos gyerek kisétál a falusi utcából, visszanéz, és felemeli a kezét; a barátja messze mögötte az ajtajában marad',
    'morning.street':
      'Felkel a nap a háztetők fölött, kukorékol a kakas; két iskolatáskás gyerek odalépett egymáshoz az utcán, és összecsapják a tenyerüket',
    'morning.bed':
      'Felkel a nap a hálószoba ablakában; egy pizsamás gyerek nyújtózik az ágy mellett, a nagymama benéz az ajtón',
    'morning.podi':
      'Felkel a nap a rét fölött, a kerítésen kukorékol a kakas; egy gyerek mindkét karját Podi felé nyújtja',
    'morning.bakery':
      'Felkel a nap a dombok mögött, kukorékol a kakas; egy kosaras gyerek a pékséghez érkezik, a pék friss cipóval áll az ajtóban',
    'morning.door':
      'Felkel a nap, a kerítésen kukorékol a kakas; egy pizsamás gyerek nyújtózik a ház nyitott ajtajában, a barátja iskolatáskával jön az ösvényen',
    'night.door':
      'Fent a hold és a csillagok, világítanak az ablakok; egy lámpást vivő gyerek távolodik a háztól, és visszanéz, a barátja pizsamában a nyitott ajtóban marad',
    'night.bed':
      'A hálószoba ablakán besüt a hold, ég az éjjeli lámpa; egy gyerek csukott szemmel fekszik az ágyban, a nagymama felemelt kézzel áll az ajtóban',
    'night.podi':
      'Fent a hold és a csillagok a rét fölött; egy lámpást vivő gyerek elsétál a fakerítéstől, és visszanéz Podira',
    'night.street':
      'Fent a hold és a csillagok az utca fölött, világítanak az ablakok és a lámpa; egy lámpást vivő gyerek távolodik, és visszanéz, a barátja pizsamában az ajtajában marad',
    'night.gate':
      'Fent a hold és a csillagok a falu kapuja fölött, ég a kapu lámpája; egy lámpást vivő gyerek távolodik, és visszanéz, a barátja a kapuban marad',
    '': 'Egy kép, amely még nem készült el',
  },
  ro: {
    'hello.street': 'O stradă din sat: doi copii au ajuns unul lângă celălalt și bat palma',
    'hello.door':
      'Un copil cu flori în mână a ajuns la ușa casei; prietenul lui stă în ușa deschisă, cu mâna ridicată',
    'hello.bakery':
      'În fața brutăriei doi copii au ajuns unul lângă celălalt și își dau mâna; brutarul stă în ușă, cu mâna ridicată',
    'hello.podi':
      'Un copil a venit pe cărare la gardul de lemn unde este Podi și întinde amândouă brațele spre Podi',
    'hello.park':
      'În parc doi copii aleargă unul spre celălalt cu brațele deschise; lângă ei este o minge',
    'bye.gate':
      'Un copil cu un coș se îndepărtează de poarta satului, privește înapoi și ridică mâna; prietenul lui rămâne departe în urmă, în poartă',
    'bye.door':
      'Un copil cu ghiozdan iese din grădină, se îndepărtează de casă, privește înapoi și ridică mâna; prietenul lui rămâne în ușa deschisă',
    'bye.path':
      'Un copil se îndepărtează pe cărarea de peste deal și privește înapoi; alt copil rămâne pe loc, cu mâna ridicată',
    'bye.podi':
      'Un copil se îndepărtează de gardul de lemn, privește înapoi spre Podi și ridică mâna',
    'bye.park':
      'În parc doi copii se îndepărtează unul de altul în direcții opuse și sunt deja departe; amândoi privesc înapoi, cu mâna ridicată',
    'hi.gate': 'În fața porții satului doi copii au ajuns unul lângă celălalt și își dau mâna',
    'hi.market':
      'Un copil cu un coș a ajuns la taraba din piață; vânzătorul îi întinde un măr de după tarabă',
    'hi.path': 'La indicatorul de pe cărare doi copii au ajuns unul lângă celălalt și bat palma',
    'hi.bakery':
      'Un copil cu ghiozdan a ajuns cu brațele întinse la ușa brutăriei; brutarul îi întinde o pâine din ușă',
    'hi.park': 'În parc doi copii au ajuns unul lângă celălalt; unul îi întinde celuilalt o minge',
    'goodbye.bakery':
      'Un copil cu o pâine se îndepărtează de brutărie, privește înapoi și ridică mâna; brutarul rămâne în ușă, cu mâna ridicată',
    'goodbye.gate':
      'Un copil cu ghiozdan se îndepărtează de poarta satului, privește înapoi și ridică mâna; bunica rămâne în poartă',
    'goodbye.market':
      'Un copil cu un coș se îndepărtează de taraba din piață, privește înapoi și ridică mâna; vânzătorul rămâne la tarabă, cu mâna ridicată',
    'goodbye.house':
      'Un copil cu un coș iese din grădină, se îndepărtează de casă, privește înapoi și ridică mâna; bunica rămâne în ușa deschisă',
    'goodbye.street':
      'Un copil cu ghiozdan iese de pe strada satului, privește înapoi și ridică mâna; prietena lui rămâne departe în urmă, la ușa ei',
    'morning.street':
      'Soarele răsare peste acoperișuri și cocoșul cântă; doi copii cu ghiozdane au ajuns unul lângă celălalt pe stradă și bat palma',
    'morning.bed':
      'Soarele răsare în fereastra dormitorului; un copil în pijama se întinde lângă pat, iar bunica se uită pe ușă',
    'morning.podi':
      'Soarele răsare peste pajiște și cocoșul cântă pe gard; un copil întinde amândouă brațele spre Podi',
    'morning.bakery':
      'Soarele răsare în spatele dealurilor și cocoșul cântă; un copil cu un coș ajunge la brutărie, unde brutarul stă în ușă cu o pâine proaspătă',
    'morning.door':
      'Soarele răsare și cocoșul cântă pe gard; un copil în pijama se întinde în ușa deschisă a casei, iar un prieten cu ghiozdan vine pe cărare',
    'night.door':
      'Luna și stelele sunt pe cer, iar ferestrele sunt luminate; un copil cu un felinar se îndepărtează de casă și privește înapoi, iar prietena lui, în pijama, rămâne în ușa deschisă',
    'night.bed':
      'Luna se vede în fereastra dormitorului, iar veioza este aprinsă; un copil stă în pat cu ochii închiși, iar bunica stă în ușă, cu mâna ridicată',
    'night.podi':
      'Luna și stelele sunt pe cer deasupra pajiștii; un copil cu un felinar se îndepărtează de gardul de lemn și privește înapoi spre Podi',
    'night.street':
      'Luna și stelele sunt pe cer deasupra străzii, cu ferestrele și felinarul aprinse; un copil cu un felinar se îndepărtează și privește înapoi, iar prietena lui, în pijama, rămâne la ușa ei',
    'night.gate':
      'Luna și stelele sunt pe cer deasupra porții satului, cu lampa ei aprinsă; un copil cu un felinar se îndepărtează și privește înapoi, iar prietena lui rămâne în poartă',
    '': 'O imagine care nu este încă gata',
  },
};

export type CourseCopy = Table;
export const artName = (locale: AccountLocale, id: string): string =>
  ART_NAMES[locale][id] ?? ART_NAMES[locale][''] ?? '';

/** The text with {0}, {1}… filled in. */
export function fillCopy(text: string, ...args: readonly (string | number)[]): string {
  return text.replace(/\{(\d)\}/g, (_match, i: string) => String(args[Number(i)] ?? ''));
}
