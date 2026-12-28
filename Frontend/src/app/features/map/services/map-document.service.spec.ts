import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { ApiError } from '../../../core/services/api.service';
import { CLOCK_TICK_MS, MAP_STYLESHEET_HREF, MapDocumentService } from './map-document.service';
import { MapStore } from './map-store.service';
import { DEMO_MAP_SAVE, mapVisit, settled } from './testing';

function open(query = {}, href: string | null = null) {
  const visit = mapVisit(query);
  TestBed.configureTestingModule({
    providers: [MapStore, MapDocumentService, { provide: MAP_STYLESHEET_HREF, useValue: href }],
  });
  const store = TestBed.inject(MapStore);
  const service = TestBed.inject(MapDocumentService);
  visit.lessons.next(MAP_LESSONS);
  TestBed.tick();
  return { store, service, doc: TestBed.inject(DOCUMENT), visit };
}

describe('MapDocumentService', () => {
  let theme: HTMLMetaElement;

  beforeEach(() => {
    localStorage.clear();
    theme = document.createElement('meta');
    theme.name = 'theme-color';
    theme.content = '#127370';
    document.head.appendChild(theme);
    document.documentElement.lang = 'hu';
  });

  afterEach(() => {
    theme.remove();
  });

  it('dresses the document as the prototype page while the map is open, and undoes it after', () => {
    const { store, doc } = open({ calm: '' });
    const html = doc.documentElement;
    expect(html.classList.contains('pod-map')).toBe(true);
    expect(theme.content).toBe('#0B4F4A');
    expect(doc.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(
      'assets/brand/pod_logo_icon.svg',
    );
    expect(doc.body.classList.contains('is-calm')).toBe(true);
    expect(doc.body.classList.contains('is-worlds')).toBe(true);

    store.setLang('ro');
    store.enterWorld('ro0');
    TestBed.tick();
    expect(html.lang).toBe('ro');
    expect(doc.body.classList.contains('is-worlds')).toBe(false);

    TestBed.resetTestingModule();
    expect(html.classList.contains('pod-map')).toBe(false);
    expect(html.lang).toBe('hu');
    expect(theme.content).toBe('#127370');
    expect(doc.body.classList.contains('is-calm')).toBe(false);
    expect(doc.querySelector('link[rel="icon"]')).toBeNull();
  });

  it('marks html.pod-motion while the learner has turned animations on', () => {
    const { store, doc } = open();
    expect(doc.documentElement.classList.contains('pod-motion')).toBe(false);
    store.allowMotion();
    TestBed.tick();
    expect(doc.documentElement.classList.contains('pod-motion')).toBe(true);
  });

  it('links the map stylesheet and is ready once it has loaded', () => {
    const { service, doc } = open({}, 'map.css');
    const link = doc.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href="map.css"]');
    expect(link).not.toBeNull();
    expect(service.stylesReady()).toBe(false);
    link?.dispatchEvent(new Event('load'));
    expect(service.stylesReady()).toBe(true);
    TestBed.resetTestingModule();
    expect(doc.querySelector('link[href="map.css"]')).toBeNull();
  });

  it('saves what waits as soon as the page is hidden or left, without waiting for the save delay', async () => {
    const { store, doc, visit } = open({ world: 'ro0' });
    const hidden = vi.spyOn(doc, 'hidden', 'get');
    try {
      await store.saved();
      const before = visit.saves.length;

      store.setOutfit('camp');
      TestBed.tick();
      expect(visit.saves.length).toBe(before);
      hidden.mockReturnValue(true);
      doc.dispatchEvent(new Event('visibilitychange'));
      await store.saved();
      expect(visit.saves.length).toBe(before + 1);
      expect(visit.saves.at(-1)).toMatchObject({ outfit: 'camp' });

      store.setOutfit('doctor');
      TestBed.tick();
      window.dispatchEvent(new Event('pagehide'));
      await store.saved();
      expect(visit.saves.at(-1)).toMatchObject({ outfit: 'doctor' });
    } finally {
      hidden.mockRestore();
    }
  });

  it('stops the learning time while the page is hidden, and saves it then (D-048)', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 9, 0), toFake: ['Date'] });
    const { store, doc, visit } = open({ world: 'ro0' });
    const hidden = vi.spyOn(doc, 'hidden', 'get');
    try {
      await store.saved();
      store.startLesson('l4');
      vi.setSystemTime(new Date(2026, 11, 22, 9, 2));
      hidden.mockReturnValue(true);
      doc.dispatchEvent(new Event('visibilitychange'));
      await store.saved();
      expect(store.studyGoal().minutes).toBe(2);
      expect(visit.saves.at(-1)).toMatchObject({ study: { day: '2026-12-22', seconds: 120 } });
      // An hour in another tab is not an hour of learning.
      vi.setSystemTime(new Date(2026, 11, 22, 10, 2));
      hidden.mockReturnValue(false);
      doc.dispatchEvent(new Event('visibilitychange'));
      vi.setSystemTime(new Date(2026, 11, 22, 10, 3));
      store.closeOverlay();
      expect(store.studyGoal().minutes).toBe(3);
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });

  it('looks at the account when the page is shown again, and only while the map is open', async () => {
    const { store, doc, visit } = open({ world: 'ro0' });
    await store.saved();
    const loads = visit.account.loads;
    visit.otherDevice({ ...DEMO_MAP_SAVE, outfit: 'camp' });

    doc.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    await Promise.resolve();
    expect(visit.account.loads).toBe(loads + 1);
    expect(store.accountChanged()).toBe(true);
    expect(store.takeAccount()).toBe(true);
    expect(store.outfit()).toBe('camp');

    TestBed.resetTestingModule();
    doc.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect(visit.account.loads).toBe(loads + 1);
  });

  it('sends what waited as soon as the network is back', async () => {
    const { store, visit } = open({ world: 'ro0' });
    await store.saved();
    const before = visit.saves.length;
    visit.account.failure = new ApiError(0, 'unreachable');
    store.setOutfit('camp');
    TestBed.tick();
    await store.saved();
    expect(visit.saves.length).toBe(before);

    visit.account.failure = null;
    window.dispatchEvent(new Event('online'));
    await store.saved();
    expect(visit.saves.length).toBe(before + 1);
    expect(visit.saves.at(-1)).toMatchObject({ outfit: 'camp' });
  });

  it('reads the device’s clock twice a minute while the page is visible, and when it is shown again', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      const { store, doc } = open({ world: 'ro0' });
      const tick = vi.spyOn(store, 'tick');
      vi.advanceTimersByTime(CLOCK_TICK_MS - 1);
      expect(tick).toHaveBeenCalledTimes(0);
      vi.advanceTimersByTime(1);
      expect(tick).toHaveBeenCalledTimes(1);
      // a hidden page is left alone
      hidden.mockReturnValue(true);
      vi.advanceTimersByTime(CLOCK_TICK_MS * 4);
      doc.dispatchEvent(new Event('visibilitychange'));
      expect(tick).toHaveBeenCalledTimes(1);
      // shown again: the clock is read at once, not half a minute later
      hidden.mockReturnValue(false);
      doc.dispatchEvent(new Event('visibilitychange'));
      expect(tick).toHaveBeenCalledTimes(2);
      // the map closes: the clock is not read any more
      TestBed.resetTestingModule();
      vi.advanceTimersByTime(CLOCK_TICK_MS * 4);
      expect(tick).toHaveBeenCalledTimes(2);
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });

  it('reads the real weather as soon as the network is back', async () => {
    const { visit } = open({ world: 'ro0' });
    await settled();
    expect(visit.weather.asked).toHaveLength(1);
    visit.weather.fail();
    window.dispatchEvent(new Event('online'));
    await settled();
    expect(visit.weather.asked).toHaveLength(2);
  });

  it('follows the Design Lab frame: language, calm mode', () => {
    const { store } = open();
    window.dispatchEvent(new MessageEvent('message', { data: { pod: 'lang', lang: 'ro' } }));
    window.dispatchEvent(new MessageEvent('message', { data: { pod: 'calm', calm: true } }));
    window.dispatchEvent(new MessageEvent('message', { data: 'unrelated' }));
    expect(store.lang()).toBe('ro');
    expect(store.calm()).toBe(true);
  });

  describe('going to today’s lesson (D-055)', () => {
    /** A map card holding today's checkpoint, with the sizes a layout would give it. */
    function frameWith(scrollHeight: number, clientHeight: number) {
      const frame = document.createElement('section');
      frame.className = 'w-mapcard';
      const node = document.createElement('button');
      node.className = 'cp cp-current';
      node.setAttribute('aria-current', 'step');
      frame.appendChild(node);
      document.body.appendChild(frame);
      Object.defineProperties(frame, {
        scrollHeight: { value: scrollHeight },
        clientHeight: { value: clientHeight },
        scrollTop: { value: 120 },
      });
      frame.getBoundingClientRect = () => new DOMRect(16, 80, 358, clientHeight);
      node.getBoundingClientRect = () => new DOMRect(100, 700, 70, 60);
      const inFrame = vi.fn();
      frame.scrollTo = inFrame;
      return { frame, node, inFrame };
    }

    afterEach(() => {
      document.querySelector('.w-mapcard')?.remove();
      vi.restoreAllMocks();
    });

    it('scrolls the map inside its frame, to the middle of it, and leaves the page where it is', () => {
      const { service, store } = open({ world: 'ro0', calm: '' });
      const { node, inFrame } = frameWith(1300, 650);
      const inPage = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      service.jumpToCurrent();
      // 120 scrolled already; the checkpoint is 620 px below the frame's top, 60 px tall, in a frame of 650 px.
      expect(inFrame).toHaveBeenCalledWith({ top: 120 + 620 - 325 + 30, behavior: 'auto' });
      expect(inPage).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(node);
      expect(store.reduced()).toBe(true);
    });

    it('scrolls the page where the frame holds the whole map', () => {
      const { service } = open({ world: 'ro0', calm: '' });
      const { inFrame } = frameWith(650, 650);
      const inPage = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      service.jumpToCurrent();
      expect(inFrame).not.toHaveBeenCalled();
      expect(inPage).toHaveBeenCalledTimes(1);
    });
  });
});
