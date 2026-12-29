import type { AccountLocale } from '../../core/domain/locale';
import type { Hand, SoundCaption } from '../../core/domain/map/accessibility';

/*
 * The text of the settings' Accessibility box and of the sound-free mode's captions (D-073). The map's own text, not
 * the prototype's (map.i18n.ts stays as it was ported). The Hungarian and Romanian await a native speaker's reading.
 */
export type AccessCopy = Readonly<{
  /** The box's name. */
  title: string;
  largeText: string;
  largeTextDesc: string;
  highContrast: string;
  highContrastDesc: string;
  soundFree: string;
  soundFreeDesc: string;
  hand: string;
  handDesc: string;
  hands: Readonly<Record<Hand, string>>;
  /** After a change: "{name}: on" / "{name}: off", shown in the toast and read by a screen reader. */
  on: string;
  off: string;
  /** Under the sounds' switch while the sound-free mode is on. */
  soundsHeld: string;
  captions: Readonly<Record<SoundCaption, string>>;
}>;

export const accessCopy: Readonly<Record<AccountLocale, AccessCopy>> = {
  en: {
    title: 'Accessibility',
    largeText: 'Larger text',
    largeTextDesc: 'Text and buttons are drawn a fifth larger on the pages and in the sheets.',
    highContrast: 'High contrast',
    highContrastDesc: 'Darker text and clear outlines around buttons and boxes.',
    soundFree: 'Sound-free mode',
    soundFreeDesc: 'No sound is played. What you would hear appears as a caption on the screen.',
    hand: 'One-handed mode',
    handDesc: 'The top bar and the close buttons move down, within reach of your thumb.',
    hands: { both: 'Off', left: 'Left hand', right: 'Right hand' },
    on: 'on',
    off: 'off',
    soundsHeld: 'Sound-free mode is on. Turning the sounds on turns it off.',
    captions: {
      correct: 'Correct answer',
      retry: 'Try again',
      reveal: 'The answer is shown',
      xp: 'XP earned',
      reward: 'Reward',
      discovery: 'Discovery',
      plank: 'A plank on the bridge',
      region: 'A new region opens',
      bridge: 'The bridge is finished',
      doorOpen: 'A door opens',
      doorClose: 'A door closes',
      sizzle: 'The grill sizzles',
      till: 'The till beeps',
      paid: 'Payment accepted',
      cheer: 'Cheering',
    },
  },
  hu: {
    title: 'Akadálymentesség',
    largeText: 'Nagyobb szöveg',
    largeTextDesc: 'Az oldalakon és a lapokon a szöveg és a gombok egyötöddel nagyobbak.',
    highContrast: 'Nagy kontraszt',
    highContrastDesc: 'Sötétebb szöveg és jól látható körvonal a gombok és dobozok körül.',
    soundFree: 'Hang nélküli mód',
    soundFreeDesc: 'Nem szól hang. Amit hallanál, feliratként jelenik meg a képernyőn.',
    hand: 'Egykezes mód',
    handDesc: 'A felső sáv és a bezáró gombok lejjebb kerülnek, a hüvelykujjad közelébe.',
    hands: { both: 'Ki', left: 'Bal kéz', right: 'Jobb kéz' },
    on: 'be',
    off: 'ki',
    soundsHeld: 'A hang nélküli mód be van kapcsolva. Ha bekapcsolod a hangokat, kikapcsol.',
    captions: {
      correct: 'Helyes válasz',
      retry: 'Próbáld újra',
      reveal: 'Megjelent a válasz',
      xp: 'XP-t szereztél',
      reward: 'Jutalom',
      discovery: 'Felfedezés',
      plank: 'Új palló a hídon',
      region: 'Új vidék nyílik meg',
      bridge: 'Elkészült a híd',
      doorOpen: 'Ajtó nyílik',
      doorClose: 'Ajtó csukódik',
      sizzle: 'Serceg a grill',
      till: 'Csipog a pénztárgép',
      paid: 'Sikeres fizetés',
      cheer: 'Éljenzés',
    },
  },
  ro: {
    title: 'Accesibilitate',
    largeText: 'Text mai mare',
    largeTextDesc: 'Pe pagini și în foi, textul și butoanele sunt cu o cincime mai mari.',
    highContrast: 'Contrast ridicat',
    highContrastDesc: 'Text mai închis și contururi clare în jurul butoanelor și al casetelor.',
    soundFree: 'Mod fără sunet',
    soundFreeDesc: 'Nu se aude niciun sunet. Ce ai auzi apare scris pe ecran.',
    hand: 'Mod cu o singură mână',
    handDesc: 'Bara de sus și butoanele de închidere coboară, la îndemâna degetului mare.',
    hands: { both: 'Oprit', left: 'Mâna stângă', right: 'Mâna dreaptă' },
    on: 'pornit',
    off: 'oprit',
    soundsHeld: 'Modul fără sunet este pornit. Dacă pornești sunetele, se oprește.',
    captions: {
      correct: 'Răspuns corect',
      retry: 'Mai încearcă',
      reveal: 'Răspunsul este afișat',
      xp: 'Ai primit XP',
      reward: 'Recompensă',
      discovery: 'Descoperire',
      plank: 'O scândură nouă pe pod',
      region: 'Se deschide un ținut nou',
      bridge: 'Podul este gata',
      doorOpen: 'Se deschide o ușă',
      doorClose: 'Se închide o ușă',
      sizzle: 'Sfârâie grătarul',
      till: 'Casa de marcat bipăie',
      paid: 'Plată acceptată',
      cheer: 'Urale',
    },
  },
};
