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
import { labelText } from '../../../../core/domain/content-label';
import type { AccountLocale } from '../../../../core/domain/locale';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import type { Phase } from '../../../../core/domain/map/weather';
import { STONE_LIFT } from '../../../../core/domain/map/path-map';
import { MW } from '../../../../core/domain/map/world-map';
import type { AvatarConfig } from '../../art/avatar';
import { rd } from '../../art/draw-kit';
import { icon, TIME_IC, WX_IC, type IconKey } from '../../art/icons';
import { markerArt } from '../../art/marker';
import { chestArt } from '../../art/treasure-art';
import {
  spotAt,
  treasureById,
  visibleTreasures,
  type Treasure,
} from '../../../../core/domain/map/treasures';
import type { MapCamera, PathView } from '../../services/map-store.service';
import { MAP_WORLD } from '../../services/map-world';
import { ArtDirective } from '../../directives/art.directive';
import { MapIdleDirective } from '../../directives/map-idle.directive';
import { NameplatesDirective } from '../../directives/nameplates.directive';
import { MapAudioService } from '../../services/map-audio.service';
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
const EVOLVED_MS = 1700;
/** The chest's short anticipation wobble before it opens (book.js spot()). */
const ANTICIPATE_MS = 260;
const RETURN_MS = 1400;

/** A chest's idle-animation offset, different per chest (book.js: -(id length × 1.9 mod 7) s). */
const chestDelay = (id: string): string =>
  `${String(-Number(((id.length * 1.9) % 7).toFixed(1)))}s`;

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
  readonly lang = input.required<AccountLocale>();
  readonly scene = input.required<MapSceneView>();
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly progress = input.required<MapProgress>();
  /** The form of Podi the learner has seen, 0–5. */
  readonly podiStage = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  /** The lesson the marker walks from in this drawing (after a lesson is finished), else null. */
  readonly markerFrom = input<number | null>(null);
  /** The walk waits for Podi's evolution. */
  readonly holdWalk = input(false);
  /** Podi has just evolved (the marker shows the new form arriving). */
  readonly evolved = input(false);
  /** Calm mode or reduced motion: Podi does not cheer at a reaction. */
  readonly still = input.required<boolean>();
  /** Counts the changes that redrew the world (the nameplates are solved afresh after each). */
  readonly redraws = input(0);
  /** Counts the drawings that opened a region; each new one plays the map's arrival animation. */
  readonly arrivals = input(0);
  /** The Design Lab is on (an internal tool): the time button and the weather pill are shown. */
  readonly lab = input(false);
  /** The time button: show the next time of day. */
  readonly cycleTime = output();
  /** A checkpoint was pressed. */
  readonly openLesson = output<string>();
  /** Treasures found (the page's), the chest opening in this drawing, and the camera. */
  readonly found = input<ReadonlySet<string>>(new Set());
  readonly opening = input<string | null>(null);
  readonly camera = input<MapCamera | null>(null);
  /** A chest was pressed (after its wobble): its treasure's sheet opens; `focus` is the chest's id. */
  readonly openSpot = output<Readonly<{ id: string; focus: string }>>();
  /** The learning path as this drawing shows it (the chapters' stones); null on the classic map. */
  readonly path = input<PathView | null>(null);
  /** A stone was pressed: its lesson's sheet opens. */
  readonly openStep = output<string>();

  /** The visit's world space: everything on the map is placed in it. */
  protected readonly ws = inject(MAP_WORLD);

  private readonly mapRef = viewChild.required<ElementRef<HTMLElement>>('map');
  readonly #emotes = signal<readonly Emote[]>([]);
  readonly #regionIn = signal(false);
  /** The page's sound (absent in a test of the card alone). */
  readonly #audio = inject(MapAudioService, { optional: true });
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  readonly #poked = new Map<Element, ReturnType<typeof setTimeout>>();
  #cheer: ReturnType<typeof setTimeout> | undefined;
  #emoteKey = 0;
  protected readonly emotes = this.#emotes.asReadonly();
  protected readonly regionIn = this.#regionIn.asReadonly();

  constructor() {
    // The drawing after a finished lesson draws the marker on it, then it travels to the next one (unless Podi
    // evolves first: then only its feet go onto the next lesson's face, and the travel follows the evolution).
    // The drawing after an evolution shows the new form arriving.
    const walk = inject(MapWalkService, { optional: true });
    afterRenderEffect({
      write: () => {
        const [m] = this.markers();
        if (!m || m.key === this.#walked) return;
        this.#walked = m.key;
        const el = this.mapRef().nativeElement.querySelector<HTMLElement>('.pod-marker');
        if (!el) return;
        const still = untracked(this.still),
          path = untracked(this.path);
        // A lesson of the path was just finished (or its chapter started): walk on to the next stone, along the road
        // (lesson-steps.js afterRender()). The walk takes it, so the next drawing shows the learner arrived.
        if (m.stepWalk) {
          path?.takeStepWalk();
          walk?.walkOn(el, STONE_LIFT, this.ws.curve(m.stepWalk[0], m.stepWalk[1]), still);
          return;
        }
        if (m.from === null) return;
        if (m.held) el.style.setProperty('--lift', m.lift);
        else
          walk?.travel(
            el,
            m.from,
            m.to,
            m.lift,
            {
              stage: untracked(this.podiStage),
              allDone: untracked(this.allDone),
              reduced: still,
            },
            path?.via(m.from, m.to),
          );
      },
    });
    // The new form arrives after the nameplates are placed (book.js afterRender(): is-evolved comes last).
    let shown: string | null = null;
    afterRenderEffect({
      read: () => {
        const [m] = this.markers();
        if (!m || m.key === shown) return;
        shown = m.key;
        if (!m.evolved || untracked(this.still)) return;
        const el = this.mapRef().nativeElement.querySelector<HTMLElement>('.pod-marker');
        if (!el) return;
        el.classList.add('is-evolved');
        this.#later(EVOLVED_MS, () => {
          el.classList.remove('is-evolved');
        });
      },
    });
    inject(DestroyRef).onDestroy(() => {
      for (const timer of this.#timers) clearTimeout(timer);
      for (const timer of this.#poked.values()) clearTimeout(timer);
      clearTimeout(this.#cheer);
    });
    // A camera that leaned towards a chest eases back once the overlay closes (book.js afterClose(): the redrawn map is
    // laid out at rest, its nameplates are placed, and then it takes the chest pose and eases back from it).
    let peeking = false,
      easing = false;
    afterRenderEffect({
      write: () => {
        const peek = !!this.camera()?.peek;
        easing = peeking && !peek;
        peeking = peek;
        if (!easing) return;
        // At rest at once, before the nameplates are measured (the prototype's map was a new element).
        const map = this.mapRef().nativeElement;
        map.style.transition = 'none';
        map.getBoundingClientRect();
      },
      read: () => {
        this.camera();
        if (!easing) return;
        easing = false;
        const map = this.mapRef().nativeElement;
        map.classList.add('is-peek');
        map.getBoundingClientRect(); // the pose applies before the transition comes back
        map.style.transition = '';
        map.classList.add('is-returning');
        map.classList.remove('is-peek');
        this.#later(RETURN_MS, () => {
          map.classList.remove('is-returning');
        });
      },
    });
    // After the cinematic the camera returns from its zoom (bridge-cinematic.js endCine()).
    let zoomed = false;
    effect(() => {
      const zoom = !!this.camera()?.zoom,
        was = zoomed;
      zoomed = zoom;
      if (!was || zoom) return;
      untracked(() => {
        const map = this.mapRef().nativeElement;
        map.classList.add('is-returning');
        this.#later(RETURN_MS, () => {
          map.classList.remove('is-returning');
        });
      });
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
        if (redrawn) this.#clearPassing();
        this.#regionIn.set(opened);
        if (opened)
          this.#later(REGION_IN_MS, () => {
            this.#regionIn.set(false);
          });
      });
    });
  }

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly mapStyle = `aspect-ratio:${String(MW)}/${String(this.ws.WH)}`;
  protected readonly viewBox = `0 0 ${String(MW)} ${String(this.ws.WH)}`;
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
   * 5 px above its node, a podium's top tier about 14 px; companion-growth.js anchor()). On the learning path the
   * learner stands on the current lesson's stone (3 px), or where a walk sets off from.
   */
  protected readonly marker = computed(() => {
    const v = this.scene(),
      i = v.current,
      from = this.markerFrom(),
      path = this.path(),
      p = path?.start ?? this.ws.N[from ?? i] ?? [0, 0],
      lesson = this.lessons()[i],
      lift = path?.onStone ? STONE_LIFT : lesson?.kind === 'podium' ? '14px' : '5px';
    return {
      from,
      to: i,
      held: this.holdWalk(),
      evolved: this.evolved(),
      stepWalk: path?.stepWalk ?? null,
      lift,
      style: `left:${percent(p[0], MW)};top:${percent(p[1], this.ws.WH)}${lesson ? `;--lift:${lift}` : ''}`,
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
    this.path(),
  ]);
  /** Where the learner will stand when it is a stone of the path (the nameplates keep clear of it). */
  protected readonly plateDest = computed(() => this.path()?.dest ?? null);

  protected readonly reactions = computed(() => {
    const lang = this.lang();
    return this.scene().reactions.map((r) => ({
      ...r,
      style: this.ws.pct(r.at),
      label: translate(lang, `react_${r.id}`),
    }));
  });

  /** A tapped reaction (book.js react, poke()): a chirp, the drawn thing bounces, and a sign rises from it a moment. */
  protected react(r: Reaction): void {
    this.#audio?.sfx('sfx.react');
    const map = this.mapRef().nativeElement;
    if (!this.#poke(`r-${r.id}`)) return;
    const kind = EMOTE[r.id],
      key = ++this.#emoteKey,
      at = this.ws.at(r.at);
    this.#emotes.update((list) => [
      ...list,
      {
        key,
        cls: `w-emote is-${kind}`,
        left: percent(at[0], MW),
        top: percent(at[1], this.ws.WH),
        icon: icon(EMOTE_ICON[kind]),
      },
    ]);
    this.#later(EMOTE_MS, () => {
      this.#emotes.update((list) => list.filter((e) => e.key !== key));
    });
    this.#podiNotice(map);
  }

  /** The chests on the map (features/treasure.js buttonsHTML()): the next unfound one per open region, and keepsakes. */
  protected readonly chests = computed(() => {
    const lang = this.lang(),
      found = this.found(),
      opening = this.opening();
    return visibleTreasures(this.scene().regions, found).map((t: Treasure) => {
      const f = found.has(t.id),
        open = f && opening === t.id;
      const cls = `w-spot${f ? ' is-found' : ''}${open ? ' is-opening' : ''}${t.wet ? ' is-wet' : ''}`,
        [bx, by] = spotAt(t, this.ws);
      return {
        id: t.id,
        domId: `spot-${t.id}`,
        cls,
        // A chest whose state changes is drawn afresh, as the prototype drew it.
        track: `${t.id} ${cls}`,
        style: `--d:${chestDelay(t.id)};left:${percent(bx, MW)};top:${percent(by, this.ws.WH)}`,
        label: f
          ? translate(lang, 'foundLbl', labelText(t.title, lang))
          : translate(lang, 'hidden'),
        art: chestArt(f ? t.kind : null, open, !!t.wet),
      };
    });
  });

  /** Every lesson is done. */
  protected readonly allDone = computed(() => {
    const status = this.progress().status;
    return this.lessons().every((l) => status[l.key] === 'done');
  });

  /** The map style: its aspect, and where the camera leans (a discovered chest). */
  protected readonly mapStyles = computed(() => {
    const c = this.camera();
    // The prototype set the camera with style.setProperty, after which the browser writes the style out in full.
    return c
      ? `aspect-ratio: ${String(MW)} / ${String(this.ws.WH)}; --zx: ${c.zx}; --zy: ${c.zy};`
      : this.mapStyle;
  });

  /**
   * A chest pressed (book.js spot()): a discovery sounds at the tap (a found chest only taps), an unfound chest first
   * wobbles a moment (not in calm mode); then the landmark it belongs to bounces, Podi cheers and the treasure's sheet
   * opens.
   */
  protected spot(id: string, el: HTMLElement): void {
    if (this.found().has(id) || this.still()) {
      this.#spotNow(id, el);
      return;
    }
    if (el.classList.contains('is-anticipate')) return;
    this.#spotSound(id);
    el.classList.add('is-anticipate');
    this.#later(ANTICIPATE_MS, () => {
      el.classList.remove('is-anticipate');
      this.#spotNow(id, el, true);
    });
  }

  #spotSound(id: string): void {
    this.#audio?.sfx(this.found().has(id) ? 'sfx.ui.tap' : 'sfx.discovery');
  }

  #spotNow(id: string, el: HTMLElement, heard = false): void {
    if (!heard) this.#spotSound(id);
    if (!treasureById(id)) return;
    this.#poke(`b-${id}`);
    this.#podiNotice(this.mapRef().nativeElement);
    this.openSpot.emit({ id, focus: el.id });
  }

  /** The drawn thing bounces (book.js poke()). Returns whether it is on the map. */
  #poke(id: string): boolean {
    const g = this.mapRef().nativeElement.querySelector(`[id="${id}"]`);
    if (!g) return false;
    g.classList.remove('is-poked');
    g.getBoundingClientRect(); // restart the animation
    g.classList.add('is-poked');
    clearTimeout(this.#poked.get(g));
    this.#poked.set(
      g,
      setTimeout(() => {
        g.classList.remove('is-poked');
        this.#poked.delete(g);
      }, POKED_MS),
    );
    return true;
  }

  /** A redraw ends what a tap left on the map (signs, bounces), as the prototype's rebuilt map did. */
  #clearPassing(): void {
    this.#emotes.set([]);
    for (const [g, timer] of this.#poked) {
      clearTimeout(timer);
      g.classList.remove('is-poked');
    }
    this.#poked.clear();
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
