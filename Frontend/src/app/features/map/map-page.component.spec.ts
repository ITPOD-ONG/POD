import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, type Params } from '@angular/router';
import { initialProgress, statusesFor } from '../../core/domain/map/map-progress';
import { StartScreenService } from '../../core/services/start-screen.service';
import { MAP_LESSONS } from '../../core/domain/map/testing/map-lessons';
import { installFakeAudio, removeFakeAudio } from './audio/testing';
import { MapPageComponent } from './map-page.component';
import { MAP_STYLESHEET_HREF } from './services/map-document.service';
import { accountCopy } from './components/account-panel/account.i18n';
import { SAVE_DELAY_MS } from './services/map-store.service';
import { DEMO_MAP_SAVE, mapVisit, type MapVisitOptions } from './services/testing';

async function render(query: Params = {}, loaded = true, options: MapVisitOptions = {}) {
  const visit = mapVisit(query, options);
  TestBed.configureTestingModule({ providers: [{ provide: MAP_STYLESHEET_HREF, useValue: null }] });
  const fixture = TestBed.createComponent(MapPageComponent);
  const element = fixture.nativeElement as HTMLElement;
  const stable = async () => {
    await fixture.whenStable();
    return element;
  };
  if (loaded) visit.lessons.next(MAP_LESSONS);
  await stable();
  const click = async (selector: string) => {
    element.querySelector<HTMLElement>(selector)?.click();
    await stable();
  };
  return { element, visit, stable, click };
}

const text = (root: HTMLElement, selector: string) => root.querySelector(selector)?.textContent;
const all = (root: HTMLElement, selector: string) =>
  [...root.querySelectorAll(selector)].map((el) => el.textContent);

describe('MapPageComponent', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('says the map is loading, then shows the world selection', async () => {
    const { element, visit, stable } = await render({}, false);
    expect(text(element, '[role="status"].sr-only')).toBe('A térkép betöltése…');
    expect(element.querySelector('.w-worlds')).toBeNull();
    visit.lessons.next(MAP_LESSONS);
    await stable();
    expect(text(element, 'h1.w-worlds-h')).toBe('Válassz világot');
    // Four worlds (D-076): the two languages from zero, then school and job. Only the first is open.
    expect(text(element, '.w-worlds-sub')).toBe('Négy világ, egy karakter és egy Podi.');
    expect(all(element, '.w-wcard h2')).toEqual([
      'Román nulláról',
      'Magyar nulláról',
      'Iskola',
      'Munka',
    ]);
    expect(text(element, '.w-wcard-done')).toBe('3 / 8 lecke kész');
    expect(all(element, '.w-wcard-desc')[1]).toBe(
      'Általános magyar nyelvtanulás a nulláról, románul beszélőknek.',
    );
    expect(element.querySelectorAll('.w-wcard [data-action="enter"]')).toHaveLength(1);
    expect(text(element, '#enter-ro0')).toBe('Folytatás');
    expect(all(element, '.w-wcard button[disabled]')).toEqual(Array(3).fill('Hamarosan'));
    // Every card has its picture, with the world's icon and Podi on it.
    expect(element.querySelectorAll('.w-wcard-art > svg.w-wart')).toHaveLength(4);
    expect(element.querySelectorAll('.w-wcard-art > .w-wcard-ic svg')).toHaveLength(4);
    expect(element.querySelector('.w-wcard-hu0.is-soon')).not.toBeNull();
  });

  it('says when the map cannot be loaded and tries again', async () => {
    const { element, visit, click, stable } = await render({ lang: 'ro' }, false);
    visit.lessons.error(new Error('offline'));
    await stable();
    expect(text(element, '[role="alert"] .panel-text')).toBe('Harta nu a putut fi încărcată.');
    expect(text(element, '[role="alert"] button')).toBe('Încearcă din nou');
    await click('[role="alert"] button');
    expect(visit.requests.count).toBe(2);
  });

  it("holds the application's loading screen while the map loads, and lets it go when loading fails (D-071)", async () => {
    const released = vi.fn();
    const hold = vi.spyOn(StartScreenService.prototype, 'hold').mockReturnValue(released);
    const { element, visit, stable } = await render({}, false);
    expect(hold).toHaveBeenCalledOnce();
    expect(released).not.toHaveBeenCalled();
    // The map could not be loaded: its message has to be seen.
    visit.lessons.error(new Error('offline'));
    await stable();
    expect(released).toHaveBeenCalledOnce();
    expect(element.querySelector('[role="alert"]')).not.toBeNull();
    hold.mockRestore();
  });

  it("lets the application's loading screen go once the map is there, or when the page is left first", async () => {
    const released = vi.fn();
    const hold = vi.spyOn(StartScreenService.prototype, 'hold').mockReturnValue(released);
    const loaded = await render();
    expect(hold).toHaveBeenCalledOnce();
    expect(released).toHaveBeenCalledOnce();
    expect(loaded.element.querySelector('.w-worlds')).not.toBeNull();

    TestBed.resetTestingModule();
    hold.mockClear();
    released.mockClear();
    await render({}, false);
    expect(released).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    expect(released).toHaveBeenCalledOnce();
    hold.mockRestore();
  });

  it('shows the map card on the Learn tab and changes the time of day', async () => {
    const { element, click } = await render({ world: 'ro0', time: 'day', wx: 'rain', lab: '' });
    const card = () => element.querySelector('.a-main .w-mapcard');
    expect(card()?.getAttribute('data-time')).toBe('day');
    expect(card()?.getAttribute('data-wx')).toBe('rain');
    expect(element.querySelector('.w-mapcard svg.map-art')?.innerHTML).toContain('w-vig');
    expect(element.querySelector('.w-mapcard .map > svg.w-lights')).not.toBeNull();
    expect(text(element, '#time-btn span')).toBe('Nappal');
    await click('#time-btn');
    expect(card()?.getAttribute('data-time')).toBe('dusk');
    expect(text(element, '#time-btn span')).toBe('Alkony');
    expect(element.ownerDocument.activeElement?.id).toBe('time-btn');
    await click('.a-bottom [data-action="tab"][data-v="social"]');
    expect(card()).toBeNull();
  });

  describe('the address (D-059)', () => {
    /** A visit whose router follows the browser's history, as in the running app. */
    async function visit(url: string, query: Params = {}, options: MapVisitOptions = {}) {
      const page = await render(query, true, options);
      const router = TestBed.inject(Router);
      router.initialNavigation();
      await router.navigateByUrl(url);
      await page.stable();
      const history = async (move: 'back' | 'forward', expected: string) => {
        TestBed.inject(Location)[move]();
        await vi.waitFor(() => {
          expect(router.url).toBe(expected);
        });
        await page.stable();
      };
      const tab = () =>
        page.element.querySelector('.a-bottom [aria-current="page"]')?.getAttribute('data-v');
      return { ...page, router, history, tab };
    }
    const press = (tab: string) => `.a-bottom [data-action="tab"][data-v="${tab}"]`;

    it('names the world and the tab the learner chose, and keeps the query string', async () => {
      const { click, router } = await visit('/worlds?path=classic');
      await click('.w-wcard [data-action="enter"]');
      expect(router.url).toBe('/ro-zero/learn?path=classic');
      await click(press('practice'));
      expect(router.url).toBe('/ro-zero/practice?path=classic');
      await click(press('opps'));
      expect(router.url).toBe('/ro-zero/opportunities?path=classic');
      await click(press('social'));
      expect(router.url).toBe('/ro-zero/social?path=classic');
      await click('.a-top .a-brand');
      expect(router.url).toBe('/worlds?path=classic');
    });

    it('opens on the tab the address names', async () => {
      const { element, tab } = await visit(
        '/ro-zero/social',
        { world: 'ro0' },
        { tab: 'social', greeted: false },
      );
      expect(tab()).toBe('social');
      expect(element.querySelector('pod-profile-tab')).not.toBeNull();
      // Podi greets on the map only: the day's greeting is left for the next entry (D-054).
      expect(element.querySelector('.w-hellopop')).toBeNull();
      expect(localStorage.getItem('pod.map.greeted.v1')).toBeNull();
    });

    it('follows Back and Forward through the tabs and the world selection', async () => {
      const { element, click, history, tab } = await visit('/worlds');
      const focused = () => element.ownerDocument.activeElement;
      await click('.w-wcard [data-action="enter"]');
      await click(press('social'));
      await history('back', '/ro-zero/learn');
      expect(tab()).toBe('learn');
      expect(focused()?.tagName).toBe('MAIN');
      await history('back', '/worlds');
      expect(element.querySelector('.w-worlds')).not.toBeNull();
      expect(focused()?.classList.contains('w-worlds-h')).toBe(true);
      await history('forward', '/ro-zero/learn');
      expect(tab()).toBe('learn');
      await history('forward', '/ro-zero/social');
      expect(tab()).toBe('social');
      expect(focused()?.tagName).toBe('MAIN');
    });

    it('closes what is open over the map when Back leads to another place', async () => {
      const { element, click, history, tab } = await visit(
        '/ro-zero/practice',
        { world: 'ro0', path: 'classic' },
        { tab: 'practice' },
      );
      const hidden = () => element.querySelector('#pod-overlay')?.hasAttribute('hidden');
      await click(press('learn'));
      await click('#node-l4');
      expect(hidden()).toBe(false);
      await history('back', '/ro-zero/practice');
      expect(hidden()).toBe(true);
      expect(tab()).toBe('practice');
      expect(element.ownerDocument.documentElement.classList.contains('pod-locked')).toBe(false);
    });

    it("keeps Podi's evolution inside the world when Back leaves the greeting before it", async () => {
      // The account saw Podi one form earlier: the evolution waits behind the day's greeting.
      const saved = { ...DEMO_MAP_SAVE, podiSeen: 1 };
      const { element, click, history, stable } = await visit(
        '/worlds',
        {},
        { saved, greeted: false },
      );
      const kind = () => {
        const overlay = element.querySelector('#pod-overlay');
        return overlay?.hasAttribute('hidden') ? null : overlay?.getAttribute('data-kind');
      };
      const wait = async () => {
        await new Promise((resolve) => setTimeout(resolve, 700));
        await stable();
      };
      await click('.w-wcard [data-action="enter"]');
      expect(kind()).toBe('hello');
      await history('back', '/worlds');
      await wait();
      expect(element.querySelector('.w-worlds')).not.toBeNull();
      expect(kind()).toBeNull();
      await history('forward', '/ro-zero/learn');
      await wait();
      expect(kind()).toBe('evo');
    });

    it('adds nothing to the history when the open tab is pressed again', async () => {
      const { click, history, router, tab } = await visit('/worlds');
      await click('.w-wcard [data-action="enter"]');
      await click(press('learn'));
      await click(press('learn'));
      expect(router.url).toBe('/ro-zero/learn');
      expect(tab()).toBe('learn');
      await history('back', '/worlds');
    });
  });

  describe("Podi's greeting (D-054)", () => {
    const FIRST = { greeted: false } as const;
    const NIGHT = { world: 'ro0', time: 'night', wx: 'cloudy', season: 'winter' } as const;
    const hidden = (element: HTMLElement) =>
      element.querySelector('#pod-overlay')?.hasAttribute('hidden');
    const focused = (element: HTMLElement) => element.ownerDocument.activeElement;

    it("opens as a pop-up on the day's first entry, and Podi answers a press", async () => {
      const { element, click } = await render(NIGHT, true, FIRST);
      // No card above the map any more: the greeting is a dialog over it.
      expect(element.querySelector('.a-main .w-hello, .a-main .w-hellopop')).toBeNull();
      expect(element.querySelector('.a-main')?.firstElementChild?.tagName).toBe('POD-LEARN-TAB');
      expect(hidden(element)).toBe(false);
      expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('hello');
      expect(text(element, '#pod-overlay [role="dialog"] #hello-title')).toBe('Szia, Bence!');
      expect(focused(element)?.id).toBe('hello-title');
      expect(text(element, '#hello-start')).toBe('Lecke indítása');
      // neither the "Character" button nor the line about what Podi is doing
      expect(element.querySelector('#studio-open, .w-podictx')).toBeNull();
      expect(element.textContent).not.toContain('Podi ásít');
      // the page behind it does not scroll
      expect(element.ownerDocument.documentElement.classList.contains('pod-locked')).toBe(true);
      const map = element.querySelector('.w-mapcard .map');
      await click('.w-poke');
      expect(element.querySelector('.w-poke svg.dragon')?.getAttribute('class')).toContain(
        'podi-anim-nod',
      );
      expect(focused(element)?.classList.contains('w-poke')).toBe(true);
      // a press on Podi draws nothing of the map again
      expect(element.querySelector('.w-mapcard .map')).toBe(map);
      expect(hidden(element)).toBe(false);
    });

    it('closes from its close button, from a press outside it and with Escape', async () => {
      for (const close of ['.w-hellopop-x', '.pod-backdrop', 'Escape']) {
        localStorage.clear();
        TestBed.resetTestingModule();
        const { element, click, stable } = await render({ world: 'ro0' }, true, FIRST);
        expect(hidden(element), close).toBe(false);
        // a press inside the pop-up closes nothing
        await click('.w-hellopop-line');
        expect(hidden(element), close).toBe(false);
        if (close === 'Escape') {
          element.ownerDocument.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
          );
          await stable();
        } else await click(close);
        expect(hidden(element), close).toBe(true);
        expect(element.querySelector('.w-hellopop'), close).toBeNull();
        // the learner is on the map, as after entering it
        expect(focused(element)?.tagName, close).toBe('MAIN');
        expect(element.ownerDocument.documentElement.classList.contains('pod-locked')).toBe(false);
      }
    });

    it('is shown once a day on a device', async () => {
      const first = await render({ world: 'ro0' }, true, FIRST);
      expect(hidden(first.element)).toBe(false);
      const today = localStorage.getItem('pod.map.greeted.v1');
      expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // the same day, a new visit: the map itself
      TestBed.resetTestingModule();
      const again = await render({ world: 'ro0' }, true, FIRST);
      expect(hidden(again.element)).toBe(true);
      // another day
      localStorage.setItem('pod.map.greeted.v1', '2026-01-01');
      TestBed.resetTestingModule();
      const next = await render({ world: 'ro0' }, true, FIRST);
      expect(hidden(next.element)).toBe(false);
      expect(localStorage.getItem('pod.map.greeted.v1')).toBe(today);
    });

    it('greets once the world is entered, and once in a visit', async () => {
      const { element, click } = await render({}, true, FIRST);
      // the world selection is not greeted
      expect(element.querySelector('.w-worlds')).not.toBeNull();
      expect(hidden(element)).toBe(true);
      await click('.w-wcard [data-action="enter"]');
      expect(hidden(element)).toBe(false);
      expect(focused(element)?.id).toBe('hello-title');
      await click('.w-hellopop-x');
      // back to the worlds from the Profile tab, and in again, on another day: the visit has greeted
      localStorage.setItem('pod.map.greeted.v1', '2026-01-01');
      await click('.a-bottom [data-v="social"]');
      await click('[data-action="worlds"]');
      await click('.w-wcard [data-action="enter"]');
      expect(hidden(element)).toBe(true);
    });

    it('starts the lesson: the next place on the map opens, and closing it returns there', async () => {
      const classic = await render({ world: 'ro0', path: 'classic' }, true, FIRST);
      await classic.click('#hello-start');
      expect(classic.element.querySelector('.w-hellopop')).toBeNull();
      expect(hidden(classic.element)).toBe(false);
      expect(classic.element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe(
        'sheet',
      );
      expect(text(classic.element, '#pod-overlay .sheet-head h2')).toBe('Színek');
      expect(focused(classic.element)?.closest('#pod-overlay')).not.toBeNull();
      expect(classic.element.querySelector('#pod-overlay [data-action="start"]')).not.toBeNull();
      await classic.click('#pod-overlay .icon-btn[data-action="close"]');
      expect(focused(classic.element)?.id).toBe('node-l4');

      // on the learning path the next place is the chapter's
      localStorage.clear();
      TestBed.resetTestingModule();
      const path = await render({ world: 'ro0' }, true, FIRST);
      await path.click('#hello-start');
      expect(path.element.querySelector('.w-hellopop')).toBeNull();
      expect(hidden(path.element)).toBe(false);
      expect(['chapter', 'cat', 'step']).toContain(
        path.element.querySelector('#pod-overlay')?.getAttribute('data-kind'),
      );
    });

    it('has no start button once every lesson is done', async () => {
      const { element } = await render({ world: 'ro0', done: '9', path: 'classic' }, true, FIRST);
      expect(hidden(element)).toBe(false);
      expect(text(element, '.w-hellopop-line')).toBe('Minden lecke kész ezen a szakaszon.');
      expect(element.querySelector('#hello-start')).toBeNull();
      expect(element.querySelector('.w-hellopop-x')).not.toBeNull();
    });

    it('waits for the next entry when the visit opens on the roleplay', async () => {
      const { element } = await render({ world: 'ro0', rp: 'mama-manu' }, true, FIRST);
      expect(element.querySelector('.w-hellopop')).toBeNull();
      expect(localStorage.getItem('pod.map.greeted.v1')).toBeNull();
    });
  });

  it('shows the Design Lab below the map, and previews a stage with its announcement', async () => {
    const { element, click } = await render({
      world: 'ro0',
      stage: 'start',
      time: 'day',
      wx: 'sunny',
      lab: '',
    });
    // One card, below the map; the desktop rail and its card went with the side rail (D-060).
    expect(element.querySelector('.a-rail')).toBeNull();
    expect(element.querySelectorAll('.w-lab').length).toBe(1);
    expect(element.querySelector('.a-main .w-below.a-only-mobile .w-lab')).not.toBeNull();
    expect(element.querySelector('#w-city')).toBeNull();
    expect(element.querySelector('#w-city-m')).not.toBeNull();
    await click('.w-below [data-action="stage"][data-v="bridge"]');
    expect(text(element, '.pod-toast')).toBe(
      'Új régió nyílt meg: Mezők · Új régió nyílt meg: Folyópart',
    );
    expect(element.querySelector('.pod-toast')?.classList.contains('is-on')).toBe(true);
    expect(element.querySelector('.w-mapcard .map')?.classList.contains('is-regionin')).toBe(true);
    expect(
      element
        .querySelector('.w-below [data-action="stage"][aria-pressed="true"]')
        ?.getAttribute('data-v'),
    ).toBe('bridge');
  });

  it('changes the world from the Design Lab: time, weather and detail', async () => {
    const { element, click } = await render({ world: 'ro0', time: 'day', wx: 'sunny', lab: '' });
    const card = () => element.querySelector('.a-main .w-mapcard');
    await click('.w-below [data-action="time"][data-v="night"]');
    expect(card()?.getAttribute('data-time')).toBe('night');
    await click('.w-below [data-action="wxcond"][data-v="snow"]');
    expect(card()?.getAttribute('data-wx')).toBe('snow');
    await click('.w-below [data-action="detail"][data-v="lite"]');
    expect(card()?.getAttribute('data-detail')).toBe('lite');
  });

  it('enters the world and moves between the tabs', async () => {
    const { element, click } = await render();
    await click('[data-action="enter"][data-v="ro0"]');
    expect(element.querySelector('.a-app.w-world')).not.toBeNull();
    expect(text(element, '.a-main h1')).toBe('Utad a táborig');
    expect(element.querySelector('.a-bottom [data-v="learn"]')?.getAttribute('aria-current')).toBe(
      'page',
    );

    await click('.a-bottom [data-action="tab"][data-v="practice"]');
    expect(text(element, '.a-main h1')).toBe('Gyakorlás');
    expect(
      element.querySelector('.a-bottom [data-v="practice"]')?.getAttribute('aria-current'),
    ).toBe('page');
    expect(element.querySelector('.a-bottom [data-v="learn"]')?.hasAttribute('aria-current')).toBe(
      false,
    );
    expect(element.querySelector('.a-bottom .nav-slime')?.getAttribute('style')).toBe('--i:1');

    await click('.a-bottom [data-action="tab"][data-v="opps"]');
    expect(text(element, '.a-main .panel-kicker')).toBe('2027');

    await click('.a-bottom [data-action="tab"][data-v="social"]');
    await click('[data-action="worlds"]');
    expect(element.querySelector('.w-worlds')).not.toBeNull();
  });

  it('is the phone layout alone: one header, one dock, no side rail (D-060)', async () => {
    const { element } = await render({ world: 'ro0' });
    expect(element.querySelector('.a-side, .a-sidenav, .a-side-foot, .a-rail')).toBeNull();
    // Each of the header's and the dock's parts is there once: nothing is kept twice for another screen size.
    expect(element.querySelectorAll('.w-world nav').length).toBe(1);
    expect(element.querySelector('.w-world nav')?.classList.contains('a-bottom')).toBe(true);
    expect(element.querySelectorAll('pod-dock').length).toBe(1);
    expect(element.querySelectorAll('pod-hud-meters').length).toBe(1);
    expect(element.querySelectorAll('button.a-brand').length).toBe(1);
    expect(element.querySelectorAll('[id^="sound-btn"]').length).toBe(1);
    expect(element.querySelector('#sound-btn')).not.toBeNull();
  });

  it('opens the world selection from the logo in the header, on any tab (D-057)', async () => {
    const logo = '.a-top button.a-brand';
    const { element, click } = await render({ world: 'ro0' });
    // It says where it leads, after the name it shows.
    expect(element.querySelector(logo)?.getAttribute('aria-label')).toBe('POD – Válassz világot');
    await click('.a-bottom [data-action="tab"][data-v="practice"]');
    await click(logo);
    expect(element.querySelector('.w-world')).toBeNull();
    expect(text(element, 'h1.w-worlds-h')).toBe('Válassz világot');
  });

  it('shows the bar of the current world in the Profile tab only', async () => {
    const { element, click } = await render({ world: 'ro0' });
    const selectors = () => element.querySelectorAll('[data-action="worlds"]').length;
    expect(selectors()).toBe(0);
    for (const [tab, count] of [
      ['practice', 0],
      ['opps', 0],
      ['social', 1],
      ['learn', 0],
    ] as const) {
      await click(`.a-bottom [data-action="tab"][data-v="${tab}"]`);
      expect(selectors(), tab).toBe(count);
    }
  });

  it('shows the bridge as a small meter beside the XP meter, no panel around the map, and the talk item (D-055)', async () => {
    const { element, click } = await render({ world: 'ro0' });
    const meters = element.querySelectorAll('.a-top .g-meter');
    expect(meters.length).toBe(2);
    expect(meters[0]?.classList.contains('chip-bridge')).toBe(true);
    expect(meters[0]?.getAttribute('title')).toBe('A híd épül · 7/12 palló');
    expect(meters[0]?.querySelector('.g-meter-txt')?.textContent).toBe('7/12');
    expect(meters[0]?.querySelector('.g-meter-fill')?.getAttribute('style')).toBe('width:58.3%');
    expect(meters[1]?.getAttribute('title')).toBe('340 XP összesen · Napi cél: 0 / 30 XP');
    // The bridge card is gone from below the map and from the rail, and with it the rail itself.
    expect(element.querySelector('.w-bridgecard, pod-bridge-card')).toBeNull();
    expect(element.querySelector('.a-rail')).toBeNull();
    expect(element.querySelector('.a-main .w-below')).toBeNull();
    // The Learn tab is marked for its layout (the map in its own frame), and no other tab is.
    const world = element.querySelector('.w-world');
    expect(world?.getAttribute('data-tab')).toBe('learn');
    expect(world?.classList.contains('has-lab')).toBe(false);
    await click('.a-bottom [data-action="tab"][data-v="practice"]');
    expect(world?.getAttribute('data-tab')).toBe('practice');
    expect(element.querySelectorAll('.a-top .g-meter').length).toBe(2);
    await click('.a-bottom [data-action="tab"][data-v="learn"]');
    // No Design Lab, time or weather controls, level, goal or journey panels, nor the prototype's notes.
    for (const gone of [
      '.w-lab',
      '.w-timebtn',
      '.w-wxpill',
      '.a-level',
      '.a-today',
      '.a-goal',
      '.a-note',
      '.a-sub',
    ]) {
      expect(element.querySelector(`.w-world ${gone}`)).toBeNull();
    }
    expect(text(element, '.a-main h1')).toBe('Utad a táborig');
    // Podi's item is a tab like the others (D-065); nothing in the dock opens the roleplay hub any more.
    const podi = element.querySelector('.a-bottom [data-v="podi"]');
    expect(podi?.getAttribute('data-action')).toBe('tab');
    expect(podi?.querySelector('.nav-podi')?.classList.contains('ds-3')).toBe(true);
    expect(element.querySelector('.a-bottom [data-action="rphub"]')).toBeNull();
    expect(
      [...element.querySelectorAll('.a-bottom [data-action="tab"]')].map((b) =>
        b.getAttribute('data-v'),
      ),
    ).toEqual(['learn', 'practice', 'podi', 'opps', 'social']);
    // Its name stands under each icon (D-074, which ends the icons-only bar of D-066): the words on the screen are
    // the button's name, with no hidden one; no socket is drawn around it.
    const items = [...element.querySelectorAll('.a-bottom [data-action="tab"]')];
    expect(items.map((b) => b.textContent.trim())).toEqual([
      'Tanulás',
      'Gyakorlás',
      'Podi',
      'Lehetőségek',
      'Közösség',
    ]);
    expect(items.map((b) => b.getAttribute('aria-label'))).toEqual(Array(5).fill(null));
    expect(element.querySelector('.a-bottom .nav-sockets')).toBeNull();
    expect(element.querySelector('.a-bottom .nav-slime')).not.toBeNull();
  });

  it("keeps the Design Lab and the map's time and weather controls as an internal tool (?lab)", async () => {
    const { element } = await render({ world: 'ro0', lab: '' });
    expect(element.querySelector('.w-world')?.classList.contains('has-lab')).toBe(true);
    expect(
      [...element.querySelectorAll('.a-main .w-below > *')].map((card) =>
        card.tagName.toLowerCase(),
      ),
    ).toEqual(['pod-lab-card']);
    expect(element.querySelector('.a-main .w-below .w-lab')).not.toBeNull();
    expect(element.querySelector('.a-main .w-mapcard > .w-timebtn')).not.toBeNull();
    expect(element.querySelector('.a-main .w-mapcard > .w-wxpill')).not.toBeNull();
  });
  it('continues from what another device saved once the page is shown again and no sheet is open', async () => {
    const { element, visit, stable, click } = await render({ world: 'ro0', noscroll: '' });
    // The XP meter's title (its number counts up to a gain); the header's one meter since the map's cleanup (D-050).
    const xp = () => element.querySelector('.a-top .chip-xp')?.getAttribute('title')?.split(' ')[0];
    expect(xp()).toBe('340');
    // What entering the world changed (Podi was seen) has been saved: nothing of this visit's own is on the way.
    await new Promise((resolve) => setTimeout(resolve, SAVE_DELAY_MS + 50));
    // The learner went on, on another device, while this page stayed open with a lesson's sheet up.
    await click('#node-l4');
    expect(element.querySelector('#pod-overlay [role="dialog"]')).not.toBeNull();
    visit.otherDevice({
      ...DEMO_MAP_SAVE,
      progress: { ...initialProgress(MAP_LESSONS), status: statusesFor(MAP_LESSONS, 5), xp: 400 },
    });
    document.dispatchEvent(new Event('visibilitychange'));
    await stable();
    // Nothing changes under an open sheet.
    expect(xp()).toBe('340');
    expect(element.querySelector('#node-l4')?.getAttribute('aria-current')).toBe('step');

    await click('#pod-overlay .icon-btn[data-action="close"]');
    expect(xp()).toBe('400');
    expect(element.querySelector('#node-l4')?.getAttribute('aria-current')).toBeNull();
    expect(element.querySelector('#node-l6')?.getAttribute('aria-current')).toBe('step');
    expect(text(element, '.pod-toast')).toBe(accountCopy.hu.synced);
    // Taking the account's progress sends nothing back.
    expect(visit.saves.every((save) => (save['progress'] as { xp: number }).xp !== 400)).toBe(true);
  });

  it('checks a typed answer with Enter and goes on with the next Enter, also before the first is drawn', async () => {
    const { element, stable, click } = await render({
      world: 'ro0',
      path: 'classic',
      noscroll: '',
    });
    await click('#node-l4');
    await click('#pod-overlay [data-action="start"]');
    // Two choices, then the typed word.
    for (const answer of ['verde', 'albastru']) {
      await click(`#pod-overlay .opt[data-v="${answer}"]`);
      await click('#pod-overlay .lesson-foot .btn');
      await click('#pod-overlay .lesson-foot .btn');
    }
    const field = element.querySelector<HTMLInputElement>('#type-in');
    if (!field) throw new Error('no field');
    field.value = 'roșu';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await stable();
    const enter = () =>
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    // The second press comes before the page has drawn the first one's feedback: it still goes on.
    enter();
    enter();
    await stable();
    expect(text(element, '#done-title')).toBe('Lecke kész');
  });

  it('switches the interface language in the settings sheet, and only there', async () => {
    const { element, click, stable } = await render({ world: 'ro0' });
    const focused = () => element.ownerDocument.activeElement;
    expect(element.querySelector('.lang-menu')).toBeNull();
    expect(element.querySelector('[data-action="lang"]')).toBeNull();
    // Not in the Profile tab any more (D-047).
    await click('.a-bottom [data-v="social"]');
    expect(element.querySelector('.lang-menu')).toBeNull();
    expect(element.querySelector('.a-main .setting-row')).toBeNull();

    await click('#sound-btn');
    expect(text(element, '#audio-title')).toBe('Beállítások');
    const button = () => element.querySelector('#pod-overlay .w-set-lang #language-button');
    expect(button()?.getAttribute('aria-label')).toBe('A felület nyelve: Magyar');

    await click('#language-button');
    expect(all(element, '.lang-menu-option .lang-menu-name')).toEqual([
      'English',
      'Română',
      'Magyar',
    ]);
    // Escape closes the open list, not the sheet under it.
    element.ownerDocument.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await stable();
    expect(element.querySelector('.lang-menu-list')).toBeNull();
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('audio');

    await click('#language-button');
    await click('[data-locale="ro"]');
    // The sheet is drawn again in Romanian, and its language button has the focus.
    expect(text(element, '#audio-title')).toBe('Setări');
    expect(button()?.getAttribute('aria-label')).toBe('Limba interfeței: Română');
    expect(focused()).toBe(button());
    expect(localStorage.getItem('pod.locale.v1')).toBe('ro');

    await click('#language-button');
    await click('[data-locale="en"]');
    expect(button()?.getAttribute('aria-label')).toBe('Interface language: English');
    expect(element.ownerDocument.documentElement.lang).toBe('en');
    expect(element.querySelector('#sound-btn')?.getAttribute('aria-label')).toBe(
      'Settings · sound off',
    );
    await click('#pod-overlay .icon-btn[data-action="close"]');
    expect(focused()?.id).toBe('sound-btn');
    await click('.a-bottom [data-v="learn"]');
    expect(text(element, '.a-main h1')).toBe('Your way to the camp');
    // The lessons' names lead to the content: they follow the interface (D-052).
    expect(text(element, '#node-l4 .cp-name')).toBe('Colors');
    expect(element.querySelector('#node-l4 .cp-name')?.hasAttribute('lang')).toBe(false);
    // The world bar is in the Profile tab (D-045).
    await click('.a-bottom [data-v="social"]');
    expect(text(element, '#worlds-open b')).toBe('Romanian from zero');
  });

  it('shows the learner in the character card, with one button, to the avatar studio (D-068)', async () => {
    const { element, click } = await render({ world: 'ro0' });
    await click('.a-bottom [data-v="social"]');
    expect(text(element, '.w-profile-char .a-kicker')).toBe('Karaktered');
    expect(text(element, '.w-profile-char h1')).toBe('Bence');
    expect(text(element, '.w-profile-level')).toBe('1. szint · Kezdő');
    // No age group, no job or goal: they left with the studio's "about me" (D-069).
    expect(element.querySelector('.w-profile-facts')).toBeNull();
    // The figures are in the progress panel, below the card (D-048).
    expect(element.querySelector('.w-profile-char .stat-grid')).toBeNull();
    expect(all(element, '.w-progress .stat-grid dd')).toEqual(['340', '4', '3/8']);
    // "Edit Podi" and the sheet of Podi's accessories it opened are gone.
    expect(all(element, '.w-profile-actions .btn')).toEqual(['Karakter szerkesztése']);
    expect(element.querySelector('#podi-open, [data-action="podi"], .w-podisheet')).toBeNull();
    // One card and the account section: no settings, no wardrobe on the tab.
    expect(element.querySelectorAll('.a-main .panel')).toHaveLength(1);
    expect(element.querySelector('.a-main [data-action="calm"]')).toBeNull();
    expect(element.querySelector('[data-action="outfit"]')).toBeNull();
  });

  it('shows the progress panel in the Profile tab, and a suggestion leads straight to its lesson', async () => {
    const { element, click } = await render({ world: 'ro0' });
    const focused = () => element.ownerDocument.activeElement;
    const current = (tab: string) =>
      element.querySelector(`.a-bottom [data-v="${tab}"]`)?.getAttribute('aria-current');
    await click('.a-bottom [data-v="social"]');
    // After the character card, before the account section.
    expect(
      [...element.querySelectorAll('.a-main :is(.w-profile-char, .w-progress, .panel)')].map((s) =>
        s.classList.item(s.classList.length - 1),
      ),
    ).toEqual(['w-profile-char', 'w-progress', 'account-panel']);
    expect(text(element, '#progress-title')).toBe('Haladás');
    expect(text(element, '.w-goal-value')).toBe('0 / 10 perc');
    expect(all(element, '.w-suggest-name')).toEqual(['Színek', 'Család']);
    // The fourth chapter waits to be started: its teaching page comes first.
    expect(all(element, '.w-suggest [data-action="suggest"]')).toEqual([
      'Fejezet megnyitása',
      'Lecke ismétlése',
    ]);

    await click('.w-suggest [data-action="suggest"][data-id="l4"]');
    expect(current('learn')).toBe('page');
    expect(current('social')).toBeNull();
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('chapter');
    expect(focused()?.closest('#pod-overlay')).not.toBeNull();
    expect(focused()?.getAttribute('tabindex')).toBe('-1');
    expect(focused()?.textContent).toBe('Színek');
    // Closed, the learner is on the map, at that chapter's checkpoint.
    await click('#pod-overlay [data-action="close"]');
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(focused()?.id).toBe('node-l4');

    // The lesson finished last, to repeat it: the third chapter's fifth.
    await click('.a-bottom [data-v="social"]');
    await click('.w-suggest [data-action="suggest"][data-id="l3.5"]');
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('step');
    expect(focused()?.textContent).toBe('Család');
  });

  it('shows the nine mini games on the Practice tab, and the scenes’ card below them', async () => {
    const { element, click } = await render({ world: 'ro0' });
    await click('.a-bottom [data-v="practice"]');
    expect(element.querySelectorAll('[data-practice-card]')).toHaveLength(9);
    // The former placeholder (a review set that only showed a concept note) is gone, and so is the talk card.
    expect(element.querySelector('[data-action="concept"]')).toBeNull();
    expect(element.querySelector('.talk-card:not(.pg-scenes)')).toBeNull();
    expect(element.querySelector('.a-main [data-action="talk"]')).toBeNull();
    // The roleplay scenes' card, whose door was the dock's Podi button (D-065), is the one section after the games.
    expect(element.querySelectorAll('.a-main .pg-hub ~ section')).toHaveLength(1);
    expect(element.querySelector('.a-main .pg-hub ~ section [data-action="rphub"]')).not.toBeNull();
    // No game is open, so nothing of Practice lies over the map.
    expect(element.querySelector('.pg-layer')).toBeNull();
    expect(element.querySelector('.a-app')?.hasAttribute('inert')).toBe(false);
  });

  describe('the sound and animation settings', () => {
    afterEach(() => {
      removeFakeAudio(window);
    });
    const escape = async (element: HTMLElement, stable: () => Promise<HTMLElement>) => {
      element.ownerDocument.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await stable();
    };

    it('switch the accessibility options, which mark the page and stay on the device (D-073)', async () => {
      installFakeAudio(window);
      const { element, click, stable } = await render({ world: 'ro0', lang: 'en' });
      const page = () =>
        ['data-text', 'data-contrast', 'data-hand'].map((a) => element.getAttribute(a));
      const focused = () => element.ownerDocument.activeElement;
      expect(page()).toEqual([null, null, null]);
      await click('#sound-btn');
      const checked = (id: string) =>
        element.querySelector(`#pod-overlay #${id}`)?.getAttribute('aria-checked');
      await click('#access-largeText');
      expect(page()).toEqual(['large', null, null]);
      expect(checked('access-largeText')).toBe('true');
      // The sheet is drawn again: the focus returns to the switch that was pressed.
      expect(focused()?.id).toBe('access-largeText');
      expect(text(element, '.pod-toast')).toBe('Larger text: on');
      await click('#access-highContrast');
      await click('#hand-left');
      expect(page()).toEqual(['large', 'high', 'left']);
      expect(focused()?.id).toBe('hand-left');
      expect(element.querySelector('#hand-left')?.getAttribute('aria-pressed')).toBe('true');
      await click('#hand-right');
      expect(page()).toEqual(['large', 'high', 'right']);
      await click('#hand-both');
      await click('#access-largeText');
      expect(page()).toEqual([null, 'high', null]);

      // The sound-free mode: the sound that was on is turned off, and a sound's caption is shown instead.
      await click('#audio-toggle');
      await new Promise((resolve) => setTimeout(resolve, 0));
      await stable();
      expect(checked('audio-toggle')).toBe('true');
      await click('#access-soundFree');
      await stable();
      expect(checked('access-soundFree')).toBe('true');
      expect(checked('audio-toggle')).toBe('false');
      expect(text(element, '#sounds-held')).toBe(
        'Sound-free mode is on. Turning the sounds on turns it off.',
      );
      expect(element.querySelector('.pod-caption')).toBeNull();
      // Turning the sounds on ends the mode.
      await click('#audio-toggle');
      await new Promise((resolve) => setTimeout(resolve, 0));
      await stable();
      expect(checked('access-soundFree')).toBe('false');
      expect(checked('audio-toggle')).toBe('true');
    });

    it('open from the gear, turn sound on inside the click, and close back to the gear', async () => {
      installFakeAudio(window);
      const { element, click, stable } = await render({
        world: 'ro0',
        time: 'day',
        wx: 'sunny',
        lab: '',
      });
      const focused = () => element.ownerDocument.activeElement;
      const gear = () => element.querySelector('#sound-btn');
      const gearState = () =>
        ['is-on', 'is-muted', 'is-off'].find((c) => gear()?.classList.contains(c));
      const labIcon = () => element.querySelector('#audio-lab-m svg')?.getAttribute('class');
      expect(gearState()).toBe('is-off');
      expect(labIcon()).toContain('gi-soundOff');
      await click('#sound-btn');
      expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('audio');
      expect(focused()?.id).toBe('audio-title');
      expect(text(element, '#pod-overlay .sheet-kicker')).toBe('Hang: ki');
      // One switch, "Sounds" (D-067): no separate button to turn sound on, no mute switch, no button to turn it off.
      const toggle = () => element.querySelector('#audio-toggle');
      expect(toggle()?.getAttribute('aria-checked')).toBe('false');
      expect(element.querySelector('#pod-overlay .w-vols')).toBeNull();
      await click('#audio-toggle');
      await new Promise((resolve) => setTimeout(resolve, 0));
      await stable();
      expect(gearState()).toBe('is-on');
      expect(gear()?.getAttribute('aria-label')).toBe('Beállítások · hang bekapcsolva');
      expect(text(element, '#pod-overlay .sheet-kicker')).toBe('Hang: be');
      expect(text(element, '#pod-overlay .w-audio-now span')).toContain('Most szól:');
      expect(toggle()?.getAttribute('aria-checked')).toBe('true');
      expect(element.querySelectorAll('#pod-overlay .w-vols input')).toHaveLength(4);
      expect(focused()?.id).toBe('audio-toggle');
      expect(labIcon()).toContain('gi-sound ');
      await escape(element, stable);
      expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
      expect(focused()?.id).toBe('sound-btn');
      // and from the Design Lab's sound row, back to it
      await click('#audio-lab-m');
      expect(focused()?.id).toBe('audio-title');
      await click('#audio-toggle');
      expect(gearState()).toBe('is-off');
      expect(toggle()?.getAttribute('aria-checked')).toBe('false');
      expect(focused()?.id).toBe('audio-toggle');
      await click('#pod-overlay .icon-btn');
      expect(focused()?.id).toBe('audio-lab-m');
    });

    it('change the animations, saved, and draw the page again when they close', async () => {
      const { element, click, stable } = await render({ world: 'ro0', time: 'day', wx: 'sunny' });
      await click('#sound-btn');
      await click('#mo-calm');
      expect(element.ownerDocument.activeElement?.id).toBe('mo-calm');
      expect(element.querySelector('#mo-calm')?.getAttribute('aria-pressed')).toBe('true');
      expect(text(element, '.w-motion-now')).toBe('Most: nyugodt mód, a térkép áll.');
      expect(text(element, '.pod-toast')).toBe('Animációk: Nyugodt');
      expect(localStorage.getItem('pod.book-dragon.motion')).toBe('calm');
      expect(element.ownerDocument.body.classList.contains('is-calm')).toBe(true);
      await escape(element, stable);
      expect(element.ownerDocument.activeElement?.id).toBe('sound-btn');
    });

    it("let a returning learner's first press on the gear's icon only resume the sound", async () => {
      installFakeAudio(window);
      localStorage.setItem('pod.design-lab.audio-optin.v1', '1');
      const { element, stable, click } = await render({ world: 'ro0' });
      const icon = element.querySelector('#sound-btn svg');
      icon?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await stable();
      expect(element.querySelector('#sound-btn')?.classList.contains('is-on')).toBe(true);
      expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
      await click('#sound-btn');
      expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('audio');
      expect(text(element, '#pod-overlay .sheet-kicker')).toBe('Hang: be');
    });
  });

  // Talk with Podi is kept for later: its card is an internal tool (?lab), not something learners see.
  it('opens Talk with Podi from its internal card, and Escape closes it back to the card', async () => {
    const { element, click, stable } = await render({ world: 'ro0', calm: '', lab: '' });
    await click('.a-bottom [data-v="practice"]');
    await click('[data-action="talk"]');
    await new Promise((resolve) => setTimeout(resolve, 50));
    await stable();
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('talk');
    expect(element.querySelector('.pod-talk')?.getAttribute('aria-label')).toBe(
      'Beszélgetés Podival',
    );
    expect(element.ownerDocument.activeElement?.id).toBe('t-title');
    element.ownerDocument.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await stable();
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(element.ownerDocument.activeElement?.getAttribute('data-action')).toBe('talk');
  });

  it('opens the roleplay hub from its card in the Practice tab, starts the scene, and closes', async () => {
    const { element, click, stable } = await render({ world: 'ro0', calm: '' });
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      await stable();
    };
    await click('.a-bottom [data-v="practice"]');
    await click('.a-main [data-action="rphub"]');
    await settle();
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('rp');
    expect(text(element, '#pod-overlay #rp-hub-title')).toBe('Beszélgetés Podival');
    expect(element.ownerDocument.activeElement?.id).toBe('rp-hub-title');
    element.querySelector<HTMLElement>('#pod-overlay [data-rp="start"]')?.click();
    await settle();
    expect(element.querySelector('#pod-overlay .rp-root')?.getAttribute('data-state')).toBe(
      'awaiting',
    );
    expect(element.querySelector('#pod-overlay .rp-scene svg.rp-svg')).not.toBeNull();
    // the hub's own close button
    element.querySelector<HTMLElement>('#pod-overlay [data-rp="back"]')?.click();
    await settle();
    element.querySelector<HTMLElement>('#pod-overlay [data-rp="exit"]')?.click();
    await settle();
    await click('#pod-overlay .rp-icbtn[data-action="close"]');
    await settle();
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(element.querySelector('.rp-root')).toBeNull();
  });

  it('opens the avatar studio from the Profile tab, and closes it back to its button', async () => {
    const { element, click, stable } = await render({ world: 'ro0' });
    const focused = () => element.ownerDocument.activeElement;
    const cardAvatar = () => element.querySelector('.w-profile-art')?.innerHTML;
    // the greeting's "Character" button is gone with the card (D-054): the Profile tab's is the studio's door
    expect(element.querySelector('#studio-open')).toBeNull();
    await click('.a-bottom [data-v="social"]');
    const escape = async () => {
      element.ownerDocument.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await stable();
    };
    await click('#studio-open-2');
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(false);
    expect(focused()?.id).toBe('studio-title');

    // a choice draws the page and the studio again, with focus kept on it
    const before = cardAvatar();
    await click('#pod-overlay [data-action="av"][data-k="hair"][data-v="curly"]');
    expect(cardAvatar()).not.toBe(before);
    expect(focused()?.getAttribute('data-v')).toBe('curly');
    expect(
      element
        .querySelector('#pod-overlay [data-k="hair"][data-v="curly"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');

    // a cosmetic still to be found is refused: only a toast says where to find it
    await click('#pod-overlay [data-action="stab"][data-v="extras"]');
    expect(focused()?.getAttribute('data-v')).toBe('extras');
    await click('#pod-overlay [data-k="hat"][data-v="strawhat"]');
    expect(text(element, '.pod-toast')).toBe('Keresd a térképen');
    expect(
      element
        .querySelector('#pod-overlay [data-k="hat"][data-v="none"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');

    // the name typed shows on the page once it is drawn again
    const input = element.querySelector<HTMLInputElement>('#w-name');
    if (input) {
      input.value = '  Ana   Maria ';
      input.dispatchEvent(new Event('input'));
    }
    await stable();
    expect(element.querySelector('.w-studio-av svg')?.getAttribute('aria-label')).toBe('Ana Maria');
    expect(text(element, '.w-profile-char h1')).toBe('Bence');
    await escape();
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(focused()?.id).toBe('studio-open-2');
    expect(text(element, '.w-profile-char h1')).toBe('Ana Maria');

    await click('#studio-open-2');
    expect(
      element
        .querySelector('#pod-overlay [data-action="stab"][data-v="extras"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');
    expect(element.querySelector('#pod-overlay [data-action="stab"][data-v="about"]')).toBeNull();
    await click('#pod-overlay .w-studio-done');
    expect(focused()?.id).toBe('studio-open-2');
    expect(text(element, '.w-profile-char h1')).toBe('Ana Maria');
  });
});
