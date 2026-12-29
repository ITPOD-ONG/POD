import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CHAPTER_CONTENT } from '../../../../core/domain/map/chapter-content';
import { PATH, type PathRecord } from '../../../../core/domain/map/lesson-progress';
import {
  applyDone,
  initialProgress,
  type MapProgress,
} from '../../../../core/domain/map/map-progress';
import { approvedChapterFixture } from '../../../../core/domain/map/testing/chapter-fixture';
import { MAP_LESSONS } from '../../../../core/domain/map/testing/map-lessons';
import { PATH_WORLD } from '../../../../core/domain/map/world-space';
import type { MapOverlay, OverlayState } from '../../services/map-store.service';
import { MAP_WORLD } from '../../services/map-world';
import { PathOverlayComponent, type PathAction } from './path-overlay.component';

const seed = initialProgress(MAP_LESSONS); // chapters 1–3 done, chapter 4 current
const state = (overlay: MapOverlay, draw = 1): OverlayState => ({
  overlay,
  enter: true,
  cheer: false,
  draw,
});
/** The path's record with chapter `cat` started and its first `steps` lessons done. */
function record(progress: MapProgress, cat?: string, steps = 0): PathRecord {
  let rec = PATH.migrate(null, progress.status);
  if (cat) rec = PATH.startChapter(rec, progress.status, cat).rec;
  for (let n = 1; n <= steps; n++)
    rec = PATH.complete(rec, progress.status, `${cat ?? ''}.${String(n)}`).rec;
  return rec;
}
type Inputs = Partial<{
  rec: PathRecord;
  progress: MapProgress;
  lang: string;
  content: unknown;
  saying: string | null;
}>;

describe('PathOverlayComponent', () => {
  let fixture: ComponentFixture<PathOverlayComponent>;
  let element: HTMLElement;
  let actions: PathAction[];

  async function show(overlay: MapOverlay | null, inputs: Inputs = {}) {
    const ref = fixture.componentRef;
    for (const [k, v] of Object.entries(inputs)) ref.setInput(k, v);
    ref.setInput('state', overlay && state(overlay));
    await fixture.whenStable();
  }
  const text = (sel: string) => element.querySelector(sel)?.textContent ?? null;
  const all = (sel: string) => [...element.querySelectorAll<HTMLElement>(sel)];
  const press = (sel: string) => {
    const el = element.querySelector<HTMLElement>(sel);
    expect(el, sel).not.toBeNull();
    el?.click();
  };
  const key = (k: string, target: EventTarget | null | undefined) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    target?.dispatchEvent(e);
    return e;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: MAP_WORLD, useValue: PATH_WORLD }] });
    fixture = TestBed.createComponent(PathOverlayComponent);
    const ref = fixture.componentRef;
    ref.setInput('lang', 'hu');
    ref.setInput('lessons', MAP_LESSONS);
    ref.setInput('progress', seed);
    ref.setInput('rec', record(seed));
    ref.setInput('content', CHAPTER_CONTENT);
    ref.setInput('podiStage', 3);
    // inside #pod-overlay, as on the page (the tabs and the video are found from there)
    const host = document.createElement('div');
    host.id = 'pod-overlay';
    host.appendChild(fixture.nativeElement as HTMLElement);
    document.body.appendChild(host);
    element = host;
    actions = [];
    ref.instance.act.subscribe((a) => actions.push(a));
  });
  afterEach(() => {
    element.remove();
  });

  it('draws nothing for the other overlays, an unknown chapter or an unknown lesson', async () => {
    await show(null);
    expect(element.querySelector('.pod-sheet')).toBeNull();
    await show({ type: 'sheet', id: 'l4' });
    expect(element.querySelector('.pod-sheet')).toBeNull();
    await show({ type: 'chapter', id: 'nope', tab: null });
    expect(element.querySelector('.pod-sheet')).toBeNull();
    await show({ type: 'step', id: 'nope.1' });
    expect(element.querySelector('.pod-sheet')).toBeNull();
  });

  describe('a chapter’s teaching page', () => {
    it('is a dialog with two tabs: the teaching content and the lessons', async () => {
      await show({ type: 'chapter', id: 'l4', tab: null });
      const sheet = element.querySelector('.pod-sheet');
      expect(sheet?.getAttribute('role')).toBe('dialog');
      expect(sheet?.getAttribute('aria-modal')).toBe('true');
      expect(sheet?.getAttribute('aria-labelledby')).toBe('sheet-title');
      expect(sheet?.classList.contains('is-enter')).toBe(true);
      expect(text('#sheet-title')).toBe('Színek');
      expect(text('.sheet-kicker')).toBe('4. fejezet · 0/5 lecke');
      expect(element.querySelector('.sheet-other')?.getAttribute('lang')).toBe('ro');
      const tabs = all('[role="tab"]');
      expect(tabs.map((t) => t.textContent)).toEqual(['Tananyag', 'Leckék0/5']);
      expect(element.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Színek');
      // a chapter not yet started opens on its teaching content
      expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
      expect(tabs.map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1']);
      expect(tabs.map((t) => t.getAttribute('aria-controls'))).toEqual(['ch-teach', 'ch-lessons']);
      expect(element.querySelector('#ch-teach')?.hasAttribute('hidden')).toBe(false);
      expect(element.querySelector('#ch-lessons')?.hasAttribute('hidden')).toBe(true);
      expect(all('[role="tabpanel"]').map((p) => p.getAttribute('aria-labelledby'))).toEqual([
        'ch-tab-teach',
        'ch-tab-lessons',
      ]);
    });

    it('uses the chapter and lesson wording in both languages, never "step"', async () => {
      await show({ type: 'chapter', id: 'l4', tab: 'lessons' }, { lang: 'ro' });
      expect(text('.sheet-kicker')).toBe('Capitolul 4 · 0/5 lecții');
      expect(all('[role="tab"]').map((t) => t.textContent)).toEqual(['Materia', 'Lecții0/5']);
      for (const wrong of ['Pasul', 'pasul', 'lépés', 'Step', '4.1', '4.5'])
        expect(element.textContent).not.toContain(wrong);
      await show({ type: 'step', id: 'l4.3' }, { lang: 'ro', rec: record(seed, 'l4', 2) });
      expect(text('.sheet-kicker')).toBe('Lecția 3 · Urmează');
      await show({ type: 'step', id: 'l4.3' }, { lang: 'hu' });
      expect(text('.sheet-kicker')).toBe('3. lecke · Következő');
      expect(element.textContent).not.toContain('lépés');
    });

    it('offers Start while the chapter waits, with its lessons locked', async () => {
      await show({ type: 'chapter', id: 'l4', tab: null });
      const start = element.querySelector<HTMLElement>('.ch-foot .ch-start');
      expect(start?.textContent).toBe('Kezdjük: 1. lecke');
      expect(text('.ch-foot .st-proto')).toBe('A tananyag később is bármikor elérhető innen.');
      expect(all('.st-row').map((r) => [...r.classList].sort().join(' '))).toEqual(
        Array.from({ length: 5 }, () => 'is-locked st-row'),
      );
      expect(element.querySelector('.st-row [aria-current]')).toBeNull();
      start?.click();
      expect(actions).toEqual([{ action: 'chstart', id: 'l4' }]);
    });

    it('opens on the lessons once started, and offers the next lesson', async () => {
      await show({ type: 'chapter', id: 'l4', tab: null }, { rec: record(seed, 'l4', 2) });
      expect(all('[role="tab"]').map((t) => t.getAttribute('aria-selected'))).toEqual([
        'false',
        'true',
      ]);
      expect(element.querySelector('#ch-teach')?.hasAttribute('hidden')).toBe(true);
      expect(text('.sheet-kicker')).toBe('4. fejezet · 2/5 lecke');
      expect(text('.ch-count')).toBe('2/5');
      expect(all('.st-row').map((r) => [...r.classList].find((c) => c.startsWith('is-')))).toEqual([
        'is-done',
        'is-done',
        'is-current',
        'is-locked',
        'is-locked',
      ]);
      // each row says its number, its name and its state in words
      expect(all('.st-rowtxt').map((r) => r.textContent)).toEqual([
        '1 · Készülő leckeTeljesítve',
        '2 · Készülő leckeTeljesítve',
        '3 · Készülő leckeKövetkező',
        '4 · Készülő leckeZárolva',
        '5 · SzínekZárolva',
      ]);
      expect(
        element.querySelector('.st-row.is-current .st-rowbtn')?.getAttribute('aria-current'),
      ).toBe('step');
      expect(text('.ch-foot .btn')).toBe('Tovább: 3. lecke');
      press('.ch-foot .btn');
      press('.st-row:nth-child(1) .st-rowbtn');
      expect(actions).toEqual([
        { action: 'step', id: 'l4.3' },
        { action: 'step', id: 'l4.1' },
      ]);
    });

    it('stays open for revision when the chapter is finished, with nothing to start', async () => {
      await show({ type: 'chapter', id: 'l2', tab: null });
      expect(text('.sheet-kicker')).toBe('2. fejezet · 5/5 lecke');
      expect(element.querySelector('.ch-foot .btn')).toBeNull();
      expect(text('.ch-foot .st-note')).toBe('Mind az öt lecke kész.');
      expect(element.querySelector('.ch-podi')?.classList.contains('is-done')).toBe(true);
      expect(all('.st-row').every((r) => r.classList.contains('is-done'))).toBe(true);
    });

    it('counts a chapter’s own lessons: Greetings has three, named by the words they teach (D-061)', async () => {
      await show({ type: 'chapter', id: 'l1', tab: null });
      expect(text('.sheet-kicker')).toBe('1. fejezet · 3/3 lecke');
      // "all five" would be untrue here: the sentence without a number
      expect(text('.ch-foot .st-note')).toBe('A fejezet minden leckéje kész.');
      expect(text('#ch-lessons .sheet-text')).toBe(
        'A fejezet leckéi egymásra épülnek. Sorban haladj!',
      );
      expect(all('.st-row')).toHaveLength(3);
      expect(all('.st-row b').map((b) => b.textContent)).toEqual([
        '1 · Salut · Pa',
        '2 · Bună · La revedere',
        '3 · Bună dimineața · Noapte bună',
      ]);
      // the words are Romanian whatever the interface language is
      expect(all('.st-row b').every((b) => b.getAttribute('lang') === 'ro')).toBe(true);
      await show({ type: 'chapter', id: 'l1', tab: null }, { lang: 'en' });
      expect(text('.ch-foot .st-note')).toBe('Every lesson of the chapter is done.');
      expect(all('.st-row b').map((b) => b.textContent)[0]).toBe('1 · Salut · Pa');
    });

    it('lets Podi speak to the chapter’s state, and say so while the material is not there', async () => {
      await show({ type: 'chapter', id: 'l4', tab: 'teach' });
      expect(text('.ch-bubble')).toBe(
        'Új fejezet! A tananyaga még készül, de az első leckével már elindulhatsz.',
      );
      await show({ type: 'chapter', id: 'l4', tab: 'teach' }, { rec: record(seed, 'l4', 3) });
      expect(text('.ch-bubble')).toBe(
        'Jól haladsz: 3/5 lecke kész. A tananyag még készül; amint elkészül, itt átismételheted.',
      );
      await show(
        { type: 'chapter', id: 'l4', tab: 'teach' },
        { content: { ...CHAPTER_CONTENT, l4: approvedChapterFixture('l4') } },
      );
      expect(text('.ch-bubble')).toBe(
        'Jól haladsz: 3/5 lecke kész. Ha elakadsz, itt átismételheted a tananyagot.',
      );
      expect(element.querySelector('.ch-podi-art svg')).not.toBeNull();
      expect(element.querySelector('.ch-podi-art')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('draws content that is not approved as placeholders that say so, and invents nothing', async () => {
      await show({ type: 'chapter', id: 'l4', tab: 'teach' });
      expect(text('.ch-preview b')).toBe('Előnézet');
      expect(text('.ch-preview small')).toBe(
        'A tananyagot a tanári csapat készíti. Jóváhagyva: 0/6 rész.',
      );
      expect(all('#ch-teach .ch-card').map((c) => c.className.replace('ch-card ', ''))).toEqual([
        'ch-goals is-pending',
        'ch-video is-pending',
        'ch-text is-pending',
        'ch-figure is-pending',
        'ch-vocab is-pending',
        'ch-examples is-pending',
      ]);
      expect(all('.ch-chip').map((c) => c.textContent)).toEqual(
        Array.from({ length: 5 }, () => 'Készül'),
      );
      // no player, no picture, no recording, no word: only the frames they will fill
      for (const sel of [
        'video',
        'audio',
        'img',
        'source',
        'track',
        'button.ch-say',
        '[lang="ro"]',
      ])
        expect(element.querySelector(`#ch-teach ${sel}`), sel).toBeNull();
      expect(text('.ch-video .ch-frame-note')).toBe('A videó készül');
      expect(all('.ch-say.is-off').every((s) => s.getAttribute('role') === 'img')).toBe(true);
      expect(element.querySelector('.ch-say.is-off')?.getAttribute('aria-label')).toBe(
        'A hangfelvétel készül',
      );
      expect(text('.ch-goals .ch-ph-note')).toBe('A tanulási célok hamarosan itt lesznek.');
    });

    it('moves between the tabs with the arrow keys, and focus follows', async () => {
      await show({ type: 'chapter', id: 'l4', tab: 'teach' });
      const teach = element.querySelector<HTMLElement>('#ch-tab-teach'),
        lessons = element.querySelector<HTMLElement>('#ch-tab-lessons');
      teach?.focus();
      expect(key('ArrowRight', teach).defaultPrevented).toBe(true);
      expect(actions).toEqual([{ action: 'chtab', v: 'lessons' }]);
      expect(document.activeElement).toBe(lessons);
      await show({ type: 'chapter', id: 'l4', tab: 'lessons' });
      expect(key('ArrowLeft', lessons).defaultPrevented).toBe(true);
      expect(actions[1]).toEqual({ action: 'chtab', v: 'teach' });
      expect(document.activeElement).toBe(teach);
      // other keys, and arrows elsewhere, are left alone
      expect(key('ArrowDown', lessons).defaultPrevented).toBe(false);
      expect(key('ArrowRight', element.querySelector('.icon-btn')).defaultPrevented).toBe(false);
      expect(actions).toHaveLength(2);
    });

    it('closes from its button and its backdrop', async () => {
      await show({ type: 'chapter', id: 'l4', tab: null });
      expect(element.querySelector('.icon-btn')?.getAttribute('aria-label')).toBe('Bezárás');
      press('.icon-btn');
      press('.pod-backdrop');
      press('.sheet-head');
      expect(actions).toEqual([{ action: 'close' }, { action: 'close' }]);
    });
  });

  describe('a teaching page with approved content (a test fixture)', () => {
    const content = { ...CHAPTER_CONTENT, l4: approvedChapterFixture('l4') };
    const page: MapOverlay = { type: 'chapter', id: 'l4', tab: 'teach' };

    it('shows the objectives, text, figure, vocabulary and examples, Romanian first', async () => {
      await show(page, { content });
      expect(element.querySelector('.ch-preview')).toBeNull();
      expect(element.querySelector('.is-pending')).toBeNull();
      expect(all('.ch-goals li').map((l) => l.textContent)).toEqual(['cél egy']);
      expect(all('.ch-text p').map((p) => p.textContent)).toEqual(['bekezdés']);
      const img = element.querySelector('.ch-figure img');
      expect(img?.getAttribute('src')).toBe('assets/chapters/l4/fig.png');
      expect(img?.getAttribute('alt')).toBe('kép');
      expect(img?.getAttribute('loading')).toBe('lazy');
      const word = element.querySelector('.ch-word .ch-words');
      expect(word?.querySelector('b')?.getAttribute('lang')).toBe('ro');
      expect(word?.querySelector('b')?.textContent).toBe('TESTRO');
      expect(word?.querySelector('span')?.getAttribute('lang')).toBe('hu');
      expect(text('.ch-ex b')).toBe('Propoziție test.');
      // the explanation follows the interface language
      await show(page, { content, lang: 'ro' });
      expect(all('.ch-text p').map((p) => p.textContent)).toEqual(['paragraf']);
      expect(all('.ch-goals li').map((l) => l.textContent)).toEqual(['obiectiv unu']);
      expect(element.querySelector('.ch-figure img')?.getAttribute('alt')).toBe('imagine');
    });

    it('plays the video only when asked: the browser’s player, nothing loaded, subtitles and a transcript', async () => {
      await show(page, { content });
      const video = element.querySelector('video');
      expect(video).not.toBeNull();
      expect(video?.hasAttribute('controls')).toBe(true);
      expect(video?.hasAttribute('playsinline')).toBe(true);
      expect(video?.getAttribute('preload')).toBe('none');
      expect(video?.hasAttribute('autoplay')).toBe(false);
      expect(video?.hasAttribute('src')).toBe(false);
      expect(video?.getAttribute('poster')).toBe('assets/chapters/l4/poster.jpg');
      expect(
        all('video source').map((s) => [s.getAttribute('src'), s.getAttribute('type')]),
      ).toEqual([['assets/chapters/l4/intro.mp4', 'video/mp4']]);
      const tracks = all('video track');
      expect(tracks.map((t) => t.getAttribute('srclang'))).toEqual(['hu', 'ro']);
      expect(tracks.map((t) => t.getAttribute('label'))).toEqual(['Magyar', 'Română']);
      expect(tracks.map((t) => t.getAttribute('kind'))).toEqual(['subtitles', 'subtitles']);
      expect(tracks.map((t) => t.getAttribute('src'))).toEqual([
        'assets/chapters/l4/hu.vtt',
        'assets/chapters/l4/ro.vtt',
      ]);
      expect(tracks.map((t) => t.hasAttribute('default'))).toEqual([true, false]);
      expect(text('.ch-meta')).toBe('Magyar és román felirat · 1:35');
      const details = element.querySelector('details.ch-trans');
      expect(details?.hasAttribute('open')).toBe(false);
      expect(details?.querySelector('summary')?.textContent).toBe('Átirat');
      expect(details?.querySelector('p[lang="ro"]')?.textContent).toBe('transcriere');
      expect(details?.querySelector('p[lang="hu"]')?.textContent).toBe('átirat');
      // the subtitles follow the interface language
      await show(page, { content, lang: 'ro' });
      expect(all('video track').map((t) => t.hasAttribute('default'))).toEqual([false, true]);
    });

    it('offers a second source when the film comes as WebM too', async () => {
      const base = approvedChapterFixture('l4'),
        film = base.sections[0];
      const withWebm = {
        ...base,
        sections: [
          {
            ...film,
            src: { mp4: 'assets/chapters/l4/intro.mp4', webm: 'assets/chapters/l4/intro.webm' },
          },
          ...base.sections.slice(1),
        ],
      };
      await show(page, { content: { ...CHAPTER_CONTENT, l4: withWebm } });
      expect(all('video source').map((s) => s.getAttribute('type'))).toEqual([
        'video/mp4',
        'video/webm',
      ]);
    });

    it('asks for full screen on the video, and reports when the video plays', async () => {
      await show(page, { content });
      const video = element.querySelector('video');
      const full = vi.fn(() => Promise.reject(new Error('not allowed here')));
      if (video) video.requestFullscreen = full;
      press('.ch-mini');
      expect(full).toHaveBeenCalledTimes(1);
      expect(element.querySelector('.ch-mini')?.getAttribute('data-id')).toBe(video?.id);
      video?.dispatchEvent(new Event('play'));
      expect(actions).toEqual([{ action: 'chplay' }]);
    });

    it('plays a pronunciation only on request, pausing the video; without a recording there is no button', async () => {
      await show(page, { content });
      const video = element.querySelector('video');
      const pause = vi.fn();
      if (video) video.pause = pause;
      const say = element.querySelector<HTMLElement>('button.ch-say');
      expect(say?.getAttribute('aria-label')).toBe('Kiejtés meghallgatása: TESTRO');
      expect(say?.hasAttribute('aria-pressed')).toBe(false);
      expect(element.querySelector('audio')).toBeNull();
      say?.click();
      expect(pause).toHaveBeenCalledTimes(1);
      expect(actions).toEqual([{ action: 'chsay', key: '3.0', src: 'assets/chapters/l4/w1.mp3' }]);
      // the example sentence has no approved recording: a muted mark, not a button
      expect(element.querySelector('.ch-ex button')).toBeNull();
      expect(element.querySelector('.ch-ex .ch-say.is-off')?.getAttribute('aria-label')).toBe(
        'A hangfelvétel készül',
      );
      // while it plays, its button says so
      await show(page, { content, saying: '3.0' });
      expect(say?.classList.contains('is-playing')).toBe(true);
      expect(say?.getAttribute('aria-pressed')).toBe('true');
      await show(page, { content, saying: null });
      expect(say?.classList.contains('is-playing')).toBe(false);
      expect(say?.hasAttribute('aria-pressed')).toBe(false);
    });

    it('switches tabs without drawing the page again, pausing the video when the content is left', async () => {
      await show(page, { content });
      const video = element.querySelector('video'),
        pause = vi.fn();
      if (video) video.pause = pause;
      press('#ch-tab-lessons');
      expect(actions).toEqual([{ action: 'chtab', v: 'lessons' }]);
      expect(pause).toHaveBeenCalledTimes(1);
      // the page answers with the tab; the same elements stay (a film keeps its place)
      await show({ type: 'chapter', id: 'l4', tab: 'lessons' }, { content });
      expect(element.querySelector('video')).toBe(video);
      expect(element.querySelector('#ch-teach')?.hasAttribute('hidden')).toBe(true);
      expect(element.querySelector('#ch-lessons')?.hasAttribute('hidden')).toBe(false);
      expect(element.querySelector('#ch-tab-lessons')?.getAttribute('aria-selected')).toBe('true');
      press('#ch-tab-teach');
      expect(pause).toHaveBeenCalledTimes(1);
      expect(actions[1]).toEqual({ action: 'chtab', v: 'teach' });
    });
  });

  describe('a locked chapter’s sheet', () => {
    it('lists the five lessons locked, and offers nothing to start', async () => {
      await show({ type: 'cat', id: 'l6' });
      expect(text('#sheet-title')).toBe('Ételek');
      expect(text('.sheet-kicker')).toBe('6. fejezet · 0/5 lecke');
      expect(element.querySelector('[role="tab"]')).toBeNull();
      expect(element.querySelector('.st-list')?.getAttribute('aria-label')).toBe(
        'A fejezet leckéi',
      );
      expect(all('.st-row')).toHaveLength(5);
      expect(all('.st-row').every((r) => r.classList.contains('is-locked'))).toBe(true);
      expect(element.querySelector('.sheet-foot .btn')).toBeNull();
      expect(text('.sheet-foot .sheet-lock')).toBe('Az előző lecke befejezése után nyílik meg.');
      press('.st-row:nth-child(2) .st-rowbtn');
      expect(actions).toEqual([{ action: 'step', id: 'l6.2' }]);
    });
  });

  describe('a lesson’s sheet', () => {
    it('says a pending lesson is pending, and marks it done only as a prototype action without a reward', async () => {
      await show({ type: 'step', id: 'l4.1' }, { rec: record(seed, 'l4') });
      expect(text('#sheet-title')).toBe('Készülő lecke');
      expect(text('.sheet-kicker')).toBe('1. lecke · Következő');
      expect(element.querySelector('.sheet-other')).toBeNull();
      expect(text('.st-note.is-pending b')).toBe('Ennek a leckének a tananyaga még készül.');
      expect(text('.sheet-foot .btn')).toBe('Megjelölés késznek (prototípus)');
      expect(text('.sheet-foot .st-proto')).toBe(
        'Csak a bemutatóhoz: nem ad XP-t, deszkát vagy más jutalmat.',
      );
      expect(element.textContent).not.toContain('+30');
      press('.sheet-foot .btn');
      expect(actions).toEqual([{ action: 'stepdone', id: 'l4.1' }]);
    });

    it('has no way to start or mark a locked lesson, and says what opens it', async () => {
      const rec = record(seed, 'l4', 1);
      await show({ type: 'step', id: 'l4.4' }, { rec });
      expect(element.querySelector('.sheet-foot .btn')).toBeNull();
      expect(element.querySelector('[data-action="stepdone"], [data-action="start"]')).toBeNull();
      expect(text('.sheet-foot .sheet-lock')).toBe('Az előző lecke (3.) után nyílik meg.');
      // the chapter's own lesson, before lessons 1–4: its words, but no start
      await show({ type: 'step', id: 'l4.5' }, { rec });
      expect(text('#sheet-title')).toBe('Színek');
      expect(element.querySelector('[data-action="start"]')).toBeNull();
      expect(text('.sheet-foot .sheet-lock')).toBe('Az előző lecke (4.) után nyílik meg.');
      // while the chapter waits for Start, and in a locked chapter
      await show({ type: 'step', id: 'l4.1' }, { rec: record(seed) });
      expect(text('.sheet-foot .sheet-lock')).toBe('A fejezet tananyagának megnyitása után indul.');
      expect(element.querySelector('.sheet-foot .btn')).toBeNull();
      await show({ type: 'step', id: 'l6.3' }, { rec: record(seed) });
      expect(text('.sheet-foot .sheet-lock')).toBe('Az előző lecke befejezése után nyílik meg.');
      expect(element.querySelector('.ch-back')).toBeNull();
    });

    it('opens a lesson of the course: its words, its length and Start; no reward before the chapter’s last lesson (D-061)', async () => {
      const fresh = applyDone(MAP_LESSONS, seed, 0);
      await show({ type: 'step', id: 'l1.1' }, { progress: fresh, rec: record(fresh, 'l1') });
      expect(text('.sheet-kicker')).toBe('1. lecke · Következő');
      expect(text('#sheet-title')).toBe('Salut · Pa');
      expect(element.querySelector('#sheet-title')?.getAttribute('lang')).toBe('ro');
      expect(text('.sheet-other')).toBe('Szia · Pá');
      expect(element.querySelector('.sheet-other')?.getAttribute('lang')).toBe('hu');
      expect(all('.word-list .w-ro').map((w) => w.textContent)).toEqual(['Salut', 'Pa']);
      expect(all('.word-list .w-hu').map((w) => w.textContent)).toEqual(['Szia', 'Pá']);
      expect(text('.sheet-meta')).toContain('4');
      // the reward is the chapter's own, earned with its last lesson: nothing is promised here
      expect(element.textContent).not.toContain('XP');
      expect(element.querySelector('.st-note.is-pending')).toBeNull();
      expect(element.querySelector('[data-action="stepdone"]')).toBeNull();
      expect(text('.sheet-foot .btn')).toBe('Lecke indítása');
      press('.sheet-foot .btn');
      expect(actions).toEqual([{ action: 'course', id: 'l1.1' }]);
    });

    it('keeps a course lesson locked until the one before it is done, and lets a finished one be repeated', async () => {
      const fresh = applyDone(MAP_LESSONS, seed, 0);
      await show({ type: 'step', id: 'l1.2' }, { progress: fresh, rec: record(fresh, 'l1') });
      expect(text('.sheet-kicker')).toBe('2. lecke · Zárolva');
      expect(text('#sheet-title')).toBe('Bună · La revedere');
      expect(element.querySelector('.sheet-foot .btn')).toBeNull();
      expect(element.querySelector('.sheet-foot .sheet-lock')).not.toBeNull();
      await show({ type: 'step', id: 'l1.1' }, { progress: fresh, rec: record(fresh, 'l1', 1) });
      expect(text('.sheet-kicker')).toBe('1. lecke · Teljesítve');
      expect(text('.sheet-foot .btn')).toBe('Újra');
      expect(element.textContent).not.toContain('XP');
    });

    it('promises the chapter’s reward on Greetings’ last lesson only: 30 XP the first time, 5 for a replay', async () => {
      const fresh = applyDone(MAP_LESSONS, seed, 0);
      await show({ type: 'step', id: 'l1.3' }, { progress: fresh, rec: record(fresh, 'l1', 2) });
      expect(text('.sheet-kicker')).toBe('3. lecke · Következő');
      expect(text('#sheet-title')).toBe('Bună dimineața · Noapte bună');
      expect(text('.sheet-other')).toBe('Jó reggelt · Jó éjszakát');
      expect(text('.sheet-meta')).toContain('+30 XP');
      press('.sheet-foot .btn');
      expect(actions).toEqual([{ action: 'course', id: 'l1.3' }]);
      // the chapter finished (the seed): a replay earns the small reward
      await show({ type: 'step', id: 'l1.3' }, { progress: seed, rec: record(seed) });
      expect(text('.sheet-kicker')).toBe('3. lecke · Teljesítve');
      expect(text('.sheet-meta')).toContain('+5 XP');
      expect(text('.sheet-foot .btn')).toBe('Újra');
    });

    it('starts the chapter’s own lesson once lessons 1–4 are done, and replays it afterwards', async () => {
      await show({ type: 'step', id: 'l4.5' }, { rec: record(seed, 'l4', 4) });
      expect(text('.sheet-kicker')).toBe('5. lecke · Következő');
      expect(text('.sheet-other')).toBe('Culorile');
      expect(all('.word-list .w-ro').map((w) => w.textContent)).toEqual([
        'roșu',
        'verde',
        'albastru',
        'galben',
      ]);
      expect(text('.sheet-meta')).toContain('+30 XP');
      expect(text('.sheet-foot .btn')).toBe('Lecke indítása');
      press('.sheet-foot .btn');
      expect(actions).toEqual([{ action: 'start', id: 'l4' }]);
      // a finished chapter's own lesson: the small replay reward
      const done = applyDone(MAP_LESSONS, seed, 4);
      await show({ type: 'step', id: 'l4.5' }, { progress: done, rec: record(done) });
      expect(text('.sheet-kicker')).toBe('5. lecke · Teljesítve');
      expect(text('.sheet-meta')).toContain('+5 XP');
      expect(text('.sheet-foot .btn')).toBe('Újra');
    });

    it('says a finished pending lesson is done, and leads back to the chapter’s teaching content', async () => {
      await show({ type: 'step', id: 'l4.1' }, { rec: record(seed, 'l4', 2) });
      expect(text('.sheet-kicker')).toBe('1. lecke · Teljesítve');
      expect(element.querySelector('.sheet-foot .btn')).toBeNull();
      expect(text('.sheet-foot .st-note')).toBe('Ezt a leckét már teljesítetted.');
      expect(text('.ch-back')).toBe('A fejezet tananyaga');
      press('.ch-back');
      expect(actions).toEqual([{ action: 'chapter', id: 'l4' }]);
    });
  });
});
