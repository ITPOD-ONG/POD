import type { Locale } from '../../../../core/domain/locale';

// The Profile tab's account section (D-039): signing out and deleting the account, and the map's words about the
// account's progress: when it continues from what another device saved (D-040), when the server cannot be reached
// and the progress is kept on the device, and when it has been sent (D-041). Kept apart from map.i18n.ts, whose
// text is the prototype's, string for string.

export type AccountCopy = Readonly<{
  title: string;
  lead: string;
  logout: string;
  deleteAccount: string;
  cancel: string;
  logoutTitle: string;
  logoutBody: string;
  logoutConfirm: string;
  logoutBusy: string;
  deleteTitle: string;
  deleteBody: string;
  deleteInstruction: string;
  /** The sentence the learner types to confirm the deletion. */
  deletePhrase: string;
  deleteMismatch: string;
  deleteConfirm: string;
  deleteBusy: string;
  deleteFailed: string;
  /** The map's toast when it continues from progress another device saved. */
  synced: string;
  /** The map's toast when a save could not be sent: the progress waits on the device. */
  offlineKept: string;
  /** The map's toast when progress that waited on the device has reached the account. */
  offlineSynced: string;
}>;

export const accountCopy = {
  hu: {
    title: 'Fiók',
    lead: 'A haladásod a fiókodba van mentve, így bármelyik eszközön folytathatod.',
    logout: 'Kijelentkezés',
    deleteAccount: 'Fiók törlése',
    cancel: 'Mégse',
    logoutTitle: 'Kijelentkezel?',
    logoutBody: 'A haladásod a fiókodban marad. A folytatáshoz újra be kell lépned.',
    logoutConfirm: 'Kijelentkezés',
    logoutBusy: 'Kijelentkezés…',
    deleteTitle: 'Fiók végleges törlése',
    deleteBody:
      'A fiókod, a haladásod és a karaktered véglegesen törlődik. Ezt nem lehet visszavonni.',
    deleteInstruction: 'A megerősítéshez írd be ezt a mondatot:',
    deletePhrase: 'véglegesen törölni szeretném a fiókomat',
    deleteMismatch: 'A beírt mondat még nem egyezik.',
    deleteConfirm: 'Fiók törlése',
    deleteBusy: 'Törlés…',
    deleteFailed: 'A fiókot nem sikerült törölni. Próbáld újra.',
    synced: 'Frissítettük a haladásodat a fiókodból: egy másik eszközön is tanultál.',
    offlineKept:
      'Nincs internetkapcsolat. A haladásodat ezen az eszközön őrizzük, és elmentjük, amint újra lesz.',
    offlineSynced: 'Újra van kapcsolat: a haladásod elmentve a fiókodba.',
  },
  ro: {
    title: 'Cont',
    lead: 'Progresul tău este salvat în cont, așa că poți continua pe orice dispozitiv.',
    logout: 'Deconectare',
    deleteAccount: 'Șterge contul',
    cancel: 'Anulează',
    logoutTitle: 'Te deconectezi?',
    logoutBody: 'Progresul tău rămâne în cont. Pentru a continua, va trebui să intri din nou.',
    logoutConfirm: 'Deconectează-te',
    logoutBusy: 'Se deconectează…',
    deleteTitle: 'Ștergerea definitivă a contului',
    deleteBody:
      'Contul, progresul și personajul tău vor fi șterse definitiv. Acțiunea nu poate fi anulată.',
    deleteInstruction: 'Pentru confirmare, scrie această propoziție:',
    deletePhrase: 'vreau să îmi șterg definitiv contul',
    deleteMismatch: 'Propoziția scrisă nu se potrivește încă.',
    deleteConfirm: 'Șterge contul',
    deleteBusy: 'Se șterge…',
    deleteFailed: 'Contul nu a putut fi șters. Încearcă din nou.',
    synced: 'Ți-am actualizat progresul din cont: ai învățat și pe alt dispozitiv.',
    offlineKept:
      'Nu există conexiune la internet. Îți păstrăm progresul pe acest dispozitiv și îl salvăm imediat ce revine.',
    offlineSynced: 'Conexiunea a revenit: progresul tău a fost salvat în cont.',
  },
} as const satisfies Record<Locale, AccountCopy>;

/** A sentence as it is compared: lowercase, without accents, single spaces, no full stop at the end. */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.$/, '');

/**
 * Whether `typed` is the confirmation sentence. Capitals, accents and extra spaces do not count against the
 * learner: a phone keyboard may not offer ő or ș, and the point is the deliberate act of writing the sentence.
 */
export const matchesPhrase = (typed: string, phrase: string): boolean =>
  plain(typed) === plain(phrase);
