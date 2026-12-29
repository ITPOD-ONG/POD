import type { AccountLocale } from '../../../../core/domain/locale';

// The text of Podi's tab (D-065): a preview of the section where Podi's story will be told. Nothing here opens yet,
// and the page says so. Kept apart from map.i18n.ts, whose text is the prototype's, string for string.

export type PodiTabCopy = Readonly<{
  /** The label above the story's title. */
  kicker: string;
  /** The current story's title: an example, shown as part of the preview. */
  title: string;
  lede: string;
  /** The central button, and the smaller one under it; both are unavailable for now. */
  start: string;
  stories: string;
  /** Why the buttons do not open: it describes both of them to a screen reader. */
  note: string;
}>;

export const podiTabCopy = {
  en: {
    kicker: 'Current story',
    title: 'The egg by the bridge',
    lede: 'Podi’s story will be told here: chapter by chapter, you will follow how a small egg becomes a dragon that flies.',
    start: 'Start the story',
    stories: 'Podi’s stories',
    note: 'This is a preview: the story is still being written, so these buttons do not open yet.',
  },
  hu: {
    kicker: 'Aktuális történet',
    title: 'A tojás a hídnál',
    lede: 'Itt elevenedik majd meg Podi története: fejezetről fejezetre követheted, hogyan lesz egy kis tojásból repülő sárkány.',
    start: 'Kezdd el a történetet',
    stories: 'Podi történetei',
    note: 'Ez egy előzetes: a történet még készül, ezért ezek a gombok még nem nyílnak meg.',
  },
  ro: {
    kicker: 'Povestea curentă',
    title: 'Oul de lângă pod',
    lede: 'Aici va prinde viață povestea lui Podi: capitol cu capitol, vei urmări cum un ou mic devine un dragon care zboară.',
    start: 'Începe povestea',
    stories: 'Poveștile lui Podi',
    note: 'Aceasta este o previzualizare: povestea este încă în lucru, așa că aceste butoane nu se deschid deocamdată.',
  },
} as const satisfies Record<AccountLocale, PodiTabCopy>;
