import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  effect,
  inject,
  Injectable,
  InjectionToken,
  Injector,
  signal,
} from '@angular/core';
import { MapStore } from './map-store.service';
import { MAP_FRAME, TODAY_NODE } from './today-node';

/*
 * Everything the learning map does to the document outside its own view, as the prototype did it: the theme colour
 * and icon (the route sets the title), the <html> lang, the html.pod-map / html.pod-motion / body.is-calm / body.is-worlds classes,
 * the map's stylesheet, the reduced-motion media query, focus after a screen change, and the Design Lab's messages
 * from a parent frame, the device's clock (the time of day and the real weather follow it while the page is visible),
 * and the saving of what waits when the page is hidden and the look at the account when it is shown again. All of it
 * is undone when the map closes.
 */

/** The map's stylesheet: the "map" bundle in angular.json (not injected), linked while the map is open. */
export const MAP_STYLESHEET_HREF = new InjectionToken<string | null>('MAP_STYLESHEET_HREF', {
  providedIn: 'root',
  factory: () => 'map.css',
});

const THEME_COLOR = '#0B4F4A';
/**
 * How often the device's clock is read while the page is visible: the map's time of day changes within half a minute
 * of the sun's, and the store reads the real weather again when a reading is due (D-044).
 */
export const CLOCK_TICK_MS = 30 * 1000;
const FAVICON = 'assets/brand/pod_logo_icon.svg';

@Injectable()
export class MapDocumentService {
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  readonly #store = inject(MapStore);
  readonly #stylesReady = signal(false);

  /** True once the map's stylesheet has loaded (or failed to): the map is not shown unstyled. */
  readonly stylesReady = this.#stylesReady.asReadonly();

  constructor() {
    const doc = this.#document;
    const html = doc.documentElement;
    const window = doc.defaultView;
    const restore: (() => void)[] = [];

    html.classList.add('pod-map');
    restore.push(() => {
      html.classList.remove('pod-map', 'pod-motion', 'pod-locked');
    });
    restore.push(() => {
      doc.body.classList.remove('is-calm', 'is-worlds');
    });

    const lang = html.lang;
    restore.push(() => (html.lang = lang));

    const theme = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (theme) {
      const content = theme.content;
      theme.content = THEME_COLOR;
      restore.push(() => (theme.content = content));
    }

    const icon = doc.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/svg+xml';
    icon.href = FAVICON;
    doc.head.appendChild(icon);
    restore.push(() => {
      icon.remove();
    });

    const href = inject(MAP_STYLESHEET_HREF);
    if (href) {
      const sheet = doc.createElement('link');
      sheet.rel = 'stylesheet';
      sheet.href = href;
      const ready = () => {
        this.#stylesReady.set(true);
      };
      sheet.addEventListener('load', ready, { once: true });
      sheet.addEventListener('error', ready, { once: true });
      doc.head.appendChild(sheet);
      restore.push(() => {
        sheet.remove();
      });
    } else this.#stylesReady.set(true);

    const reduce =
      typeof window?.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (reduce) {
      const follow = () => {
        this.#store.setDeviceReduce(reduce.matches);
      };
      follow();
      reduce.addEventListener('change', follow);
      restore.push(() => {
        reduce.removeEventListener('change', follow);
      });
    }

    // The Design Lab frame drives the language, the calm mode and a reset from outside.
    if (window) {
      const timer = window.setInterval(() => {
        if (!doc.hidden) this.#store.tick();
      }, CLOCK_TICK_MS);
      // Hidden (another tab or app, the screen off, the page closing): what waits to be saved is sent now, since a
      // hidden page may never run again. Shown again: another device may have saved meanwhile (D-040).
      const onVisible = () => {
        // A hidden page learns nothing: the learning time stops with it and goes on when it is shown (D-048).
        this.#store.studyVisible(!doc.hidden);
        if (doc.hidden) {
          void this.#store.saved();
          return;
        }
        this.#store.tick();
        this.#store.reconnect();
        this.#store.refresh();
      };
      // The network is back: what waited on the device is sent now (D-041).
      const onOnline = () => {
        this.#store.reconnect();
        this.#store.refreshWeather();
      };
      const onHide = () => {
        void this.#store.saved();
      };
      // A page brought back from the browser's back/forward cache was not loaded again.
      const onShow = (e: PageTransitionEvent) => {
        if (e.persisted) this.#store.refresh();
      };
      doc.addEventListener('visibilitychange', onVisible);
      window.addEventListener('pagehide', onHide);
      window.addEventListener('pageshow', onShow);
      window.addEventListener('online', onOnline);
      restore.push(() => {
        window.clearInterval(timer);
        doc.removeEventListener('visibilitychange', onVisible);
        window.removeEventListener('pagehide', onHide);
        window.removeEventListener('pageshow', onShow);
        window.removeEventListener('online', onOnline);
      });

      const onMessage = (e: MessageEvent<unknown>) => {
        this.#onMessage(e.data);
      };
      window.addEventListener('message', onMessage);
      restore.push(() => {
        window.removeEventListener('message', onMessage);
      });
    }

    effect(() => {
      html.lang = this.#store.lang();
    });
    effect(() => {
      html.classList.toggle('pod-motion', this.#store.motionOn());
    });
    effect(() => {
      doc.body.classList.toggle('is-calm', this.#store.calm());
    });
    // An open overlay locks the page's scrolling (core.js renderOverlay()).
    effect(() => {
      html.classList.toggle('pod-locked', this.#store.overlay() !== null);
    });
    effect(() => {
      doc.body.classList.toggle(
        'is-worlds',
        this.#store.load() === 'ready' && this.#store.screen() === 'worlds',
      );
    });

    inject(DestroyRef).onDestroy(() => {
      for (const undo of restore.reverse()) undo();
    });
  }

  /** Tells a parent Design Lab frame that the learner switched the language. */
  announceLang(lang: string): void {
    const window = this.#document.defaultView;
    if (window && window.parent !== window) window.parent.postMessage({ pod: 'lang', lang }, '*');
  }

  /** After the next render: back to the top of the page. */
  scrollToTop(): void {
    afterNextRender(
      () => {
        this.#document.defaultView?.scrollTo(0, 0);
      },
      { injector: this.#injector },
    );
  }

  /** After the next render: focus the first visible match of `selector` without scrolling (book.js refocus). */
  refocus(selector: string): void {
    afterNextRender(
      () => {
        const all = [...this.#document.querySelectorAll<HTMLElement>(selector)];
        const el = all.find((x) => x.getClientRects().length > 0) ?? all[0];
        el?.focus({ preventScroll: true });
      },
      { injector: this.#injector },
    );
  }

  /** After the next render, in the frame after it: the current checkpoint to the middle of the window. */
  scrollToCurrent(): void {
    afterNextRender(
      () => {
        const node = this.#document.querySelector('.cp-current'),
          view = this.#document.defaultView;
        if (node && view)
          view.requestAnimationFrame(() => {
            this.#scrollToNode(node, false);
          });
      },
      { injector: this.#injector },
    );
  }

  /** The jump button (core.js jump action): the current checkpoint into view, smoothly, and focused. */
  jumpToCurrent(): void {
    const node = this.#document.querySelector<HTMLElement>(TODAY_NODE);
    if (!node) return;
    this.#scrollToNode(node, true);
    node.focus({ preventScroll: true });
  }

  /**
   * Centres a checkpoint in the map's frame (core.js scrollToNode()). The map is scrolled inside its own frame, the
   * map card, and the page stays where it is (D-055); where the frame does not scroll (a layout without it), the
   * window is scrolled, as the prototype did.
   */
  #scrollToNode(node: Element, smooth: boolean): void {
    const view = this.#document.defaultView;
    if (!view) return;
    const behavior = smooth && !this.#store.reduced() ? 'smooth' : 'auto',
      r = node.getBoundingClientRect(),
      frame = node.closest<HTMLElement>(MAP_FRAME);
    if (frame && frame.scrollHeight > frame.clientHeight) {
      const f = frame.getBoundingClientRect();
      frame.scrollTo({
        top: frame.scrollTop + r.top - f.top - frame.clientHeight / 2 + r.height / 2,
        behavior,
      });
      // With the Design Lab's card below it, the frame itself may have been scrolled away: it comes back too.
      if (typeof frame.scrollIntoView === 'function')
        frame.scrollIntoView({ block: 'nearest', behavior });
      return;
    }
    view.scrollTo({ top: view.scrollY + r.top - view.innerHeight / 2 + r.height / 2, behavior });
  }

  /** After a tab change: the page content takes focus (shared core tab action). */
  focusMain(): void {
    afterNextRender(
      () => {
        const main = this.#document.querySelector('main');
        if (!main) return;
        main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      },
      { injector: this.#injector },
    );
  }

  #onMessage(data: unknown): void {
    if (typeof data !== 'object' || data === null || !('pod' in data)) return;
    const message = data as { pod: unknown; lang?: unknown; calm?: unknown };
    if (message.pod === 'lang' && typeof message.lang === 'string')
      this.#store.setLang(message.lang);
    if (message.pod === 'reset') this.#document.defaultView?.location.reload();
    if (message.pod === 'calm') this.#store.setCalm(Boolean(message.calm));
  }
}
