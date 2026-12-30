import type { AccountLocale } from '../../../../core/domain/locale';

/** The Social tab's sections (D-072), in the order of its bar. */
export const SOCIAL_SECTIONS = ['profile', 'chat', 'ranking', 'teams', 'class'] as const;
export type SocialSection = (typeof SOCIAL_SECTIONS)[number];

/** The leaderboard's two periods. */
export const RANKING_PERIODS = ['week', 'total'] as const;
export type RankingPeriod = (typeof RANKING_PERIODS)[number];

/**
 * The Social tab's text (D-072), not the prototype's: the tab's name, its five sections, and the previews of the
 * four that are not built yet. Every preview says that it is one; the leaderboard's names and numbers are examples
 * and say so.
 */
export type SocialCopy = Readonly<{
  /** The tab's name in the dock, and the name of the bar of sections. */
  tab: string;
  sections: string;
  section: Readonly<Record<SocialSection, string>>;
  /** Each section's name under its icon in the bar (D-074): one short word, which is also the button's name. */
  short: Readonly<Record<SocialSection, string>>;
  /** Under every preview: nothing in it works yet. */
  previewNote: string;
  /** The label of invented names and numbers. */
  example: string;

  chatTitle: string;
  chatLede: string;
  /** An example conversation: Podi's greeting, the learner's question, then Podi's answer below. */
  chatLines: readonly [string, string];
  /** Podi's answer: the Romanian phrase (marked as Romanian on the page), then what Podi says about it. */
  chatWord: string;
  chatTip: string;
  chatYou: string;
  chatField: string;
  chatSpeak: string;
  chatSend: string;

  rankTitle: string;
  rankLede: string;
  rankPeriod: string;
  period: Readonly<Record<RankingPeriod, string>>;
  rankYou: string;
  rankYourPlace: string;
  /** Ten invented nicknames, for the example. */
  rankNames: readonly string[];

  teamsTitle: string;
  teamsLede: string;
  teamYours: string;
  teamFree: string;
  teamCups: string;
  teamChat: string;
  teamChatText: string;
  teamContests: string;
  teamContestsText: string;
  teamCreate: string;
  teamJoin: string;

  classTitle: string;
  classLede: string;
  classCode: string;
  classJoin: string;
  classHomework: string;
  classHomeworkText: string;
  classProgress: string;
  classProgressText: string;
}>;

export const socialCopy: Readonly<Record<AccountLocale, SocialCopy>> = {
  en: {
    tab: 'Social',
    sections: 'Sections of Social',
    section: {
      profile: 'Profile',
      chat: 'Chat with Podi',
      ranking: 'Leaderboard',
      teams: 'Teams',
      class: 'Classroom',
    },
    short: { profile: 'Profile', chat: 'Chat', ranking: 'Ranking', teams: 'Teams', class: 'Class' },
    previewNote: 'This is a preview. Nothing here works yet.',
    example: 'Example data',

    chatTitle: 'Talk to Podi, by voice or in writing',
    chatLede:
      'Podi will answer your questions and practise Romanian with you, like a patient friend.',
    chatLines: ['Hi! What shall we talk about today?', 'How do I say “thank you” in Romanian?'],
    chatWord: '“Mulțumesc!”',
    chatTip: 'Try saying it out loud.',
    chatYou: 'You',
    chatField: 'Write to Podi…',
    chatSpeak: 'Speak',
    chatSend: 'Send',

    rankTitle: 'Who has the most XP?',
    rankLede:
      'The ten learners with the most XP, and your own place. Everyone appears under a nickname.',
    rankPeriod: 'Period',
    period: { week: 'This week', total: 'All time' },
    rankYou: 'You',
    rankYourPlace: 'Your place',
    rankNames: [
      'Brave Fox',
      'Clever Owl',
      'Quick Hare',
      'Merry Otter',
      'Bold Stag',
      'Calm Heron',
      'Bright Lynx',
      'Kind Bear',
      'Swift Swallow',
      'Wise Badger',
    ],

    teamsTitle: 'Learn in a team of five',
    teamsLede:
      'Teams of five collect cups in competitions. The cups count in the contest for the camp.',
    teamYours: 'Your team',
    teamFree: 'Free place',
    teamCups: '0 cups',
    teamChat: 'Team chat',
    teamChatText: 'Ready-made messages and stickers only, so that the chat stays safe.',
    teamContests: 'Competitions',
    teamContestsText: 'Exercises played as a team. Every win brings a cup.',
    teamCreate: 'Create a team',
    teamJoin: 'Join with a code',

    classTitle: 'Your class, with your teacher',
    classLede:
      'Your teacher creates the class and gives you a code. There you get homework, and your teacher sees your progress.',
    classCode: 'Class code',
    classJoin: 'Join the class',
    classHomework: 'Homework',
    classHomeworkText: 'Lessons your teacher chooses, each with a deadline.',
    classProgress: 'Progress',
    classProgressText: 'Your teacher sees which lessons you have finished.',
  },
  hu: {
    tab: 'Közösség',
    sections: 'A Közösség részei',
    section: {
      profile: 'Profil',
      chat: 'Csevegés Podival',
      ranking: 'Ranglista',
      teams: 'Csapatok',
      class: 'Osztály',
    },
    short: {
      profile: 'Profil',
      chat: 'Csevegés',
      ranking: 'Ranglista',
      teams: 'Csapatok',
      class: 'Osztály',
    },
    previewNote: 'Ez egy előnézet. Itt még semmi sem működik.',
    example: 'Példaadatok',

    chatTitle: 'Beszélgess Podival, hangban vagy írásban',
    chatLede: 'Podi válaszol a kérdéseidre, és románul gyakorol veled, mint egy türelmes barát.',
    chatLines: ['Szia! Miről beszélgessünk ma?', 'Hogy mondom románul, hogy „köszönöm”?'],
    chatWord: '„Mulțumesc!”',
    chatTip: 'Próbáld ki hangosan is.',
    chatYou: 'Te',
    chatField: 'Írj Podinak…',
    chatSpeak: 'Beszélj',
    chatSend: 'Küldés',

    rankTitle: 'Kinek van a legtöbb XP-je?',
    rankLede: 'A tíz legtöbb XP-t gyűjtő tanuló és a te helyed. Mindenki becenéven szerepel.',
    rankPeriod: 'Időszak',
    period: { week: 'Ezen a héten', total: 'Összesen' },
    rankYou: 'Te',
    rankYourPlace: 'A te helyed',
    rankNames: [
      'Bátor Róka',
      'Okos Bagoly',
      'Fürge Nyúl',
      'Vidám Vidra',
      'Merész Szarvas',
      'Nyugodt Gém',
      'Élénk Hiúz',
      'Kedves Medve',
      'Gyors Fecske',
      'Bölcs Borz',
    ],

    teamsTitle: 'Tanulj ötfős csapatban',
    teamsLede:
      'Az ötfős csapatok versenyeken gyűjtenek kupákat. A kupák a tábori versenyben számítanak.',
    teamYours: 'A csapatod',
    teamFree: 'Szabad hely',
    teamCups: '0 kupa',
    teamChat: 'Csapatcsevegés',
    teamChatText: 'Csak kész üzenetek és matricák, hogy a csevegés biztonságos maradjon.',
    teamContests: 'Versenyek',
    teamContestsText: 'Csapatban játszott gyakorlatok. Minden győzelem egy kupát ér.',
    teamCreate: 'Csapat létrehozása',
    teamJoin: 'Csatlakozás kóddal',

    classTitle: 'Az osztályod, a tanároddal',
    classLede:
      'A tanárod létrehozza az osztályt, és ad egy kódot. Ott kapod a házi feladatot, és a tanárod látja a haladásodat.',
    classCode: 'Osztálykód',
    classJoin: 'Csatlakozás az osztályhoz',
    classHomework: 'Házi feladat',
    classHomeworkText: 'A tanárod által választott leckék, mindegyik határidővel.',
    classProgress: 'Haladás',
    classProgressText: 'A tanárod látja, mely leckéket fejezted be.',
  },
  ro: {
    tab: 'Social',
    sections: 'Secțiunile din Social',
    section: {
      profile: 'Profil',
      chat: 'Chat cu Podi',
      ranking: 'Clasament',
      teams: 'Echipe',
      class: 'Clasă',
    },
    short: {
      profile: 'Profil',
      chat: 'Chat',
      ranking: 'Clasament',
      teams: 'Echipe',
      class: 'Clasă',
    },
    previewNote: 'Aceasta este o previzualizare. Aici încă nu funcționează nimic.',
    example: 'Date de exemplu',

    chatTitle: 'Vorbește cu Podi, prin voce sau în scris',
    chatLede:
      'Podi îți va răspunde la întrebări și va exersa româna cu tine, ca un prieten răbdător.',
    chatLines: ['Bună! Despre ce vorbim azi?', 'Cum îi mulțumesc cuiva politicos?'],
    chatWord: '„Mulțumesc frumos!”',
    chatTip: 'Încearcă să o spui cu voce tare.',
    chatYou: 'Tu',
    chatField: 'Scrie-i lui Podi…',
    chatSpeak: 'Vorbește',
    chatSend: 'Trimite',

    rankTitle: 'Cine are cele mai multe XP?',
    rankLede: 'Primii zece cursanți după XP și locul tău. Toți apar cu un pseudonim.',
    rankPeriod: 'Perioadă',
    period: { week: 'Săptămâna aceasta', total: 'Total' },
    rankYou: 'Tu',
    rankYourPlace: 'Locul tău',
    rankNames: [
      'Vulpea Curajoasă',
      'Bufnița Isteață',
      'Iepurele Iute',
      'Vidra Veselă',
      'Cerbul Îndrăzneț',
      'Stârcul Liniștit',
      'Râsul Vioi',
      'Ursul Blând',
      'Rândunica Sprintenă',
      'Bursucul Înțelept',
    ],

    teamsTitle: 'Învață într-o echipă de cinci',
    teamsLede:
      'Echipele de cinci adună cupe în competiții. Cupele contează în concursul pentru tabără.',
    teamYours: 'Echipa ta',
    teamFree: 'Loc liber',
    teamCups: '0 cupe',
    teamChat: 'Chatul echipei',
    teamChatText: 'Doar mesaje gata făcute și abțibilduri, pentru ca discuția să rămână sigură.',
    teamContests: 'Competiții',
    teamContestsText: 'Exerciții jucate în echipă. Fiecare victorie aduce o cupă.',
    teamCreate: 'Creează o echipă',
    teamJoin: 'Intră cu un cod',

    classTitle: 'Clasa ta, cu profesorul tău',
    classLede:
      'Profesorul creează clasa și îți dă un cod. Acolo primești teme, iar profesorul îți vede progresul.',
    classCode: 'Codul clasei',
    classJoin: 'Intră în clasă',
    classHomework: 'Teme',
    classHomeworkText: 'Lecții alese de profesor, fiecare cu un termen.',
    classProgress: 'Progres',
    classProgressText: 'Profesorul vede ce lecții ai terminat.',
  },
};

/**
 * The leaderboard's example (D-072): XP for the ten places and for the learner's own, in each period. Invented
 * numbers: no leaderboard exists yet, and the learner's own XP is not shown beside them.
 */
export const RANKING_EXAMPLE: Readonly<
  Record<RankingPeriod, Readonly<{ top: readonly number[]; place: number; xp: number }>>
> = {
  week: { top: [640, 590, 520, 480, 455, 410, 380, 345, 320, 290], place: 14, xp: 210 },
  total: { top: [9820, 9140, 8760, 8215, 7930, 7480, 7105, 6890, 6540, 6210], place: 37, xp: 2350 },
};
