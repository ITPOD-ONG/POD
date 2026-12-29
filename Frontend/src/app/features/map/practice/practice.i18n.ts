import type { AccountLocale } from '../../../core/domain/locale';
import type {
  CatPlace,
  PracticeGameId,
  PracticeLang,
  ProductId,
} from '../../../core/domain/practice/types';

// Practice (Phase 9, D-049): everything the interface says, in the three interface languages (D-051). Kept apart from
// map.i18n.ts, whose text is the prototype's, string for string. DRAFTS: the wording follows the team's prototype
// where it had a line and is new elsewhere; none of it has been reviewed by a native speaker yet.
// `{0}`, `{1}` are filled by fill() (core/domain/practice/types.ts).

export type PracticeCopy = Readonly<{
  title: string;
  intro: string;
  /** Shown wherever the supplied rounds are played (CNT-002). */
  draft: string;
  /** The button of the card that opens the roleplay scenes, under the games (D-065). */
  scenes: string;
  games: Readonly<Record<PracticeGameId, Readonly<{ name: string; skill: string; ask: string }>>>;
  /** A language as an adverbial: "write it {0}". */
  inLang: Readonly<Record<PracticeLang, string>>;
  langName: Readonly<Record<PracticeLang, string>>;
  close: string;
  /** `{0}` round, `{1}` rounds in the set. */
  round: string;
  /** `{0}` level. */
  level: string;
  levelAuto: string;
  again: string;
  loading: string;
  failed: string;
  retry: string;
  solved: string;
  next: string;
  check: string;
  /** Feedback by game and reason code (`game.reason`), as the rules report it. */
  feedback: Readonly<Record<string, string>>;
  found: string;
  steps: string;
  /** `{0}` row, `{1}` column. */
  podiAt: string;
  goalAt: string;
  basket: string;
  basketEmpty: string;
  /** `{0}` product. */
  remove: string;
  wagon: string;
  wagonEmpty: string;
  swap: string;
  go: string;
  clear: string;
  /** The two steps of the colour workshop: painting, then the sentence. */
  mixStep: string;
  wordStep: string;
  noRecording: string;
  listen: string;
  showText: string;
  hideText: string;
  /** `{0}` place in the list, `{1}` length of the list. */
  listAt: string;
  firstMessage: string;
  laterMessage: string;
  answerLabel: string;
  answerHint: string;
  reveal: string;
  /** `{0}` the written form. */
  revealed: string;
  summaryTitle: string;
  summaryRounds: string;
  summaryClean: string;
  summaryLevel: string;
  summaryMore: string;
  summaryNote: string;
  more: string;
  back: string;
  pictures: Readonly<{
    cat: Readonly<Record<CatPlace, string>>;
    products: Readonly<Record<ProductId, string>>;
  }>;
}>;

export const practiceCopy = {
  hu: {
    title: 'Gyakorlás',
    intro: 'Kilenc játék, szabadon. Válassz egyet: a szint magától igazodik hozzád.',
    draft: 'Vázlatos gyakorlóanyag: a csapat még nem ellenőrizte.',
    scenes: 'Jelenetek megnyitása',
    games: {
      pisica: {
        name: 'Hol a macska?',
        skill: 'Helyek a térben',
        ask: 'Válaszd ki a helyes képet!',
      },
      fire: {
        name: 'Kétnyelvű szálak',
        skill: 'Szavak párosítása',
        ask: 'Koppints egy-egy szóra mindkét oszlopban!',
      },
      traseu: {
        name: 'Podi nyomában',
        skill: 'Tájékozódás',
        ask: 'Vezesd Podit a nyilakkal, lépésről lépésre!',
      },
      piata: {
        name: 'Szombati piac',
        skill: 'Mennyiségek és főnevek',
        ask: 'Tedd az árut a kosárba!',
      },
      silabe: {
        name: 'Szótagvonat',
        skill: 'Olvasás és helyesírás',
        ask: 'Koppints sorban a szótagokra!',
      },
      culori: {
        name: 'Színműhely',
        skill: 'Színek és egyeztetés',
        ask: 'Keverj össze két festéket!',
      },
      radio: {
        name: 'Podi rádió',
        skill: 'Sorrend és emlékezet',
        ask: 'Olvasd el a szavakat, majd koppints a képekre ugyanabban a sorrendben!',
      },
      mesaj: {
        name: 'Családi üzenetek',
        skill: 'Közvetítés két nyelv között',
        ask: 'Olvasd el mindkét üzenetet. Mit adsz tovább?',
      },
      scris: {
        name: 'Titkos kód',
        skill: 'Írás emlékezetből',
        ask: 'Írd le {0}!',
      },
    },
    inLang: { ro: 'románul', hu: 'magyarul' },
    langName: { ro: 'román', hu: 'magyar' },
    close: 'Vissza a játékokhoz',
    round: '{0} / {1}',
    level: '{0}. szint',
    levelAuto: 'A szint magától igazodik.',
    again: 'Ismétlés',
    loading: 'Betöltés…',
    failed: 'A gyakorlat most nem tölthető be.',
    retry: 'Újra',
    solved: 'Helyes!',
    next: 'Tovább',
    check: 'Ellenőrzés',
    feedback: {
      'pisica.mistake.place': 'Figyeld a macska helyét az asztalhoz képest!',
      'pisica.progress.place': 'Helyes! Most keresd meg az új helyet!',
      'fire.mistake.pair': 'Próbálj ki másik párt!',
      'fire.progress.pair': 'Megvan egy pár!',
      'traseu.mistake.order': 'Figyeld a lépések sorrendjét!',
      'traseu.mistake.tree': 'Ott egy fa áll, arra nem lehet menni.',
      'traseu.mistake.edge': 'Ott véget ér a térkép.',
      'piata.mistake.count': 'Számold meg újra! Koppints az árura a kivételhez.',
      'piata.none.full': 'Tele a kosár. Koppints egy termékre a kivételhez.',
      'piata.none.empty': 'A kosár még üres.',
      'silabe.mistake.order': 'A sorrend még nem jó. Koppints egy kocsira a kivételhez.',
      'silabe.none.incomplete': 'Még van üres kocsi.',
      'culori.mistake.mix': 'Ezt keverted: {0}. Próbálj másik párost!',
      'culori.none.same': 'Ez a festék már a palettán van.',
      'culori.progress.mixed': 'Sikerült! Most egészítsd ki a mondatot.',
      'culori.mistake.agreement': 'A szín jó, de ez az alak nem illik a tárgyhoz.',
      'culori.mistake.colour': 'Ez másik szín. Nézd meg, mit kevertél!',
      'radio.mistake.order': 'Olvasd el újra! Itt tartasz: {0}.',
      'mesaj.mistake.first-plan':
        'Ez az első terv volt. A második üzenet megváltoztatta a helyszínt.',
      'mesaj.mistake.first-hour': 'A helyszín jó, de az időpont megváltozott.',
      'mesaj.mistake.other-place': 'Ez a hely nem a végső terv része.',
      'scris.mistake.wrong': 'Az első betű: {0}…',
      'scris.mistake.diacritics': 'Majdnem! Figyelj az ékezetekre.',
      'scris.none.empty': 'Írj be egy választ.',
      'scris.progress.word': 'Helyes! Jöhet a következő szó.',
    },
    found: 'megvan',
    steps: 'Lépések',
    podiAt: 'Podi helye: {0}. sor, {1}. oszlop.',
    goalAt: 'A cél: {0}. sor, {1}. oszlop.',
    basket: 'Kosár',
    basketEmpty: 'Még üres.',
    remove: 'Kivétel: {0}',
    wagon: '{0}. kocsi',
    wagonEmpty: 'üres',
    swap: 'Csere a következő kocsival',
    go: 'Indulhat a vonat',
    clear: 'Paletta törlése',
    mixStep: 'Keverés',
    wordStep: 'Mondat',
    noRecording:
      'Ehhez a játékhoz még nincs hangfelvétel. A hallás utáni gyakorláshoz jóváhagyott felvételek kellenek; addig a szavakat olvashatod.',
    listen: 'Meghallgatom',
    showText: 'Szöveg megjelenítése',
    hideText: 'Szöveg elrejtése',
    listAt: '{0}. szó a {1}-ből',
    firstMessage: 'Első üzenet',
    laterMessage: 'Később',
    answerLabel: 'Fordítás',
    answerHint: 'Írj ide',
    reveal: 'Mutasd a választ',
    revealed: 'Így írjuk: {0}',
    summaryTitle: 'Megvan a tíz kör!',
    summaryRounds: 'Megoldott körök: {0}',
    summaryClean: 'Elsőre sikerült: {0}',
    summaryLevel: 'Jelenlegi szint: {0} / 5',
    summaryMore: 'Ebben a játékban még érdemes gyakorolni.',
    summaryNote: 'A gyakorlás nem ad XP-t, és nem változtat a térképen.',
    more: 'Még tíz kör',
    back: 'Vissza a játékokhoz',
    /** The drawings' names, read out by screen readers: they describe the art, in the interface's language (D-052). */
    pictures: {
      cat: {
        under: 'A macska az asztal alatt van.',
        on: 'A macska az asztalon van.',
        left: 'A macska az asztaltól balra van.',
        right: 'A macska az asztaltól jobbra van.',
      },
      products: {
        apple: 'alma',
        pear: 'körte',
        plum: 'szilva',
        lemon: 'citrom',
        carrot: 'sárgarépa',
        tomato: 'paradicsom',
        bread: 'kenyér',
        milk: 'tej',
      },
    },
  },
  ro: {
    title: 'Exersare',
    intro: 'Nouă jocuri, la liber. Alege unul: nivelul se adaptează singur.',
    draft: 'Material de exersare în lucru: încă neverificat de echipă.',
    scenes: 'Deschide scenele',
    games: {
      pisica: {
        name: 'Unde e pisica?',
        skill: 'Poziții în spațiu',
        ask: 'Alege imaginea corectă.',
      },
      fire: {
        name: 'Fire bilingve',
        skill: 'Asocierea cuvintelor',
        ask: 'Apasă câte un cuvânt din fiecare coloană.',
      },
      traseu: {
        name: 'Pe urmele lui Podi',
        skill: 'Orientare',
        ask: 'Condu-l pe Podi cu săgețile, pas cu pas.',
      },
      piata: {
        name: 'Piața de sâmbătă',
        skill: 'Cantități și substantive',
        ask: 'Pune cumpărăturile în coș.',
      },
      silabe: {
        name: 'Trenul silabelor',
        skill: 'Citire și ortografie',
        ask: 'Atinge silabele în ordine.',
      },
      culori: {
        name: 'Atelierul de culori',
        skill: 'Culori și acord',
        ask: 'Combină două vopsele.',
      },
      radio: {
        name: 'Radio Podi',
        skill: 'Ordine și memorie',
        ask: 'Citește cuvintele, apoi atinge imaginile în aceeași ordine.',
      },
      mesaj: {
        name: 'Mesager în familie',
        skill: 'Mediere între limbi',
        ask: 'Citește ambele mesaje. Ce le transmiți?',
      },
      scris: {
        name: 'Codul secret',
        skill: 'Scriere din memorie',
        ask: 'Scrie {0}.',
      },
    },
    inLang: { ro: 'în română', hu: 'în maghiară' },
    langName: { ro: 'română', hu: 'maghiară' },
    close: 'Înapoi la jocuri',
    round: '{0} / {1}',
    level: 'Nivelul {0}',
    levelAuto: 'Nivelul se adaptează singur.',
    again: 'Recapitulare',
    loading: 'Se încarcă…',
    failed: 'Exercițiul nu poate fi încărcat acum.',
    retry: 'Încearcă din nou',
    solved: 'Corect!',
    next: 'Continuă',
    check: 'Verifică',
    feedback: {
      'pisica.mistake.place': 'Privește locul pisicii față de masă.',
      'pisica.progress.place': 'Exact! Acum găsește noua poziție.',
      'fire.mistake.pair': 'Încearcă altă pereche.',
      'fire.progress.pair': 'Ai găsit o pereche!',
      'traseu.mistake.order': 'Urmărește ordinea pașilor.',
      'traseu.mistake.tree': 'Acolo este un copac, pe acolo nu se poate trece.',
      'traseu.mistake.edge': 'Acolo se termină harta.',
      'piata.mistake.count': 'Verifică numărul fiecărui produs. Apasă pe el ca să-l scoți.',
      'piata.none.full': 'Coș plin. Apasă pe un produs ca să-l scoți.',
      'piata.none.empty': 'Coșul este încă gol.',
      'silabe.mistake.order': 'Ordinea nu este încă bună. Atinge un vagon ca să-l scoți.',
      'silabe.none.incomplete': 'Mai sunt vagoane goale.',
      'culori.mistake.mix': 'Ai obținut {0}. Încearcă altă combinație.',
      'culori.none.same': 'Vopseaua aceasta este deja pe paletă.',
      'culori.progress.mixed': 'Ai reușit! Acum completează enunțul.',
      'culori.mistake.agreement': 'Culoarea e bună, dar forma nu se potrivește cu obiectul.',
      'culori.mistake.colour': 'Aceasta este altă culoare. Uită-te ce ai obținut.',
      'radio.mistake.order': 'Citește din nou lista. Ai ajuns la poziția {0}.',
      'mesaj.mistake.first-plan': 'Acesta era primul plan. Al doilea mesaj a schimbat locul.',
      'mesaj.mistake.first-hour': 'Locul e bun, dar ora s-a schimbat.',
      'mesaj.mistake.other-place': 'Locul acesta nu face parte din planul final.',
      'scris.mistake.wrong': 'Începe cu {0}…',
      'scris.mistake.diacritics': 'Aproape! Verifică diacriticele.',
      'scris.none.empty': 'Scrie un răspuns.',
      'scris.progress.word': 'Corect! Urmează alt cuvânt.',
    },
    found: 'găsit',
    steps: 'Pași',
    podiAt: 'Podi este pe rândul {0}, coloana {1}.',
    goalAt: 'Ținta este pe rândul {0}, coloana {1}.',
    basket: 'Coș',
    basketEmpty: 'Încă gol.',
    remove: 'Scoate: {0}',
    wagon: 'Vagonul {0}',
    wagonEmpty: 'gol',
    swap: 'Schimbă cu vagonul următor',
    go: 'Pornește trenul',
    clear: 'Golește paleta',
    mixStep: 'Amestec',
    wordStep: 'Propoziție',
    noRecording:
      'Acest joc nu are încă înregistrări audio. Exercițiul de ascultare are nevoie de înregistrări aprobate; până atunci poți citi cuvintele.',
    listen: 'Ascultă',
    showText: 'Arată textul',
    hideText: 'Ascunde textul',
    listAt: 'Cuvântul {0} din {1}',
    firstMessage: 'Primul mesaj',
    laterMessage: 'Mai târziu',
    answerLabel: 'Traducere',
    answerHint: 'Scrie aici',
    reveal: 'Arată răspunsul',
    revealed: 'Se scrie așa: {0}',
    summaryTitle: 'Zece runde gata!',
    summaryRounds: 'Runde rezolvate: {0}',
    summaryClean: 'Din prima încercare: {0}',
    summaryLevel: 'Nivel actual: {0} din 5',
    summaryMore: 'Merită să mai exersezi acest joc.',
    summaryNote: 'Exersarea nu oferă XP și nu schimbă harta.',
    more: 'Încă zece runde',
    back: 'Înapoi la jocuri',
    /** The drawings' names, read out by screen readers: they describe the art, in the interface's language (D-052). */
    pictures: {
      cat: {
        under: 'Pisica stă sub masă.',
        on: 'Pisica stă pe masă.',
        left: 'Pisica stă în stânga mesei.',
        right: 'Pisica stă în dreapta mesei.',
      },
      products: {
        apple: 'măr',
        pear: 'pară',
        plum: 'prună',
        lemon: 'lămâie',
        carrot: 'morcov',
        tomato: 'roșie',
        bread: 'pâine',
        milk: 'lapte',
      },
    },
  },
  en: {
    title: 'Practice',
    intro: 'Nine games, freely. Pick one: the level adjusts to you by itself.',
    draft: 'Draft practice material: the team has not reviewed it yet.',
    scenes: 'Open the scenes',
    games: {
      pisica: {
        name: 'Where is the cat?',
        skill: 'Places in space',
        ask: 'Choose the right picture!',
      },
      fire: {
        name: 'Bilingual threads',
        skill: 'Matching words',
        ask: 'Tap one word in each column!',
      },
      traseu: {
        name: 'Follow Podi',
        skill: 'Finding the way',
        ask: 'Lead Podi with the arrows, step by step!',
      },
      piata: {
        name: 'Saturday market',
        skill: 'Quantities and nouns',
        ask: 'Put the goods in the basket!',
      },
      silabe: {
        name: 'Syllable train',
        skill: 'Reading and spelling',
        ask: 'Tap the syllables in order!',
      },
      culori: {
        name: 'Colour workshop',
        skill: 'Colours and agreement',
        ask: 'Mix two paints!',
      },
      radio: {
        name: 'Radio Podi',
        skill: 'Order and memory',
        ask: 'Read the words, then tap the pictures in the same order!',
      },
      mesaj: {
        name: 'Family messenger',
        skill: 'Passing a message between two languages',
        ask: 'Read both messages. What do you pass on?',
      },
      scris: {
        name: 'Secret code',
        skill: 'Writing from memory',
        ask: 'Write it {0}!',
      },
    },
    inLang: { ro: 'in Romanian', hu: 'in Hungarian' },
    langName: { ro: 'Romanian', hu: 'Hungarian' },
    close: 'Back to the games',
    round: '{0} / {1}',
    level: 'Level {0}',
    levelAuto: 'The level adjusts by itself.',
    again: 'Review',
    loading: 'Loading…',
    failed: 'The exercise cannot be loaded right now.',
    retry: 'Try again',
    solved: 'Correct!',
    next: 'Continue',
    check: 'Check',
    feedback: {
      'pisica.mistake.place': 'Look at where the cat is, compared with the table!',
      'pisica.progress.place': 'Correct! Now find the new place!',
      'fire.mistake.pair': 'Try another pair!',
      'fire.progress.pair': 'You found a pair!',
      'traseu.mistake.order': 'Mind the order of the steps!',
      'traseu.mistake.tree': 'A tree stands there, you cannot go that way.',
      'traseu.mistake.edge': 'The map ends there.',
      'piata.mistake.count': 'Count again! Tap an item in the basket to take it out.',
      'piata.none.full': 'The basket is full. Tap an item in it to take it out.',
      'piata.none.empty': 'The basket is still empty.',
      'silabe.mistake.order': 'The order is not right yet. Tap a wagon to empty it.',
      'silabe.none.incomplete': 'There is still an empty wagon.',
      'culori.mistake.mix': 'You mixed this: {0}. Try another pair!',
      'culori.none.same': 'That paint is already on the palette.',
      'culori.progress.mixed': 'Well done! Now complete the sentence.',
      'culori.mistake.agreement': 'The colour is right, but this form does not fit the object.',
      'culori.mistake.colour': 'That is another colour. Look at what you mixed!',
      'radio.mistake.order': 'Read it again! You are here: {0}.',
      'mesaj.mistake.first-plan': 'That was the first plan. The second message changed the place.',
      'mesaj.mistake.first-hour': 'The place is right, but the time has changed.',
      'mesaj.mistake.other-place': 'That place is not part of the final plan.',
      'scris.mistake.wrong': 'The first letter: {0}…',
      'scris.mistake.diacritics': 'Almost! Mind the accents.',
      'scris.none.empty': 'Type an answer.',
      'scris.progress.word': 'Correct! On to the next word.',
    },
    found: 'found',
    steps: 'Steps',
    podiAt: 'Podi is in row {0}, column {1}.',
    goalAt: 'The goal is in row {0}, column {1}.',
    basket: 'Basket',
    basketEmpty: 'Still empty.',
    remove: 'Take out: {0}',
    wagon: 'Wagon {0}',
    wagonEmpty: 'empty',
    swap: 'Swap with the next wagon',
    go: 'Send the train off',
    clear: 'Clear the palette',
    mixStep: 'Mixing',
    wordStep: 'Sentence',
    noRecording:
      'There is no recording for this game yet. Listening practice needs approved recordings; until then you can read the words.',
    listen: 'Listen',
    showText: 'Show the text',
    hideText: 'Hide the text',
    listAt: 'Word {0} of {1}',
    firstMessage: 'First message',
    laterMessage: 'Later',
    answerLabel: 'Translation',
    answerHint: 'Type here',
    reveal: 'Show the answer',
    revealed: 'It is written: {0}',
    summaryTitle: 'Ten rounds done!',
    summaryRounds: 'Rounds solved: {0}',
    summaryClean: 'Right the first time: {0}',
    summaryLevel: 'Current level: {0} of 5',
    summaryMore: 'This game is worth practising some more.',
    summaryNote: 'Practice gives no XP and does not change the map.',
    more: 'Ten more rounds',
    back: 'Back to the games',
    /** The drawings' names, read out by screen readers: they describe the art, in the interface's language (D-052). */
    pictures: {
      cat: {
        under: 'The cat is under the table.',
        on: 'The cat is on the table.',
        left: 'The cat is to the left of the table.',
        right: 'The cat is to the right of the table.',
      },
      products: {
        apple: 'apple',
        pear: 'pear',
        plum: 'plum',
        lemon: 'lemon',
        carrot: 'carrot',
        tomato: 'tomato',
        bread: 'bread',
        milk: 'milk',
      },
    },
  },
} as const satisfies Record<AccountLocale, PracticeCopy>;
