import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { stepCount } from '../../../../core/domain/map/lesson-path';
import { PATH, type PathRecord } from '../../../../core/domain/map/lesson-progress';
import {
  applyDone,
  initialProgress,
  type MapProgress,
} from '../../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../../core/domain/map/testing/map-lessons';
import { PATH_WORLD } from '../../../../core/domain/map/world-space';
import type { PathView } from '../../services/map-store.service';
import { MAP_WORLD } from '../../services/map-world';
import { MapNodesComponent } from './map-nodes.component';

const seed = initialProgress(MAP_LESSONS); // chapters 1–3 done, chapter 4 current
function record(progress: MapProgress, cat?: string, steps = 0): PathRecord {
  let rec = PATH.migrate(null, progress.status);
  if (cat) rec = PATH.startChapter(rec, progress.status, cat).rec;
  for (let n = 1; n <= steps; n++)
    rec = PATH.complete(rec, progress.status, `${cat ?? ''}.${String(n)}`).rec;
  return rec;
}
/** The path as one drawing shows it (what MapStore.pathView() gives the map). */
function view(rec: PathRecord, extra: Partial<PathView> = {}): PathView {
  return {
    rec,
    held: new Set(),
    clear: true,
    covered: () => false,
    waveStarted: () => undefined,
    start: null,
    onStone: false,
    dest: [0, 0],
    stepWalk: null,
    takeStepWalk: () => undefined,
    via: () => undefined,
    ...extra,
  };
}
/** The five difficulty colours of a lesson's stone (top face), 1–5, and the mint of a finished chapter. */
const LEVEL = ['#FFC83D', '#F4B34D', '#EF9859', '#E77B62', '#D96363'];
const LOCKED = ['#C8B77B', '#C4AE81', '#C2A386', '#BF988A', '#B98E8A'];
const MINT = '#75BCA3';
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

describe('MapNodesComponent on the learning path', () => {
  let fixture: ComponentFixture<MapNodesComponent>;
  let element: HTMLElement;

  async function draw(path: PathView | null, progress: MapProgress = seed, lang = 'hu') {
    fixture.componentRef.setInput('lang', lang);
    fixture.componentRef.setInput('progress', progress);
    fixture.componentRef.setInput('path', path);
    await fixture.whenStable();
  }
  const stone = (id: string) => element.querySelector<HTMLElement>(`#step-${id.replace('.', '-')}`);
  const art = (id: string) => stone(id)?.querySelector('.st-art')?.innerHTML ?? '';
  const classes = (el: Element | null) => [...(el?.classList ?? [])].sort().join(' ');

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: MAP_WORLD, useValue: PATH_WORLD }] });
    fixture = TestBed.createComponent(MapNodesComponent);
    fixture.componentRef.setInput('lessons', MAP_LESSONS);
    fixture.componentRef.setInput('burst', null);
    element = fixture.nativeElement as HTMLElement;
    document.body.appendChild(element);
  });
  afterEach(() => {
    element.remove();
  });

  it('draws the classic checkpoints only when there is no path', async () => {
    await draw(null);
    expect(element.querySelectorAll('.st')).toHaveLength(0);
    expect(element.querySelector('#node-l4')?.getAttribute('data-action')).toBe('open');
    expect(element.querySelector('.cp-tight')).toBeNull();
  });

  it('lists every chapter with its lessons after it, in walking order: 38 stones, the level test apart', async () => {
    await draw(view(record(seed)));
    const ids = [...element.querySelectorAll('.map-nodes > li > :is(.cp, .st)')].map((e) => e.id);
    const chapter = (k: string) => [
      `node-${k}`,
      ...Array.from({ length: stepCount(k) }, (_, i) => `step-${k}-${String(i + 1)}`),
    ];
    expect(ids).toEqual([
      ...['l1', 'l2', 'l3', 'l4', 'l5', 'l6'].flatMap(chapter),
      'node-p1',
      ...['l7', 'l8'].flatMap(chapter),
    ]);
    // Greetings has three lessons (D-061), every other chapter five
    expect(element.querySelectorAll('.st')).toHaveLength(38);
    expect(element.querySelector('#step-l1-3')).not.toBeNull();
    expect(element.querySelector('#step-l1-4')).toBeNull();
    // a chapter's checkpoint opens the chapter; the level test keeps its own sheet
    for (const cp of element.querySelectorAll('.cp'))
      expect(cp.getAttribute('data-action')).toBe(cp.id === 'node-p1' ? 'open' : 'cat');
    // each stone sits on the stretched map (400 × 1768), at its place on the road
    const first = PATH_WORLD.STEPS.find((s) => s.id === 'l1.1');
    const style = stone('l1.1')?.parentElement?.getAttribute('style') ?? '';
    expect(style).toContain(`left:${String(Math.round(((first?.at[0] ?? 0) / 400) * 1000) / 10)}%`);
    expect(style).toContain(
      `top:${String(Math.round(((first?.at[1] ?? 0) / PATH_WORLD.WH) * 1000) / 10)}%`,
    );
  });

  it('makes the waiting chapter’s checkpoint the one target, with every lesson of it locked', async () => {
    await draw(view(record(seed)));
    const current = element.querySelectorAll('[aria-current="step"]');
    expect([...current].map((e) => e.id)).toEqual(['node-l4']);
    expect(classes(element.querySelector('#node-l4'))).toBe('cp cp-current cp-tight');
    expect(element.querySelectorAll('button.st')).toHaveLength(0);
    for (const n of [1, 2, 3, 4, 5]) {
      const s = stone(`l4.${String(n)}`);
      expect(s?.tagName).toBe('SPAN');
      expect(s?.getAttribute('role')).toBe('img');
      expect(s?.getAttribute('aria-label')).toBe(`${String(n)}. lecke · Zárolva`);
      expect(classes(s)).toBe('st st-locked st-mark');
    }
    // the plaque counts the lessons, and still says the state in words
    expect(element.querySelector('#node-l4 .cp-state')?.textContent).toBe('Következő, 0/5 lecke');
    expect(element.querySelector('#node-l1 .cp-state')?.textContent).toBe('Teljesítve, 3/3 lecke');
    expect(element.querySelector('#node-l5 .cp-state')?.textContent).toBe('Zárolva, 0/5 lecke');
    expect(element.querySelector('#node-l1 .cp-state .sr-only')?.textContent).toBe('Teljesítve, ');
  });

  it('makes the current lesson’s stone the only button and the only target once the chapter is under way', async () => {
    const emitted: string[] = [];
    fixture.componentInstance.step.subscribe((id) => emitted.push(id));
    await draw(view(record(seed, 'l4', 2)));
    expect([...element.querySelectorAll('[aria-current="step"]')].map((e) => e.id)).toEqual([
      'step-l4-3',
    ]);
    expect([...element.querySelectorAll('button.st')].map((e) => e.id)).toEqual(['step-l4-3']);
    const s = stone('l4.3');
    expect(classes(s)).toBe('cp-current st st-current');
    expect(s?.getAttribute('type')).toBe('button');
    expect(s?.getAttribute('data-action')).toBe('step');
    expect(s?.getAttribute('data-id')).toBe('l4.3');
    expect(s?.getAttribute('aria-label')).toBe('3. lecke · Következő');
    s?.click();
    expect(emitted).toEqual(['l4.3']);
    // the chapter's checkpoint is no longer the target; its plaque counts 2/5
    const cp = element.querySelector('#node-l4');
    expect(cp?.hasAttribute('aria-current')).toBe(false);
    expect(cp?.querySelector('.cp-state')?.textContent).toBe('Következő, 2/5 lecke');
    expect(stone('l4.1')?.getAttribute('aria-label')).toBe('1. lecke · Teljesítve');
    expect(stone('l4.4')?.getAttribute('aria-label')).toBe('4. lecke · Zárolva');
    expect(classes(stone('l4.1'))).toBe('st st-done st-mark');
  });

  it('uses the lesson wording in Romanian, and never a chapter.lesson number', async () => {
    await draw(view(record(seed, 'l4', 2)), seed, 'ro');
    expect(stone('l4.3')?.getAttribute('aria-label')).toBe('Lecția 3 · Urmează');
    expect(element.querySelector('#node-l4 .cp-state')?.textContent).toBe('Urmează, 2/5 lecții');
    const names = [...element.querySelectorAll('.st')].map((s) => s.getAttribute('aria-label'));
    expect(names.some((n) => /Pasul|\d\.\d/.test(n ?? ''))).toBe(false);
  });

  it('colours each lesson by its difficulty in every state, and a finished chapter mint', async () => {
    await draw(view(record(seed, 'l4', 2)));
    // under way: finished lessons keep their difficulty colour (with an engraved check), the current one is in full
    // colour, locked ones are muted with a lock; never colour alone
    expect(art('l4.1')).toContain(LEVEL[0]);
    expect(art('l4.2')).toContain(LEVEL[1]);
    expect(art('l4.3')).toContain(LEVEL[2]);
    expect(art('l4.4')).toContain(LOCKED[3]);
    expect(art('l4.5')).toContain(LOCKED[4]);
    expect(art('l4.1')).not.toContain(MINT);
    expect(art('l4.3')).toContain('st-glow');
    expect(art('l4.1')).toContain('stroke-linejoin="round"'); // the engraved check
    expect(art('l4.4')).not.toContain('stroke-linejoin="round" fill="none" stroke-linecap');
    for (const n of [1, 2, 3, 4, 5])
      expect(art(`l4.${String(n)}`)).toContain(`>${String(n)}</text>`);
    // a finished chapter: all its stones mint, each with its number and check
    for (const n of [1, 2, 3]) {
      expect(art(`l1.${String(n)}`)).toContain(MINT);
      expect(art(`l1.${String(n)}`)).not.toContain(LEVEL[n - 1]);
      expect(art(`l1.${String(n)}`)).toContain(`>${String(n)}</text>`);
    }
    for (const n of [1, 2, 3, 4, 5]) expect(art(`l2.${String(n)}`)).toContain(MINT);
    // a locked chapter: the five muted levels
    for (const n of [1, 2, 3, 4, 5]) expect(art(`l6.${String(n)}`)).toContain(LOCKED[n - 1]);
  });

  it('turns a just-finished chapter mint in a wave from lesson 1 to 5, once no sheet covers the map', async () => {
    const done = applyDone(MAP_LESSONS, seed, 4),
      started: string[] = [];
    let covered = true;
    const held = (clear: boolean) =>
      view(record(done), {
        held: new Set(['l4']),
        clear,
        covered: () => covered,
        waveStarted: (cat) => started.push(cat),
      });
    // drawn under a sheet (the reward, Podi's growth): the stones keep their colours, and nothing moves
    await draw(held(false), done);
    expect(element.querySelectorAll('.st-mintin')).toHaveLength(0);
    expect(art('l4.1')).toContain(LEVEL[0]);
    expect(started).toEqual([]);
    // drawn with the map clear: the mint faces lie over the stones, paused, in order
    await draw(held(true), done);
    const wave = [...element.querySelectorAll<HTMLElement>('.st-mintin')];
    expect(wave).toHaveLength(5);
    expect(wave.map((w) => w.getAttribute('style'))).toEqual(
      [0, 1, 2, 3, 4].map((i) => `--i:${String(i)}`),
    );
    expect(wave.every((w) => w.dataset['cat'] === 'l4' && w.innerHTML.includes(MINT))).toBe(true);
    expect(wave.every((w) => w.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(art('l4.1')).toContain(LEVEL[0]);
    // a sheet opens within the beat: the wave waits
    await wait(700);
    expect(wave.some((w) => w.classList.contains('is-go'))).toBe(false);
    expect(started).toEqual([]);
    // the next drawing, with the map clear, starts it after the beat
    covered = false;
    await draw(held(true), done);
    await wait(300);
    expect(element.querySelector('.st-mintin.is-go')).toBeNull();
    await wait(400);
    expect(element.querySelectorAll('.st-mintin.is-go')).toHaveLength(5);
    expect(new Set(started)).toEqual(new Set(['l4']));
    // from then on (any later drawing: language, weather, a visit) the stones are simply mint, and nothing plays
    await draw(view(record(done)), done);
    expect(element.querySelectorAll('.st-mintin')).toHaveLength(0);
    expect(art('l4.1')).toContain(MINT);
    await draw(view(record(done)), done, 'ro');
    await wait(700);
    expect(element.querySelectorAll('.st-mintin')).toHaveLength(0);
  });

  it('keeps the checkpoints at both ends of a chapter’s stones tight, so the stones keep their taps', async () => {
    await draw(view(record(seed)));
    for (const key of ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'p1', 'l7', 'l8'])
      expect(element.querySelector(`#node-${key}`)?.classList.contains('cp-tight'), key).toBe(true);
  });
});
