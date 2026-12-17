import type { MapLesson } from '../map-progress';

// The map lessons as the API serves them (content/map-lessons.json), for tests.
export const MAP_LESSONS: readonly MapLesson[] = [
  {
    key: 'l1',
    number: 1,
    kind: 'lesson',
    title: {
      ro: 'Saluturile',
      hu: 'Köszönések',
    },
    minutes: 3,
    words: [
      {
        ro: 'bună ziua',
        hu: 'jó napot',
      },
      {
        ro: 'la revedere',
        hu: 'viszontlátásra',
      },
      {
        ro: 'mulțumesc',
        hu: 'köszönöm',
      },
      {
        ro: 'te rog',
        hu: 'kérlek',
      },
    ],
  },
  {
    key: 'l2',
    number: 2,
    kind: 'lesson',
    title: {
      ro: 'Numerele',
      hu: 'Számok',
    },
    minutes: 3,
    words: [
      {
        ro: 'doi',
        hu: 'kettő',
      },
      {
        ro: 'trei',
        hu: 'három',
      },
      {
        ro: 'patru',
        hu: 'négy',
      },
      {
        ro: 'cinci',
        hu: 'öt',
      },
    ],
  },
  {
    key: 'l3',
    number: 3,
    kind: 'lesson',
    title: {
      ro: 'Familia',
      hu: 'Család',
    },
    minutes: 3,
    words: [
      {
        ro: 'mamă',
        hu: 'anya',
      },
      {
        ro: 'tată',
        hu: 'apa',
      },
      {
        ro: 'frate',
        hu: 'testvér',
      },
      {
        ro: 'bunic',
        hu: 'nagyapa',
      },
    ],
  },
  {
    key: 'l4',
    number: 4,
    kind: 'lesson',
    title: {
      ro: 'Culorile',
      hu: 'Színek',
    },
    minutes: 3,
    words: [
      {
        ro: 'roșu',
        hu: 'piros',
        swatch: '#B3412F',
      },
      {
        ro: 'verde',
        hu: 'zöld',
        swatch: '#3E7550',
      },
      {
        ro: 'albastru',
        hu: 'kék',
        swatch: '#3F6E9E',
      },
      {
        ro: 'galben',
        hu: 'sárga',
        swatch: '#FFC83D',
      },
    ],
  },
  {
    key: 'l5',
    number: 5,
    kind: 'lesson',
    title: {
      ro: 'Obiectele',
      hu: 'Tárgyak',
    },
    minutes: 3,
    words: [
      {
        ro: 'carte',
        hu: 'könyv',
      },
      {
        ro: 'scaun',
        hu: 'szék',
      },
      {
        ro: 'telefon',
        hu: 'telefon',
      },
      {
        ro: 'pix',
        hu: 'toll',
      },
    ],
  },
  {
    key: 'l6',
    number: 6,
    kind: 'lesson',
    title: {
      ro: 'Mâncarea',
      hu: 'Ételek',
    },
    minutes: 3,
    words: [
      {
        ro: 'pâine',
        hu: 'kenyér',
      },
      {
        ro: 'apă',
        hu: 'víz',
      },
      {
        ro: 'măr',
        hu: 'alma',
      },
      {
        ro: 'lapte',
        hu: 'tej',
      },
    ],
  },
  {
    key: 'p1',
    number: 7,
    kind: 'podium',
    title: {
      ro: 'Testul de nivel',
      hu: 'Szintfelmérő',
    },
    minutes: 6,
    words: [],
  },
  {
    key: 'l7',
    number: 7,
    kind: 'lesson',
    title: {
      ro: 'Animalele',
      hu: 'Állatok',
    },
    minutes: 3,
    words: [
      {
        ro: 'câine',
        hu: 'kutya',
      },
      {
        ro: 'pisică',
        hu: 'macska',
      },
      {
        ro: 'cal',
        hu: 'ló',
      },
      {
        ro: 'pasăre',
        hu: 'madár',
      },
    ],
  },
  {
    key: 'l8',
    number: 8,
    kind: 'lesson',
    title: {
      ro: 'Casa',
      hu: 'A ház',
    },
    minutes: 3,
    words: [
      {
        ro: 'casă',
        hu: 'ház',
      },
      {
        ro: 'cameră',
        hu: 'szoba',
      },
      {
        ro: 'ușă',
        hu: 'ajtó',
      },
      {
        ro: 'fereastră',
        hu: 'ablak',
      },
    ],
  },
];
