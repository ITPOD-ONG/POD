import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import type { Phase } from '../../../../core/domain/map/weather';
import { MH, MW, N } from '../../../../core/domain/map/world-map';
import type { AvatarConfig } from '../../art/avatar';
import { rd } from '../../art/draw-kit';
import { icon, TIME_IC, WX_IC, type IconKey } from '../../art/icons';
import { markerArt } from '../../art/marker';
import { ArtDirective } from '../../directives/art.directive';
import { MapIdleDirective } from '../../directives/map-idle.directive';
import { NameplatesDirective } from '../../directives/nameplates.directive';
import { MapWalkService } from '../../services/map-walk.service';
import { MapNodesComponent } from '../map-nodes/map-nodes.component';
import { mapCopy, translate } from '../../map.i18n';
import type { Reaction, ReactId } from '../../scene/map-scene';
import type { MapSceneView } from '../../services/map-scene.service';

/** Production lighting palette names (src/world/environment.ts): dawn sunrise · day daylight · dusk sunset · night moonlight. */
const PALETTE: Readonly<Record<Phase, string>> = {
  dawn: 'sunrise',
  day: 'daylight',
  dusk: 'sunset',
  night: 'moonlight',
};

/** The little sign a reaction shows (book.js EMOTE). */
const EMOTE: Readonly<Record<ReactId, 'wind' | 'note' | 'heart' | 'star'>> = {
  mill: 'wind',
  bell: 'note',
  stork: 'heart',
  ducks: 'note',
  kids: 'star',
  dog: 'heart',
  cat: 'heart',
  birds: 'note',
  cow: 'note',
  rabbit: 'heart',
  fish: 'star',
  bloom: 'star',
  lamp: 'star',
  wave: 'heart',
};
const EMOTE_ICON: Readonly<Record<(typeof EMOTE)[ReactId], IconKey>> = {
  wind: 'wind',
  heart: 'heart',
  note: 'note',
  star: 'sparkle',
};
const EMOTE_MS = 1500;
const POKED_MS = 1600;
const REGION_IN_MS = 1700;
const CHEER_MS = 1300;

const percent = (v: number, of: number): string => `${String(rd((v / of) * 100))}%`;

type Emote = Readonly<{ key: number; cls: string; left: string; top: string; icon: string }>;

/**
 * The map card of the Learn tab (book.js render() and weatherPill(), core.js mapHTML()): the time-of-day button, the
 * weather pill and the map picture with its light and weather layers, the lesson checkpoints with their nameplates,
 * the learner's marker with Podi, and the map's tappable reactions: the tapped thing squashes, bounces and shows a
 * little sign, never blocking anything. The treasure chests arrive with their slice.
 */
@Component({
  selector: 'pod-map-card',
  imports: [ArtDirective, MapIdleDirective, MapNodesComponent, NameplatesDirective],
  templateUrl: './map-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapCardComponent {
  readonly lang = input.required<Locale>();
  readonly scene = input.required<MapSceneView>();
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly progress = input.required<MapProgress>();
  /** The form of Podi the learner has seen, 0–5. */
  readonly podiStage = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  /** The lesson the marker walks from in this drawing (after a lesson is finished), else null. */
  readonly markerFrom = input<number | null>(null);
  /** Calm mode or reduced motion: Podi does not cheer at a reaction. */
  readonly still = input.required<boolean>();
  /** Counts the changes that redrew the world (the nameplates are solved afresh after each). */
  readonly redraws = input(0);
  /** Counts the drawings that opened a region; each new one plays the map's arrival animation. */
  readonly arrivals = input(0);
  /** The time button: show the next time of day. */
  readonly cycleTime = output();
  /** A checkpoint was pressed. */
  readonly openLesson = output<string>();

  private readonly mapRef = viewChild.required<ElementRef<HTMLElement>>('map');
  readonly #emotes = signal<readonly Emote[]>([]);
  readonly #regionIn = signal(false);
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  readonly #poked = new Map<Element, ReturnType<typeof setTimeout>>();
  #cheer: ReturnType<typeof setTimeout> | undefined;
  #emoteKey = 0;
  protected readonly emotes = this.#emotes.asReadonly();
  protected readonly regionIn = this.#regionIn.asReadonly();

  constructor() {
    // The drawing after a finished lesson draws the marker on it, then it walks to the next one.
    const walk = inject(MapWalkService, { optional: true });
    afterRenderEffect({
      write: () => {
        const [m] = this.markers();
        if (!m || m.from === null || m.key === this.#walked) return;
        this.#walked = m.key;
        const el = this.mapRef().nativeElement.querySelector<HTMLElement>('.pod-marker');
        if (el) walk?.travel(el, m.from, m.to, m.lift, untracked(this.still));
      },
    });
    inject(DestroyRef).onDestroy(() => {
      for (const timer of this.#timers) clearTimeout(timer);
      for (const timer of this.#poked.values()) clearTimeout(timer);
      clearTimeout(this.#cheer);
    });
    // A drawing that opened a region settles in; the next redraw ends it, as the prototype's re-render did.
    let seen = this.arrivals(),
      drawn = this.redraws();
    effect(() => {
      const arrivals = this.arrivals(),
        redraws = this.redraws();
      const opened = arrivals !== seen,
        redrawn = redraws !== drawn;
      seen = arrivals;
      drawn = redraws;
      if (!opened && !redrawn) return;
      untracked(() => {
        this.#regionIn.set(opened);
        if (opened)
          this.#later(REGION_IN_MS, () => {
            this.#regionIn.set(false);
          });
      });
    });
  }

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly mapStyle = `aspect-ratio:${String(MW)}/${String(MH)}`;
  protected readonly viewBox = `0 0 ${String(MW)} ${String(MH)}`;
  protected readonly text = computed(() => {
    const lang = this.lang(),
      v = this.scene(),
      tm = v.time,
      timeName = translate(lang, `t_${tm}`);
    const src = v.source,
      wxIcon = v.condition === 'sunny' && tm === 'night' ? 'moon' : WX_IC[v.condition];
    return {
      palette: PALETTE[tm],
      timeIcon: icon(TIME_IC[tm]),
      timeName,
      timeAria: translate(lang, 'timeBtn', timeName),
      pillClass: `w-wxpill is-${src}`,
      pillAria: translate(
        lang,
        'wxAria',
        translate(lang, `wx_${v.condition}`),
        v.tempC,
        translate(lang, 'wxStatus', translate(lang, `src_${src}`)),
      ),
      wxIcon: icon(wxIcon),
      temp: `${String(v.tempC)}°`,
      source: translate(lang, src === 'fallback' ? 'src_simulated' : `src_${src}`),
    };
  });

  /**
   * The learner's marker on the current checkpoint: its feet on the checkpoint's top face (a disc's face sits about
   * 5 px above its node, a podium's top tier about 14 px; companion-growth.js anchor()).
   */
  protected readonly marker = computed(() => {
    const v = this.scene(),
      i = v.current,
      from = this.markerFrom(),
      p = N[from ?? i] ?? [0, 0],
      lesson = this.lessons()[i];
    return {
      from,
      to: i,
      lift: lesson?.kind === 'podium' ? '14px' : '5px',
      style: `left:${percent(p[0], MW)};top:${percent(p[1], MH)}${lesson ? `;--lift:${lesson.kind === 'podium' ? '14px' : '5px'}` : ''}`,
      title: translate(this.lang(), 'markerLabel'),
      art: markerArt({
        stage: this.podiStage(),
        podi: v.podi,
        avatar: this.avatar(),
        gear: v.gear,
      }),
    };
  });
  /**
   * The marker as a one-item list keyed by the drawing: the prototype built a new marker on every redraw, so a change of
   * lift never animated and the marker's passing states (Podi's cheer) ended with the redraw. The same here.
   */
  protected readonly markers = computed(() => {
    const m = this.marker();
    return [{ ...m, key: `${String(this.redraws())} ${m.style}` }];
  });
  #walked: string | null = null;
  /** What the nameplates are placed around: a new drawing, language or marker re-solves them. */
  protected readonly plates = computed(() => [
    this.scene(),
    this.lang(),
    this.marker(),
    this.redraws(),
  ]);

  protected readonly reactions = computed(() => {
    const lang = this.lang();
    return this.scene().reactions.map((r) => ({
      ...r,
      style: `left:${percent(r.at[0], MW)};top:${percent(r.at[1], MH)}`,
      label: translate(lang, `react_${r.id}`),
    }));
  });

  /** A tapped reaction (book.js poke()): the drawn thing bounces, and a sign rises from it for a moment. */
  protected react(r: Reaction): void {
    const map = this.mapRef().nativeElement,
      g = map.querySelector(`[id="r-${r.id}"]`);
    if (!g) return;
    g.classList.remove('is-poked');
    g.getBoundingClientRect(); // restart the animation
    g.classList.add('is-poked');
    const kind = EMOTE[r.id],
      key = ++this.#emoteKey;
    this.#emotes.update((list) => [
      ...list,
      {
        key,
        cls: `w-emote is-${kind}`,
        left: percent(r.at[0], MW),
        top: percent(r.at[1], MH),
        icon: icon(EMOTE_ICON[kind]),
      },
    ]);
    this.#later(EMOTE_MS, () => {
      this.#emotes.update((list) => list.filter((e) => e.key !== key));
    });
    this.#podiNotice(map);
    clearTimeout(this.#poked.get(g));
    this.#poked.set(
      g,
      setTimeout(() => {
        g.classList.remove('is-poked');
        this.#poked.delete(g);
      }, POKED_MS),
    );
  }

  /** Podi notices what the learner tapped and cheers (book.js podiNotice()); not in calm mode. */
  #podiNotice(map: HTMLElement): void {
    const m = map.querySelector('.pod-marker');
    if (!m || this.still()) return;
    m.classList.remove('is-cheer');
    m.getBoundingClientRect(); // restart the animation
    m.classList.add('is-cheer');
    clearTimeout(this.#cheer);
    this.#cheer = setTimeout(() => {
      m.classList.remove('is-cheer');
    }, CHEER_MS);
  }

  #later(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      run();
    }, ms);
    this.#timers.add(timer);
  }
}
