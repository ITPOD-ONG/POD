import type { AccountLocale, Locale } from '../../../core/domain/locale';
import type { Register, RegText } from '../../../core/domain/map/talk';

/*
 * "Talk with Podi" (the prototype's shared/talk.js), its content: the interface text, the outline icons and the four
 * scripted dialogs, unchanged. Experimental and deterministic: no AI, no microphone, no speech synthesis, no network.
 * All copy is synthetic demo content that needs native-speaker review before any real use (owner, 2026-12-18: the
 * dialogs stay in the frontend). A text may differ by register: { tu, dv }. Podi speaks Romanian; `hu` is the optional
 * Hungarian explanation. Cards: vocab (icon words) and grammar (HU ↔ RO rows, one chip highlighted).
 */

export type TalkAge = 'kid' | 'teen' | 'adult';
export type TalkScenId = 'shop' | 'doctor' | 'police' | 'restaurant';
export type { Register, RegText };
export type TalkMood = 'idle' | 'happy' | 'think' | 'concerned' | 'talk';
export type TalkAnim = 'idle' | 'wave' | 'point' | 'tilt' | 'nod' | 'celebrate' | 'talk' | 'still';
export type VocabCard = Readonly<{
  kind: 'vocab';
  items: readonly Readonly<{ ro: string; hu: string; icon: string }>[];
}>;
export type GrammarCard = Readonly<{
  kind: 'grammar';
  title: Readonly<Record<AccountLocale, string>>;
  rows: readonly Readonly<{ hu: readonly string[]; ro: readonly string[]; hi: number }>[];
  note: Readonly<Record<Locale, string>>;
}>;
export type TalkCard = VocabCard | GrammarCard;
export type SayStep = Readonly<{
  t: 'say';
  ro: RegText;
  hu: RegText;
  card?: TalkCard;
  mood?: TalkMood;
  anim?: TalkAnim;
}>;
export type TalkOption = Readonly<{
  ro: string;
  hu: string;
  ok: boolean;
  why: Readonly<Record<Locale, string>>;
}>;
export type ChoiceStep = Readonly<{ t: 'choice'; opts: readonly TalkOption[] }>;
export type TypeStep = Readonly<{
  t: 'type';
  ask: Readonly<{ ro: RegText; hu: RegText }>;
  /** Groups of words that must all appear (any group). */
  accept: readonly (readonly string[])[];
  model: string;
  hint: Readonly<{ ro: RegText; hu: RegText }>;
}>;
export type TalkStep = SayStep | ChoiceStep | TypeStep;
export type TalkScen = Readonly<{
  ages: readonly TalkAge[];
  acc: string;
  icon: string;
  reg: Readonly<Partial<Record<TalkAge, Register>>>;
  /** The situation's name, description and roles are interface text: in every interface language. */
  name: Readonly<Record<AccountLocale, string>>;
  desc: Readonly<Record<AccountLocale, string>>;
  role: Readonly<Record<AccountLocale, readonly [string, string]>>;
  learn: readonly (readonly [string, string])[];
  steps: readonly TalkStep[];
}>;

/* ------------------------------------------------------------------ interface text */
export const TALK_UI = {
  // Not the prototype's, which had Hungarian and Romanian only.
  en: {
    title: 'Talk with Podi',
    kicker: 'Experimental · scripted dialogue',
    lede: 'Practise Romanian in everyday and work situations. Podi is your conversation partner: choose an answer or write in Romanian.',
    who: 'Who is it for?',
    scen: 'Choose a situation',
    huHelp: 'English explanations',
    huHelpDesc: 'Translation and grammar under Podi’s lines.',
    start: 'Start',
    send: 'Send',
    hint: 'Help',
    next: 'Next',
    typing: 'Podi is typing…',
    placeholder: 'Write in Romanian…',
    ages: {
      kid: ['Child', 'ages 7–12 · playful'],
      teen: ['Teen', 'ages 13–18 · direct'],
      adult: ['Adult', 'work, paperwork · polite'],
    },
    register: { tu: 'informal (tu)', dv: 'formal (dumneavoastră)' },
    podiIs: 'Podi',
    youAre: 'You',
    ageOnly: 'For teens and adults',
    done: 'That was a nice conversation!',
    doneSub: 'Scripted demo – the points are synthetic.',
    learned: 'New words and structures',
    firstTry: 'right first time',
    again: 'Again',
    other: 'Another situation',
    close: 'Close',
    back: 'Back',
    progress: 'Progress',
    diaKeys: 'Romanian accented letters',
    wordsSoFar: 'Words learned so far',
    scripted: 'No AI, microphone or speech service – a deterministic script.',
    vocab: 'Word cards',
    grammar: 'Grammar',
    tap: 'Choose an answer',
    artPending: 'Podi artwork: a proposal, waiting for approval',
  },
  hu: {
    title: 'Beszélgess Podival',
    kicker: 'Kísérleti · előre megírt párbeszéd',
    lede: 'Gyakorold a románt hétköznapi és szakmai helyzetekben. Podi a beszélgetőtársad: válassz választ, vagy írj románul.',
    who: 'Kinek szóljon?',
    scen: 'Válassz helyzetet',
    huHelp: 'Magyar magyarázat',
    huHelpDesc: 'Fordítás és nyelvtan Podi mondatai alatt.',
    start: 'Kezdjük',
    send: 'Küldés',
    hint: 'Segítség',
    next: 'Tovább',
    typing: 'Podi ír…',
    placeholder: 'Írj románul…',
    ages: {
      kid: ['Gyerek', '7–12 év · játékos'],
      teen: ['Tini', '13–18 év · közvetlen'],
      adult: ['Felnőtt', 'munka, ügyintézés · udvarias'],
    },
    register: { tu: 'tegezés (tu)', dv: 'magázás (dumneavoastră)' },
    podiIs: 'Podi',
    youAre: 'Te',
    ageOnly: 'Tiniknek és felnőtteknek',
    done: 'Szép beszélgetés volt!',
    doneSub: 'Előre megírt demó – a pontok szintetikusak.',
    learned: 'Új szavak és szerkezetek',
    firstTry: 'elsőre helyes',
    again: 'Újra',
    other: 'Másik helyzet',
    close: 'Bezárás',
    back: 'Vissza',
    progress: 'Haladás',
    diaKeys: 'Román ékezetes betűk',
    wordsSoFar: 'Eddig tanult szavak',
    scripted: 'Nincs MI, mikrofon vagy hangszolgáltatás – determinisztikus forgatókönyv.',
    vocab: 'Szókártyák',
    grammar: 'Nyelvtan',
    tap: 'Válassz egy választ',
    artPending: 'Podi grafika: javaslat, jóváhagyásra vár',
  },
  ro: {
    title: 'Vorbește cu Podi',
    kicker: 'Experimental · dialog scris dinainte',
    lede: 'Exersează româna în situații de zi cu zi și de la locul de muncă. Podi îți este partener de dialog: alege un răspuns sau scrie în română.',
    who: 'Pentru cine?',
    scen: 'Alege o situație',
    huHelp: 'Explicații în maghiară',
    huHelpDesc: 'Traducere și gramatică sub replicile lui Podi.',
    start: 'Începem',
    send: 'Trimite',
    hint: 'Ajutor',
    next: 'Continuă',
    typing: 'Podi scrie…',
    placeholder: 'Scrie în română…',
    ages: {
      kid: ['Copii', '7–12 ani · jucăuș'],
      teen: ['Adolescenți', '13–18 ani · direct'],
      adult: ['Adulți', 'muncă, formalități · politicos'],
    },
    register: { tu: 'pe „tu”', dv: 'cu „dumneavoastră”' },
    podiIs: 'Podi',
    youAre: 'Tu',
    ageOnly: 'Pentru adolescenți și adulți',
    done: 'Frumoasă conversație!',
    doneSub: 'Demo scris dinainte – punctele sunt sintetice.',
    learned: 'Cuvinte și structuri noi',
    firstTry: 'corecte din prima',
    again: 'Din nou',
    other: 'Altă situație',
    close: 'Închide',
    back: 'Înapoi',
    progress: 'Progres',
    diaKeys: 'Litere românești cu diacritice',
    wordsSoFar: 'Cuvinte învățate până acum',
    scripted: 'Fără AI, microfon sau servicii vocale – scenariu determinist.',
    vocab: 'Cuvinte',
    grammar: 'Gramatică',
    tap: 'Alege un răspuns',
    artPending: 'Grafica Podi: propunere, în așteptarea aprobării',
  },
} as const;
export type TalkUi = (typeof TALK_UI)['hu'];

/* ------------------------------------------------------------------ icons (24×24, stroke) */
export const TALK_ICONS: Readonly<Record<string, string>> = {
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  send: '<path d="M4 12h14M13 6l6 6-6 6"/>',
  hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  talk: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  shop: '<path d="M4 9h16l-1.4 10.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8Z"/><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9"/>',
  doctor:
    '<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M9 6V4.5h6V6M12 10v6M9 13h6"/>',
  police:
    '<path d="M12 3 5 6v5.5c0 4.3 2.9 8 7 9.5 4.1-1.5 7-5.2 7-9.5V6Z"/><path d="m12 8.5 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4Z"/>',
  restaurant: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1.5-3 4-3 7h3"/>',
  apple:
    '<path d="M12 7.5c-1.6-1-5-1.4-6.4 1.4-1.6 3.2.4 8.6 3 10.6 1.2.9 2.2.5 3.4.1 1.2.4 2.2.8 3.4-.1 2.6-2 4.6-7.4 3-10.6C17 6.1 13.6 6.5 12 7.5Z"/><path d="M12 7.5c0-2 .8-3.4 2.4-4"/>',
  bread:
    '<path d="M5 11a4 4 0 0 1 3-7h8a4 4 0 0 1 3 7v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19Z"/><path d="M9.5 9.5v6M14.5 9.5v6"/>',
  milk: '<path d="M8.5 3h7M9 3v3l-2 3.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9.5L15 6V3"/><path d="M7 13h10"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.6 0-2.7.8-2.7 2s1.1 1.7 2.7 2 2.8.8 2.8 2-1.2 2-2.8 2c-1.1 0-2.1-.4-2.6-1.3M12 6.5V8M12 16v1.5"/>',
  receipt:
    '<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21Z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
  thanks: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  head: '<circle cx="12" cy="10" r="6.5"/><path d="M8 20c.6-1.6 2.1-3 4-3s3.4 1.4 4 3"/><path d="M15.5 5.5 18 3M18.5 8.5 21 8"/>',
  belly:
    '<path d="M8 3v3c-2.4 1.4-3.5 4-3.5 7A7.5 7.5 0 0 0 12 20.5 7.5 7.5 0 0 0 19.5 13c0-3-1.1-5.6-3.5-7V3"/><circle cx="12" cy="13.5" r="1.2"/>',
  throat: '<path d="M8 3v5c0 2 1 3 1 5v8M16 3v5c0 2-1 3-1 5v8"/><path d="M10.5 11.5h3"/>',
  calendar:
    '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4M8 13.5h2.5M13.5 13.5H16M8 17h2.5"/>',
  tea: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H15.5M9 3.5c-.8 1 .8 2-.2 3M12.5 3.5c-.8 1 .8 2-.2 3"/>',
  pill: '<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="m9.7 8.7 4.6 6.6"/>',
  rest: '<path d="M3 18V7M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5"/><circle cx="7" cy="11" r="1.8"/>',
  id: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.8 15.5c.5-1.3 1.6-2 2.7-2s2.2.7 2.7 2M14 10h4M14 13.5h3"/>',
  license:
    '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M6.5 14.5h7l-1-2.6h-5Z"/><circle cx="8" cy="15.4" r=".6"/><circle cx="12" cy="15.4" r=".6"/><path d="M15.5 9.5h3M15.5 12.5h2"/>',
  docs: '<path d="M8 3h7l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M15 3v4h4M9.5 11.5h6M9.5 15h6"/>',
  road: '<path d="M9 3 5 21M15 3l4 18M12 4v2.5M12 10v3M12 16.5v3"/>',
  ok: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.6 2.6 5-5.4"/>',
  belt: '<path d="M5 4l14 16"/><rect x="9.3" y="9.6" width="5.4" height="4.8" rx="1" transform="rotate(41 12 12)"/>',
  table:
    '<path d="M3.5 9h17M6 9v11M18 9v11M8.5 13.5h7"/><path d="M8 9V6.5A2.5 2.5 0 0 1 10.5 4h3A2.5 2.5 0 0 1 16 6.5V9"/>',
  menu: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 11h7M8.5 14.5h4.5"/>',
  water:
    '<path d="M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0C18 10.1 12 3.5 12 3.5Z"/><path d="M9.2 14.6a2.9 2.9 0 0 0 2.4 2.6"/>',
  juice: '<path d="M7 7h10l-1.4 13H8.4Z"/><path d="M12 7 14 2.8M7.5 11.5h9"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  people:
    '<circle cx="9" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M3.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5M14.7 14.6c2.6-.4 4.9 1.2 5.6 4.4"/>',
};

/* ------------------------------------------------------------------ scripted content */
const S = (ro: RegText, hu: RegText, o: Omit<SayStep, 't' | 'ro' | 'hu'> = {}): SayStep => ({
  t: 'say',
  ro,
  hu,
  ...o,
});
const CH = (opts: readonly TalkOption[]): ChoiceStep => ({ t: 'choice', opts });
const TY = (o: Omit<TypeStep, 't'>): TypeStep => ({ t: 'type', ...o });
const opt = (ro: string, hu: string, ok: boolean, whyRo: string, whyHu: string): TalkOption => ({
  ro,
  hu,
  ok,
  why: { ro: whyRo, hu: whyHu },
});
const V = (...items: readonly (readonly [string, string, string])[]): VocabCard => ({
  kind: 'vocab',
  items: items.map(([ro, hu, icon]) => ({ ro, hu, icon })),
});
const G = (
  title: Readonly<Record<AccountLocale, string>>,
  rows: readonly (readonly [readonly string[], readonly string[], number])[],
  note: Readonly<Record<Locale, string>>,
): GrammarCard => ({
  kind: 'grammar',
  title,
  rows: rows.map(([hu, ro, hi]) => ({ hu, ro, hi })),
  note,
});

export const SCEN: Readonly<Record<TalkScenId, TalkScen>> = {
  shop: {
    ages: ['kid', 'teen', 'adult'],
    acc: 'shop',
    icon: 'shop',
    reg: { kid: 'tu', teen: 'tu', adult: 'dv' },
    name: { en: 'At the shop', hu: 'A boltban', ro: 'La magazin' },
    desc: {
      en: 'Ask politely: aș vrea, un / o.',
      hu: 'Kérj udvariasan: aș vrea, un / o.',
      ro: 'Cere politicos: aș vrea, un / o.',
    },
    role: {
      en: ['shopkeeper', 'customer'],
      hu: ['eladó', 'vásárló'],
      ro: ['vânzător', 'cumpărător'],
    },
    learn: [
      ['aș vrea', 'szeretnék'],
      ['un măr', 'egy alma'],
      ['o pâine', 'egy kenyér'],
      ['La revedere!', 'Viszontlátásra!'],
    ],
    steps: [
      S(
        {
          tu: 'Bună! Bine ai venit la magazin. Azi eu sunt vânzătorul.',
          dv: 'Bună ziua! Bine ați venit. Astăzi eu sunt vânzătorul.',
        },
        {
          tu: 'Szia! Üdv a boltban. Ma én vagyok az eladó.',
          dv: 'Jó napot! Üdvözlöm. Ma én vagyok az eladó.',
        },
        {
          anim: 'wave',
          card: V(
            ['un măr', 'egy alma', 'apple'],
            ['o pâine', 'egy kenyér', 'bread'],
            ['lapte', 'tej', 'milk'],
          ),
        },
      ),
      S(
        { tu: 'Ce **dorești**?', dv: 'Ce **doriți**?' },
        { tu: 'Mit szeretnél?', dv: 'Mit szeretne?' },
        { mood: 'happy' },
      ),
      CH([
        opt(
          'Aș vrea un măr, vă rog.',
          'Kérnék egy almát, legyen szíves.',
          true,
          '„**Aș vrea**” este forma politicoasă.',
          'Az „aș vrea” (szeretnék) az udvarias forma.',
        ),
        opt(
          'Dă-mi un măr.',
          'Adj egy almát.',
          false,
          'Se înțelege, dar sună prea direct. Încearcă forma politicoasă.',
          'Érthető, de túl nyers. Próbáld az udvarias formát.',
        ),
        opt(
          'Eu măr.',
          'Én alma.',
          false,
          'Lipsește verbul: avem nevoie de „**aș vrea**”.',
          'Hiányzik az ige: az „aș vrea” kell.',
        ),
      ]),
      S(
        '„**Aș vrea**” înseamnă „szeretnék”. E mai politicos decât „vreau”.',
        'Az „aș vrea” jelentése: szeretnék. Udvariasabb, mint a „vreau” (akarok).',
        {
          anim: 'point',
          card: G(
            { en: 'Polite request', hu: 'Udvarias kérés', ro: 'Cerere politicoasă' },
            [[['Szeretnék', 'egy almát.'], ['Aș vrea', 'un măr.'], 0]],
            {
              hu: 'A román feltételes mód (aș) tompítja a kérést.',
              ro: 'Condiționalul (aș) face cererea mai blândă.',
            },
          ),
        },
      ),
      S(
        'Și pâinea e proaspătă azi. Atenție: **un** măr, dar **o** pâine.',
        'A kenyér is friss ma. Figyelem: un măr, de o pâine.',
        {
          mood: 'think',
          anim: 'tilt',
          card: G(
            { en: 'un / o = a, an', hu: 'un / o = egy', ro: 'Articolul nehotărât: un / o' },
            [
              [['egy', 'alma'], ['un', 'măr'], 0],
              [['egy', 'kenyér'], ['o', 'pâine'], 0],
            ],
            {
              hu: 'A magyarban egyetlen „egy” van; a románban a nemtől függ: un (hímnem), o (nőnem).',
              ro: 'În maghiară există un singur „egy”; în română depinde de gen: un (masculin), o (feminin).',
            },
          ),
        },
      ),
      TY({
        ask: {
          ro: {
            tu: 'Scrie că vrei și o pâine. Începe cu „Aș vrea…”',
            dv: 'Scrieți că doriți și o pâine. Începeți cu „Aș vrea…”',
          },
          hu: {
            tu: 'Írd le, hogy egy kenyeret is kérsz. Kezdd így: „Aș vrea…”',
            dv: 'Írja le, hogy egy kenyeret is kér. Kezdje így: „Aș vrea…”',
          },
        },
        accept: [['aș vrea', 'o pâine']],
        model: 'Aș vrea și o pâine, vă rog.',
        hint: {
          ro: '„Pâine” este feminin, deci: **o pâine**.',
          hu: 'A „pâine” nőnemű, ezért: o pâine.',
        },
      }),
      S(
        'Poftim: un măr și o pâine. Face șase lei.',
        'Tessék: egy alma és egy kenyér. Hat lej lesz.',
        {
          mood: 'happy',
          card: V(
            ['lei', 'lej', 'coin'],
            ['bonul', 'a blokk', 'receipt'],
            ['mulțumesc', 'köszönöm', 'thanks'],
          ),
        },
      ),
      CH([
        opt(
          'Mulțumesc! La revedere!',
          'Köszönöm! Viszontlátásra!',
          true,
          'Politicos și clar. Așa pleci dintr-un magazin.',
          'Udvarias és világos. Így köszönsz el egy boltban.',
        ),
        opt(
          'Pa!',
          'Szia!',
          false,
          '„Pa” e pentru prieteni. Cu vânzătorul: „**La revedere**”.',
          'A „pa” a barátoknak szól. Az eladónak: „La revedere”.',
        ),
        opt(
          'Noapte bună!',
          'Jó éjszakát!',
          false,
          '„Noapte bună” se spune seara, la culcare.',
          'A „noapte bună” lefekvéskor hangzik el.',
        ),
      ]),
      S(
        { tu: 'La revedere! Te mai aștept.', dv: 'La revedere! Vă mai așteptăm.' },
        { tu: 'Viszontlátásra! Várlak máskor is.', dv: 'Viszontlátásra! Várjuk máskor is.' },
        { anim: 'wave', mood: 'happy' },
      ),
    ],
  },
  doctor: {
    ages: ['kid', 'teen', 'adult'],
    acc: 'doctor',
    icon: 'doctor',
    reg: { kid: 'tu', teen: 'tu', adult: 'dv' },
    name: { en: 'At the doctor’s', hu: 'Az orvosnál', ro: 'La doctor' },
    desc: {
      en: 'Say what hurts: mă doare + article.',
      hu: 'Mondd el, mi fáj: mă doare + névelő.',
      ro: 'Spune ce te doare: mă doare + articol.',
    },
    role: { en: ['doctor', 'patient'], hu: ['orvos', 'beteg'], ro: ['doctor', 'pacient'] },
    learn: [
      ['mă doare', 'fáj'],
      ['capul', 'a fej'],
      ['burta', 'a has'],
      ['de ieri', 'tegnap óta'],
    ],
    steps: [
      S(
        {
          tu: 'Bună! Eu sunt doctorul Podi. Ce te **doare**?',
          dv: 'Bună ziua! Sunt doctorul Podi. Ce vă **doare**?',
        },
        {
          tu: 'Szia! Podi doktor vagyok. Mi fáj?',
          dv: 'Jó napot! Podi doktor vagyok. Mi fáj Önnek?',
        },
        {
          anim: 'wave',
          card: V(
            ['capul', 'a fej', 'head'],
            ['burta', 'a has', 'belly'],
            ['gâtul', 'a torok', 'throat'],
          ),
        },
      ),
      CH([
        opt(
          'Mă doare capul.',
          'Fáj a fejem.',
          true,
          'Exact: „**mă doare**” + partea corpului.',
          'Pontosan: „mă doare” + a testrész.',
        ),
        opt(
          'Eu doare cap.',
          'Én fáj fej.',
          false,
          'Aproape. Spunem „**mă doare**” — durerea „mă” doare pe mine.',
          'Majdnem. Úgy mondjuk: „mă doare” – a fájdalom engem (mă) fáj.',
        ),
        opt(
          'Am cap.',
          'Van fejem.',
          false,
          'Asta înseamnă „van fejem”. Avem nevoie de „mă doare”.',
          'Ez azt jelenti: „van fejem”. A „mă doare” kell.',
        ),
      ]),
      S(
        'În română, partea corpului primește articolul la final: cap → **capul**.',
        'A románban a testrész a szó végén kap névelőt: cap → capul (a fej).',
        {
          anim: 'point',
          card: G(
            { en: 'My … hurts', hu: 'Fáj a…', ro: 'Mă doare…' },
            [
              [['Fáj', 'a fejem.'], ['Mă doare', 'capul.'], 1],
              [['Fáj', 'a hasam.'], ['Mă doare', 'burta.'], 1],
            ],
            {
              hu: 'A határozott névelő a szó végére kerül: burtă → burta.',
              ro: 'Articolul hotărât stă la final: burtă → burta.',
            },
          ),
        },
      ),
      S(
        { tu: 'De când te doare?', dv: 'De când vă doare?' },
        { tu: 'Mióta fáj?', dv: 'Mióta fáj?' },
        {
          mood: 'think',
          anim: 'tilt',
          card: V(
            ['azi', 'ma', 'calendar'],
            ['de ieri', 'tegnap óta', 'calendar'],
            ['de două zile', 'két napja', 'clock'],
          ),
        },
      ),
      CH([
        opt(
          'De ieri.',
          'Tegnap óta.',
          true,
          'Foarte clar: „de ieri” = tegnap óta.',
          'Nagyon világos: „de ieri” = tegnap óta.',
        ),
        opt(
          'Mâine.',
          'Holnap.',
          false,
          '„Mâine” înseamnă „holnap” — e în viitor.',
          'A „mâine” jelentése: holnap – az a jövő.',
        ),
        opt(
          'Două.',
          'Kettő.',
          false,
          'Două ce? Spune „**de două zile**”.',
          'Kettő mi? Mondd: „de două zile” (két napja).',
        ),
      ]),
      TY({
        ask: {
          ro: { tu: 'Scrie că te doare burta.', dv: 'Scrieți că vă doare burta.' },
          hu: { tu: 'Írd le, hogy fáj a hasad.', dv: 'Írja le, hogy fáj a hasa.' },
        },
        accept: [['mă doare', 'burta']],
        model: 'Mă doare burta.',
        hint: {
          ro: 'Începe cu „**Mă doare**…” și pune articolul: burta.',
          hu: 'Kezdd így: „Mă doare…”, és tedd ki a névelőt: burta.',
        },
      }),
      S(
        {
          tu: 'Nu e grav. Bei un ceai cald și te odihnești.',
          dv: 'Nu e grav. Beți un ceai cald și vă odihniți.',
        },
        {
          tu: 'Nem súlyos. Igyál meleg teát, és pihenj.',
          dv: 'Nem súlyos. Igyon meleg teát, és pihenjen.',
        },
        {
          mood: 'happy',
          card: V(
            ['un ceai', 'egy tea', 'tea'],
            ['o pastilă', 'egy tabletta', 'pill'],
            ['odihnă', 'pihenés', 'rest'],
          ),
        },
      ),
      S(
        'Ai observat? Doctorul spune „**te** doare” unui copil și „**vă** doare” unui adult.',
        'Észrevetted? Az orvos gyereknek azt mondja: „te doare” (tegez), felnőttnek: „vă doare” (magáz).',
        {
          anim: 'point',
          card: G(
            {
              en: 'Informal and polite “you”',
              hu: 'Tegezés és magázás',
              ro: 'Tu și dumneavoastră',
            },
            [
              [['Fáj', 'neked?'], ['Te', 'doare?'], 0],
              [['Fáj', 'Önnek?'], ['Vă', 'doare?'], 0],
            ],
            {
              hu: 'te = neked (tegezés) · vă = Önnek (magázás)',
              ro: 'te = pentru „tu” · vă = pentru „dumneavoastră”',
            },
          ),
        },
      ),
      S('Însănătoșire grabnică!', 'Jobbulást!', { anim: 'wave', mood: 'happy' }),
    ],
  },
  police: {
    ages: ['teen', 'adult'],
    acc: 'police',
    icon: 'police',
    reg: { teen: 'dv', adult: 'dv' },
    name: { en: 'Police check', hu: 'Rendőri ellenőrzés', ro: 'Control de poliție' },
    desc: {
      en: 'Documents and polite address: mergi / mergeți.',
      hu: 'Iratok és magázás: mergi / mergeți.',
      ro: 'Acte și politețe: mergi / mergeți.',
    },
    role: {
      en: ['police officer', 'citizen'],
      hu: ['rendőr', 'állampolgár'],
      ro: ['agent de poliție', 'cetățean'],
    },
    learn: [
      ['actele', 'az iratok'],
      ['poftiți', 'tessék'],
      ['merg la…', '…megyek'],
      ['Drum bun!', 'Jó utat!'],
    ],
    steps: [
      S('Bună ziua! Poliția. **Actele**, vă rog.', 'Jó napot! Rendőrség. Az iratokat kérem.', {
        anim: 'nod',
        card: V(
          ['buletinul', 'a személyi', 'id'],
          ['permisul', 'a jogosítvány', 'license'],
          ['actele', 'az iratok', 'docs'],
        ),
      }),
      CH([
        opt(
          'Poftiți.',
          'Tessék.',
          true,
          '„**Poftiți**” se spune când dai ceva cuiva.',
          'A „poftiți” = tessék, amikor átadsz valamit.',
        ),
        opt(
          'Mulțumesc.',
          'Köszönöm.',
          false,
          '„Mulțumesc” = köszönöm. Când dai ceva, spui „**poftiți**”.',
          'A „mulțumesc” = köszönöm. Átadáskor: „poftiți”.',
        ),
        opt(
          'Nu știu.',
          'Nem tudom.',
          false,
          'Agentul cere documentele. Le dați și spuneți „poftiți”.',
          'A rendőr az iratokat kéri. Adja át őket, és mondja: „poftiți”.',
        ),
      ]),
      S(
        'Cu poliția vorbim mereu politicos, cu „dumneavoastră”. Forma de politețe se termină adesea în **-ți**.',
        'A rendőrséggel mindig magázódunk. Az udvarias igealak gyakran -ți-re végződik.',
        {
          anim: 'point',
          card: G(
            {
              en: 'Informal and polite “you”',
              hu: 'Tegezés és magázás',
              ro: 'Tu și dumneavoastră',
            },
            [
              [['Hová', 'mész?'], ['Unde', 'mergi?'], 1],
              [['Hová', 'megy?'], ['Unde', 'mergeți?'], 1],
            ],
            {
              hu: 'mergi = te mész · mergeți = Ön megy',
              ro: 'mergi = pentru „tu” · mergeți = pentru „dumneavoastră”',
            },
          ),
        },
      ),
      S('Unde **mergeți**?', 'Hová megy?', {
        mood: 'think',
        card: V(
          ['la serviciu', 'munkába', 'docs'],
          ['la școală', 'iskolába', 'calendar'],
          ['acasă', 'haza', 'road'],
        ),
      }),
      TY({
        ask: {
          ro: 'Răspundeți: mergeți la serviciu sau la școală.',
          hu: 'Válaszoljon: munkába vagy iskolába megy.',
        },
        accept: [
          ['merg', 'la serviciu'],
          ['merg', 'la școală'],
          ['merg', 'la muncă'],
          ['merg', 'acasă'],
        ],
        model: 'Merg la serviciu.',
        hint: {
          ro: 'Începeți cu „**Merg la**…” (eu merg = én megyek).',
          hu: 'Kezdje így: „Merg la…” (eu merg = én megyek).',
        },
      }),
      S(
        'Totul este în regulă. Purtați centura. **Drum bun!**',
        'Minden rendben. Kösse be magát. Jó utat!',
        {
          mood: 'happy',
          card: V(
            ['în regulă', 'rendben', 'ok'],
            ['centura', 'a biztonsági öv', 'belt'],
            ['drum bun', 'jó utat', 'road'],
          ),
        },
      ),
      CH([
        opt(
          'Mulțumesc, la revedere!',
          'Köszönöm, viszontlátásra!',
          true,
          'Perfect: politicos și calm.',
          'Tökéletes: udvarias és nyugodt.',
        ),
        opt(
          'Ce vrei?',
          'Mit akarsz?',
          false,
          'Prea direct și pe „tu”. Cu un agent: „dumneavoastră”.',
          'Túl nyers és tegező. Rendőrrel magázódunk.',
        ),
        opt(
          'Salut!',
          'Szia!',
          false,
          '„Salut” e informal. Spuneți „**La revedere**”.',
          'A „salut” közvetlen. Mondja: „La revedere”.',
        ),
      ]),
      S('O zi bună!', 'Szép napot!', { anim: 'nod', mood: 'happy' }),
    ],
  },
  restaurant: {
    ages: ['teen', 'adult'],
    acc: 'waiter',
    icon: 'restaurant',
    reg: { teen: 'dv', adult: 'dv' },
    name: { en: 'At the restaurant', hu: 'Az étteremben', ro: 'La restaurant' },
    desc: {
      en: 'A table, an order, the bill: o masă, un ceai.',
      hu: 'Asztal, rendelés, számla: o masă, un ceai.',
      ro: 'Masă, comandă, notă: o masă, un ceai.',
    },
    role: { en: ['waiter', 'guest'], hu: ['pincér', 'vendég'], ro: ['ospătar', 'client'] },
    learn: [
      ['o masă', 'egy asztal'],
      ['meniul', 'az étlap'],
      ['o apă', 'egy víz'],
      ['nota', 'a számla'],
    ],
    steps: [
      S('Bună seara! Bine ați venit. Aveți **rezervare**?', 'Jó estét! Üdvözlöm. Van foglalása?', {
        anim: 'wave',
        card: V(
          ['o masă', 'egy asztal', 'table'],
          ['meniul', 'az étlap', 'menu'],
          ['nota', 'a számla', 'receipt'],
        ),
      }),
      CH([
        opt(
          'Nu, o masă pentru doi, vă rog.',
          'Nincs, egy asztalt két főre, legyen szíves.',
          true,
          'Perfect! „Masă” e feminin, deci „**o** masă”.',
          'Tökéletes! A „masă” nőnemű, ezért: „o masă”.',
        ),
        opt(
          'Un masă pentru doi.',
          'Egy asztal kettő.',
          false,
          'Aproape! „Masă” e feminin: **o** masă.',
          'Majdnem! A „masă” nőnemű: o masă.',
        ),
        opt(
          'Da, mâncare.',
          'Igen, étel.',
          false,
          'Răspunsul nu se potrivește. Spuneți pentru câte persoane.',
          'A válasz nem illik ide. Mondja meg, hány főre.',
        ),
      ]),
      S('Poftiți meniul. Ce doriți să **beți**?', 'Tessék az étlap. Mit szeretne inni?', {
        mood: 'happy',
        card: V(
          ['o apă', 'egy víz', 'water'],
          ['un ceai', 'egy tea', 'tea'],
          ['un suc', 'egy gyümölcslé', 'juice'],
        ),
      }),
      S('Atenție la gen: **un** ceai, dar **o** apă.', 'Figyeljen a nemre: un ceai, de o apă.', {
        mood: 'think',
        anim: 'point',
        card: G(
          { en: 'un / o = a, an', hu: 'un / o = egy', ro: 'Articolul nehotărât: un / o' },
          [
            [['egy', 'tea'], ['un', 'ceai'], 0],
            [['egy', 'víz'], ['o', 'apă'], 0],
          ],
          {
            hu: 'A főnév neme dönti el: un (hímnem/semleges), o (nőnem).',
            ro: 'Genul substantivului decide: un (masculin/neutru), o (feminin).',
          },
        ),
      }),
      TY({
        ask: {
          ro: 'Comandați o apă. Folosiți „Aș vrea…”.',
          hu: 'Rendeljen egy vizet. Használja: „Aș vrea…”.',
        },
        accept: [['aș vrea', 'o apă']],
        model: 'Aș vrea o apă, vă rog.',
        hint: { ro: '„Apă” e feminin: **o apă**.', hu: 'Az „apă” nőnemű: o apă.' },
      }),
      S('Imediat. **Poftă bună!**', 'Azonnal. Jó étvágyat!', { mood: 'happy', anim: 'nod' }),
      CH([
        opt(
          'Nota, vă rog.',
          'A számlát kérem.',
          true,
          'Exact: așa ceri să plătești.',
          'Pontosan: így kéri a számlát.',
        ),
        opt(
          'Meniul, vă rog.',
          'Az étlapot kérem.',
          false,
          'Meniul e lista cu mâncăruri. Pentru plată: „**nota**”.',
          'Az étlap az ételek listája. Fizetéshez: „nota”.',
        ),
        opt(
          'Poftă bună!',
          'Jó étvágyat!',
          false,
          '„Poftă bună” se spune înainte de masă.',
          'A „poftă bună” evés előtt hangzik el.',
        ),
      ]),
      S('Mulțumim și vă mai așteptăm!', 'Köszönjük, várjuk vissza!', {
        anim: 'wave',
        mood: 'happy',
      }),
    ],
  },
};
export const ORDER: readonly TalkScenId[] = ['shop', 'doctor', 'police', 'restaurant'];

export const PRAISE: Readonly<Record<TalkAge, readonly (readonly [string, string])[]>> = {
  kid: [
    ['Bravo!', 'Ügyes!'],
    ['Super!', 'Szuper!'],
    ['Ai reușit!', 'Sikerült!'],
  ],
  teen: [
    ['Exact!', 'Pontosan!'],
    ['Bine zis!', 'Jól mondtad!'],
    ['Tare!', 'Ez az!'],
  ],
  adult: [
    ['Foarte bine.', 'Nagyon jó.'],
    ['Corect.', 'Helyes.'],
    ['Excelent.', 'Kiváló.'],
  ],
};
export const NOT_YET: Readonly<Record<TalkAge, readonly [string, string]>> = {
  kid: ['Hmm, aproape!', 'Hmm, majdnem!'],
  teen: ['Nu chiar.', 'Nem egészen.'],
  adult: ['Nu tocmai.', 'Nem egészen.'],
};
