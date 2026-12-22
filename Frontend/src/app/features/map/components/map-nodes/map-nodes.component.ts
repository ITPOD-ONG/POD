import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { contentLangAttr, contentLocale, type AccountLocale } from '../../../../core/domain/locale';
import { ORDER } from '../../../../core/domain/map/lesson-path';
import { PATH } from '../../../../core/domain/map/lesson-progress';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import {
  allDone,
  climbsLeft,
  level,
  nudges,
  onMap,
  stoneId,
  stoneOf,
  waits,
} from '../../../../core/domain/map/path-map';
import { MW } from '../../../../core/domain/map/world-map';
import { checkpoint, stepArt, type CheckpointState } from '../../art/checkpoints';
import { gameCoreIcon } from '../../art/core-icons';
import { rd } from '../../art/draw-kit';
import { plateAt } from '../../art/nameplates';
import { ArtDirective } from '../../directives/art.directive';
import { pathText } from '../../lesson-path.i18n';
import { translate } from '../../map.i18n';
import type { PathView } from '../../services/map-store.service';
import { MAP_WORLD } from '../../services/map-world';

const percent = (v: number, of: number): string => `${String(rd((v / of) * 100))}%`;
/** The beat before a finished chapter's stones turn mint (lesson-steps.js afterRender()). */
const WAVE_MS = 600;

/** A lesson's checkpoint on the map. */
type Checkpoint = Readonly<{
  kind: 'cp';
  track: string;
  key: string;
  liStyle: string;
  cls: string;
  id: string;
  /** What a press does (the prototype's data-action): the lesson's sheet, or the chapter. */
  action: 'open' | 'cat';
  current: 'step' | null;
  side: string;
  style: string;
  art: string;
  num: string;
  name: string;
  icon: string;
  state: string;
  /** On the learning path the state line counts the chapter's lessons ("2/5 lecke"); the state word is read out. */
  count: string | null;
}>;
/** The stone of one of a chapter's five lessons. */
type Stone = Readonly<{
  kind: 'st';
  track: string;
  /** The lesson's id (l1.3). */
  key: string;
  liStyle: string;
  id: string;
  cls: string;
  current: boolean;
  label: string;
  art: string;
  /** The mint face that fades in over the stone when its chapter was just finished, with its place in the wave. */
  wave: Readonly<{ art: string; cat: string; style: string }> | null;
}>;

/**
 * The lessons on the map (core.js mapHTML() with book.js dressMap()): one checkpoint button per lesson, with its
 * platform art and its label (number, name, state in words and icon). A checkpoint on the east half is flipped, the
 * level test is a podium carrying its medal tier. The label's plaque and placement come from NameplatesDirective,
 * which starts from the authored first guess written here.
 *
 * On the learning path (features/lesson-steps.js decorate()) a chapter's checkpoint is followed in the list by the
 * stones of its five lessons, in walking order. The chapter's checkpoint opens the chapter; while its lessons are under
 * way it is "open" (progress beads, "2/5" on its plaque) and the current lesson's stone is the current target: the only
 * stone that is a button, with a 44 × 44 px touch target. Finished and locked stones are markers only. The checkpoints
 * at both ends of a chapter's stones answer on their painted platform and plaque only (cp-tight, styles/path.css).
 */
@Component({
  selector: 'pod-map-nodes',
  imports: [ArtDirective],
  templateUrl: './map-nodes.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapNodesComponent {
  readonly lang = input.required<AccountLocale>();
  /** The lessons' names are content: marked with their language while the interface is in another. */
  protected readonly nameLang = computed(() => contentLangAttr(this.lang()));
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly progress = input.required<MapProgress>();
  /** The lesson whose checkpoint bursts open because it was just finished (book.js W.fresh.burst). */
  readonly burst = input.required<string | null>();
  /** The learning path as this drawing shows it; null on the classic map. */
  readonly path = input<PathView | null>(null);
  /** A checkpoint was pressed: its lesson's sheet opens (on the learning path: its chapter). */
  readonly open = output<string>();
  /** The current lesson's stone was pressed: its sheet opens. */
  readonly step = output<string>();

  readonly #ws = inject(MAP_WORLD);

  constructor() {
    // A finished chapter's mint wave: it starts after a beat, unless a sheet (Podi's growth) has opened meanwhile; then
    // the drawing after that sheet draws it again (lesson-steps.js afterRender()).
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      timers = new Set<ReturnType<typeof setTimeout>>();
    afterRenderEffect({
      read: () => {
        const path = this.path();
        if (!path || !this.nodes().some((n) => n.kind === 'st' && n.wave)) return;
        const waves = [...host.querySelectorAll<HTMLElement>('.st-mintin')],
          first = waves[0];
        if (!first) return;
        const timer = setTimeout(() => {
          timers.delete(timer);
          if (path.covered() || !first.isConnected) return;
          for (const e of waves) {
            e.classList.add('is-go');
            path.waveStarted(e.dataset['cat'] ?? '');
          }
        }, WAVE_MS);
        timers.add(timer);
      },
    });
    inject(DestroyRef).onDestroy(() => {
      for (const timer of timers) clearTimeout(timer);
    });
  }

  protected readonly label = computed(() => translate(this.lang(), 'listLabel'));
  protected readonly nodes = computed((): readonly (Checkpoint | Stone)[] => {
    const lang = this.lang(),
      { status, tier } = this.progress(),
      burst = this.burst(),
      path = this.path(),
      ws = this.#ws,
      lessons = this.lessons();
    /** The chapter's lessons are on the map. */
    const chapter = (key: string | undefined): boolean => !!path && !!key && onMap(ws, key);
    return lessons.flatMap((l, i): (Checkpoint | Stone)[] => {
      const p = ws.N[i] ?? [0, 0],
        st = status[l.key] ?? 'locked',
        pod = l.kind === 'podium',
        [side, dx, dy] = plateAt(l.key),
        onPath = path !== null && chapter(l.key),
        pr = onPath ? PATH.progress(path.rec, status, l.key) : null,
        // While its lessons are under way the chapter's checkpoint is open, not current: the current stone is.
        drawn: CheckpointState =
          onPath && st === 'current' && !waits(path.rec, status, l.key) ? 'open' : st,
        // The checkpoints at both ends of a chapter's stones answer on their platform only.
        after = chapter(ORDER[ORDER.indexOf(l.key) - 1]),
        tight = onPath || after ? ' cp-tight' : '',
        // As the Phase 8 prototype drew it (lesson-steps.js decorate()): an open chapter that follows another chapter's
        // stones keeps the current checkpoint's plaque (class cp-current), and only a chapter that follows none (the
        // first, and the one after the level test) gets the open plaque (cp-open). The platform's art is the open one
        // in both. Reported as an open question; to give every open chapter the open plaque, use `drawn` here.
        plaque = drawn === 'open' && after ? 'current' : drawn;
      const cls =
        `cp${tight} cp-${plaque}${pod ? ' cp-podium' : ''}${p[0] > MW * 0.5 ? ' cp-flip' : ''}` +
        `${pod && tier ? ` tier-${tier}` : ''}${burst === l.key ? ' is-burst' : ''}`;
      const cp: Checkpoint = {
        kind: 'cp',
        key: l.key,
        // A checkpoint whose state changes is drawn afresh, as the prototype redrew it: WebKit otherwise keeps the
        // label's old state styles (its padding) after the class change.
        track: `${l.key} ${cls}`,
        liStyle: `left:${percent(p[0], MW)};top:${percent(p[1], ws.WH)}`,
        cls,
        id: `node-${l.key}`,
        action: onPath ? 'cat' : 'open',
        current: drawn === 'current' ? 'step' : null,
        side,
        style: `--pdx:${String(dx)}px;--pdy:${String(dy)}px`,
        art: checkpoint(l, drawn, tier, pr ?? {}),
        num: pod
          ? translate(lang, 'podiumShort')
          : String(l.number)
              .padStart(2, '0')
              .replace(/^0(\d)$/, '$1'),
        name: l.title[contentLocale(lang)],
        icon: st === 'locked' ? gameCoreIcon('lock') : st === 'done' ? gameCoreIcon('check') : '',
        state: translate(lang, st),
        count: pr ? pathText(lang, 'stepsOf', pr.done, pr.total) : null,
      };
      if (!onPath) return [cp];
      // All five done: the stones are mint (at once on a later visit; in a short wave right after finishing, which is
      // drawn paused in the lessons' own colours and started once no sheet covers the map).
      const mint = allDone(path.rec, status, l.key),
        held = mint && path.held.has(l.key),
        wave = held && path.clear;
      const stones = PATH.steps(path.rec, status, l.key).flatMap((s): Stone[] => {
        const w = stoneOf(ws, s.id);
        if (!w) return [];
        const o = {
            cat: l.number,
            uid: l.key,
            level: level(l.key, s.n),
            badgeRight: climbsLeft(ws, l.key, s.n),
          },
          cur = s.st === 'current',
          nn = nudges(ws, l.key, s.n, 'narrow'),
          off = cur ? (nudges(ws, l.key, s.n, 'off') ?? [0, 0]) : null,
          pos =
            ws.wpct(w.at) +
            (nn ? `;--nx:${String(nn[0])}px;--ny:${String(nn[1])}px` : '') +
            (off ? `;--ox:${String(off[0])}px;--oy:${String(off[1])}px` : ''),
          cls = cur ? 'st st-current cp-current' : `st st-mark st-${s.st}`;
        return [
          {
            kind: 'st',
            key: s.id,
            track: `${s.id} ${cls} ${mint && !held ? 'mint' : ''} ${wave ? 'wave' : ''}`,
            liStyle: pos,
            id: stoneId(s.id),
            cls,
            current: cur,
            label: `${pathText(lang, 'stepLbl', s.n)} · ${translate(lang, s.st)}`,
            art: stepArt(s.n, s.st, { ...o, mint: mint && !held }),
            wave: wave
              ? {
                  art: stepArt(s.n, s.st, { ...o, mint: true, uid: l.key + 'm' }),
                  cat: l.key,
                  style: `--i:${String(s.n - 1)}`,
                }
              : null,
          },
        ];
      });
      return [cp, ...stones];
    });
  });
}
