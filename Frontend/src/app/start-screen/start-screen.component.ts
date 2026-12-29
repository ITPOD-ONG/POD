import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { isAccountLocale, type AccountLocale } from '../core/domain/locale';
import {
  DEFAULT_INTERFACE_LOCALE,
  INTERFACE_LOCALE_KEY,
} from '../core/services/interface-locale.service';
import { render as renderDragon } from '../features/map/art/dragon';
import { ArtDirective } from '../features/map/directives/art.directive';
import { readMotion } from '../features/map/services/map-preferences';

const LOADING: Readonly<Record<AccountLocale, string>> = {
  en: 'Loading…',
  hu: 'Betöltés…',
  ro: 'Se încarcă…',
};

/** Podi on the loading screen: the young dragon (the learner's own Podi is not known before the account is). */
const PODI_STAGE = 4;

/**
 * The application's loading screen: Podi, gently bobbing over three dots, and "Loading…" in the interface's
 * language. It covers the whole screen while the application starts (StartScreenService says how long).
 *
 * Podi is the map's own drawing. The movement is this screen's: the map's stylesheet is not loaded yet. Nothing
 * moves where the learner chose the calm map, or where the device asks for less motion and the learner did not
 * choose the lively one.
 */
@Component({
  selector: 'pod-start-screen',
  imports: [ArtDirective],
  templateUrl: './start-screen.component.html',
  styleUrl: './start-screen.component.css',
  // Podi's drawing is put in as markup, which a component's own (encapsulated) styles do not reach.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pod-start', '[class.is-still]': 'still' },
})
export class StartScreenComponent {
  readonly #view = inject(DOCUMENT).defaultView;
  protected readonly loading = LOADING[this.#locale()];
  protected readonly podi = renderDragon({ stage: PODI_STAGE, size: 132, anim: 'still' });
  protected readonly still = this.#still();

  /**
   * The language the address asks for (?lang=), else the one last chosen on this device, else English: what
   * InterfaceLocaleService answers. Read here and not asked of it: created this early, before the router has
   * decided where the address leads, the service would keep a ?lang= that the home page's address drops (D-056).
   */
  #locale(): AccountLocale {
    const asked = new URLSearchParams(this.#view?.location.search ?? '').get('lang');
    if (isAccountLocale(asked)) return asked;
    try {
      const saved = this.#view?.localStorage.getItem(INTERFACE_LOCALE_KEY);
      return isAccountLocale(saved) ? saved : DEFAULT_INTERFACE_LOCALE;
    } catch {
      return DEFAULT_INTERFACE_LOCALE;
    }
  }

  #still(): boolean {
    const motion = readMotion();
    if (motion !== 'auto') return motion === 'calm';
    return this.#view?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
  }
}
