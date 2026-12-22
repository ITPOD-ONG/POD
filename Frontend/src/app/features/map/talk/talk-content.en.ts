/*
 * Talk with Podi's help in English (D-052): what Podi's Romanian lines mean, why an answer is right or wrong, the
 * hints, the grammar notes and the meanings of the words, found by the Hungarian help text they stand beside. With the
 * English interface the help is shown in English; Podi's lines, the answers and the words being learned stay Romanian.
 * The grammar cards' rows compare a Hungarian phrase with a Romanian one: they are the lesson and stay as they are.
 * talk-content.spec.ts checks that every help text of the scripted dialogs is here. Synthetic demo text, like the
 * dialogs: it needs review before real use.
 */
export const TALK_HELP_EN: Readonly<Record<string, string>> = {
  // At the shop
  szeretnék: 'I would like',
  'egy alma': 'an apple',
  'egy kenyér': 'a loaf of bread',
  'Viszontlátásra!': 'Goodbye!',
  'Szia! Üdv a boltban. Ma én vagyok az eladó.':
    'Hi! Welcome to the shop. Today I am the shopkeeper.',
  'Jó napot! Üdvözlöm. Ma én vagyok az eladó.':
    'Good afternoon! Welcome. Today I am the shopkeeper.',
  'Mit szeretnél?': 'What would you like?',
  'Mit szeretne?': 'What would you like?',
  'Kérnék egy almát, legyen szíves.': 'I would like an apple, please.',
  'Az „aș vrea” (szeretnék) az udvarias forma.': '“Aș vrea” (I would like) is the polite form.',
  'Adj egy almát.': 'Give me an apple.',
  'Érthető, de túl nyers. Próbáld az udvarias formát.':
    'Understandable, but too blunt. Try the polite form.',
  'Én alma.': 'Me apple.',
  'Hiányzik az ige: az „aș vrea” kell.': 'The verb is missing: you need “aș vrea”.',
  'Az „aș vrea” jelentése: szeretnék. Udvariasabb, mint a „vreau” (akarok).':
    '“Aș vrea” means: I would like. It is more polite than “vreau” (I want).',
  'A román feltételes mód (aș) tompítja a kérést.':
    'The Romanian conditional (aș) makes the request softer.',
  'A kenyér is friss ma. Figyelem: un măr, de o pâine.':
    'The bread is fresh today too. Careful: un măr, but o pâine.',
  'A magyarban egyetlen „egy” van; a románban a nemtől függ: un (hímnem), o (nőnem).':
    'Hungarian has a single word for “a”; in Romanian it depends on the gender: un (masculine), o (feminine).',
  'Írd le, hogy egy kenyeret is kérsz. Kezdd így: „Aș vrea…”':
    'Write that you would like a loaf of bread too. Start with “Aș vrea…”',
  'Írja le, hogy egy kenyeret is kér. Kezdje így: „Aș vrea…”':
    'Write that you would like a loaf of bread too. Start with “Aș vrea…”',
  'A „pâine” nőnemű, ezért: o pâine.': '“Pâine” is feminine, so: o pâine.',
  'Tessék: egy alma és egy kenyér. Hat lej lesz.':
    'Here you are: an apple and a loaf of bread. That will be six lei.',
  köszönöm: 'thank you',
  'Köszönöm! Viszontlátásra!': 'Thank you! Goodbye!',
  'Udvarias és világos. Így köszönsz el egy boltban.':
    'Polite and clear. This is how you say goodbye in a shop.',
  'Szia!': 'Bye!',
  'A „pa” a barátoknak szól. Az eladónak: „La revedere”.':
    '“Pa” is for friends. To the shopkeeper: “La revedere”.',
  'Jó éjszakát!': 'Good night!',
  'A „noapte bună” lefekvéskor hangzik el.': '“Noapte bună” is said when going to bed.',
  'Viszontlátásra! Várlak máskor is.': 'Goodbye! Come again.',
  'Viszontlátásra! Várjuk máskor is.': 'Goodbye! Do come again.',
  // At the doctor's
  fáj: 'it hurts',
  'tegnap óta': 'since yesterday',
  'Szia! Podi doktor vagyok. Mi fáj?': 'Hi! I am Doctor Podi. What hurts?',
  'Jó napot! Podi doktor vagyok. Mi fáj Önnek?': 'Good afternoon! I am Doctor Podi. What hurts?',
  'Fáj a fejem.': 'My head hurts.',
  'Pontosan: „mă doare” + a testrész.': 'Exactly: “mă doare” + the part of the body.',
  'Én fáj fej.': 'Me hurt head.',
  'Majdnem. Úgy mondjuk: „mă doare” – a fájdalom engem (mă) fáj.':
    'Almost. We say “mă doare”: the pain hurts me (mă).',
  'Van fejem.': 'I have a head.',
  'Ez azt jelenti: „van fejem”. A „mă doare” kell.':
    'That means “I have a head”. You need “mă doare”.',
  'A románban a testrész a szó végén kap névelőt: cap → capul (a fej).':
    'In Romanian the part of the body takes its article at the end of the word: cap → capul (the head).',
  'A határozott névelő a szó végére kerül: burtă → burta.':
    'The definite article goes at the end of the word: burtă → burta.',
  'Mióta fáj?': 'Since when has it hurt?',
  'két napja': 'for two days',
  'Tegnap óta.': 'Since yesterday.',
  'Nagyon világos: „de ieri” = tegnap óta.': 'Very clear: “de ieri” = since yesterday.',
  'Holnap.': 'Tomorrow.',
  'A „mâine” jelentése: holnap – az a jövő.': '“Mâine” means tomorrow: that is the future.',
  'Kettő.': 'Two.',
  'Kettő mi? Mondd: „de două zile” (két napja).': 'Two what? Say “de două zile” (for two days).',
  'Írd le, hogy fáj a hasad.': 'Write that your stomach hurts.',
  'Írja le, hogy fáj a hasa.': 'Write that your stomach hurts.',
  'Kezdd így: „Mă doare…”, és tedd ki a névelőt: burta.':
    'Start with “Mă doare…” and add the article: burta.',
  'Nem súlyos. Igyál meleg teát, és pihenj.': 'It is nothing serious. Drink warm tea and rest.',
  'Nem súlyos. Igyon meleg teát, és pihenjen.': 'It is nothing serious. Drink warm tea and rest.',
  'egy tea': 'a tea',
  'egy tabletta': 'a tablet',
  pihenés: 'rest',
  'Észrevetted? Az orvos gyereknek azt mondja: „te doare” (tegez), felnőttnek: „vă doare” (magáz).':
    'Did you notice? To a child the doctor says “te doare” (informal), to an adult “vă doare” (polite).',
  'te = neked (tegezés) · vă = Önnek (magázás)': 'te = to you (informal) · vă = to you (polite)',
  'Jobbulást!': 'Get well soon!',
  // Police check
  tessék: 'here you are',
  'Jó utat!': 'Have a good trip!',
  'Jó napot! Rendőrség. Az iratokat kérem.': 'Good afternoon! Police. Your documents, please.',
  'a személyi': 'the identity card',
  'a jogosítvány': 'the driving licence',
  'Tessék.': 'Here you are.',
  'A „poftiți” = tessék, amikor átadsz valamit.':
    '“Poftiți” = here you are, when you hand something over.',
  'Köszönöm.': 'Thank you.',
  'A „mulțumesc” = köszönöm. Átadáskor: „poftiți”.':
    '“Mulțumesc” = thank you. When you hand something over: “poftiți”.',
  'Nem tudom.': 'I do not know.',
  'A rendőr az iratokat kéri. Adja át őket, és mondja: „poftiți”.':
    'The officer is asking for your documents. Hand them over and say “poftiți”.',
  'A rendőrséggel mindig magázódunk. Az udvarias igealak gyakran -ți-re végződik.':
    'With the police we always use the polite form. The polite verb form often ends in -ți.',
  'mergi = te mész · mergeți = Ön megy': 'mergi = you go (informal) · mergeți = you go (polite)',
  'Hová megy?': 'Where are you going?',
  munkába: 'to work',
  iskolába: 'to school',
  'Válaszoljon: munkába vagy iskolába megy.': 'Answer: you are going to work or to school.',
  'Kezdje így: „Merg la…” (eu merg = én megyek).': 'Start with “Merg la…” (eu merg = I go).',
  'Minden rendben. Kösse be magát. Jó utat!':
    'Everything is in order. Fasten your seat belt. Have a good trip!',
  'a biztonsági öv': 'the seat belt',
  'jó utat': 'have a good trip',
  'Köszönöm, viszontlátásra!': 'Thank you, goodbye!',
  'Tökéletes: udvarias és nyugodt.': 'Perfect: polite and calm.',
  'Mit akarsz?': 'What do you want?',
  'Túl nyers és tegező. Rendőrrel magázódunk.':
    'Too blunt and too informal. With a police officer we use the polite form.',
  'A „salut” közvetlen. Mondja: „La revedere”.': '“Salut” is informal. Say “La revedere”.',
  'Szép napot!': 'Have a nice day!',
  // At the restaurant
  'egy asztal': 'a table',
  'az étlap': 'the menu',
  'egy víz': 'a water',
  'a számla': 'the bill',
  'Jó estét! Üdvözlöm. Van foglalása?': 'Good evening! Welcome. Do you have a reservation?',
  'Nincs, egy asztalt két főre, legyen szíves.': 'No, a table for two, please.',
  'Tökéletes! A „masă” nőnemű, ezért: „o masă”.': 'Perfect! “Masă” is feminine, so: “o masă”.',
  'Egy asztal kettő.': 'A table two.',
  'Majdnem! A „masă” nőnemű: o masă.': 'Almost! “Masă” is feminine: o masă.',
  'Igen, étel.': 'Yes, food.',
  'A válasz nem illik ide. Mondja meg, hány főre.':
    'The answer does not fit here. Say for how many people.',
  'Tessék az étlap. Mit szeretne inni?': 'Here is the menu. What would you like to drink?',
  'egy gyümölcslé': 'a juice',
  'A főnév neme dönti el: un (hímnem/semleges), o (nőnem).':
    'The gender of the noun decides: un (masculine/neuter), o (feminine).',
  'Rendeljen egy vizet. Használja: „Aș vrea…”.': 'Order a water. Use “Aș vrea…”.',
  'Az „apă” nőnemű: o apă.': '“Apă” is feminine: o apă.',
  'Azonnal. Jó étvágyat!': 'Right away. Enjoy your meal!',
  'A számlát kérem.': 'The bill, please.',
  'Pontosan: így kéri a számlát.': 'Exactly: this is how you ask for the bill.',
  'Az étlapot kérem.': 'The menu, please.',
  'Az étlap az ételek listája. Fizetéshez: „nota”.':
    'The menu is the list of dishes. To pay: “nota”.',
  'Jó étvágyat!': 'Enjoy your meal!',
  'A „poftă bună” evés előtt hangzik el.': '“Poftă bună” is said before eating.',
  'Köszönjük, várjuk vissza!': 'Thank you, we hope to see you again!',
  // Words of the cards that the dialogs show
  tej: 'milk',
  lej: 'lei',
  'a blokk': 'the receipt',
  'a fej': 'the head',
  'a has': 'the stomach',
  'a torok': 'the throat',
  ma: 'today',
  'az iratok': 'the documents',
  '…megyek': 'I am going …',
  haza: 'home',
  rendben: 'all right',
  'Figyeljen a nemre: un ceai, de o apă.': 'Mind the gender: un ceai, but o apă.',
  // Praise and "not yet", and the lines the conversation itself writes
  'Ügyes!': 'Well done!',
  'Szuper!': 'Super!',
  'Sikerült!': 'You did it!',
  'Pontosan!': 'Exactly!',
  'Jól mondtad!': 'Well said!',
  'Ez az!': 'That’s it!',
  'Nagyon jó.': 'Very good.',
  'Helyes.': 'Correct.',
  'Kiváló.': 'Excellent.',
  'Hmm, majdnem!': 'Hmm, almost!',
  'Nem egészen.': 'Not quite.',
  'Tökéletesen értettelek.': 'I understood you perfectly.',
  'Tökéletesen értettem.': 'I understood you perfectly.',
};

/** The help that the conversation writes itself, around the learner's own words. */
export const TALK_HELP_LINES = {
  hu: {
    accents: (words: string) => `Egy apróság: ékezetekkel így írjuk: ${words}.`,
    model: (model: string) => `Semmi baj! Így mondjuk: ${model}`,
  },
  en: {
    accents: (words: string) => `A small detail: with accents it is written ${words}.`,
    model: (model: string) => `No problem! This is how we say it: ${model}`,
  },
} as const;

/**
 * The help beside a Romanian line, in the help's language: English with the English interface (nothing when a text
 * has no English, never the Hungarian), Hungarian otherwise, as the learner's own language in this world.
 */
export const talkHelp = (hu: string, lang: 'en' | 'hu' | 'ro'): string =>
  lang === 'en' ? (TALK_HELP_EN[hu] ?? '') : hu;

/** The `lang` of that help. */
export const talkHelpLang = (lang: 'en' | 'hu' | 'ro'): 'en' | 'hu' =>
  lang === 'en' ? 'en' : 'hu';
