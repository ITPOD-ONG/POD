import {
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
import type { Phase } from '../../../../core/domain/map/weather';
import { MH, MW } from '../../../../core/domain/map/world-map';
import { rd } from '../../art/draw-kit';
import { icon, TIME_IC, WX_IC, type IconKey } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { MapIdleDirective } from '../../directives/map-idle.directive';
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

const percent = (v: number, of: number): string => `${String(rd((v / of) * 100))}%`;

type Emote = Readonly<{ key: number; cls: string; left: string; top: string; icon: string }>;

/**
 * The map card of the Learn tab (book.js render() and weatherPill()): the time-of-day button, the weather pill and the
 * map picture with its light and weather layers, and the map's tappable reactions: the tapped thing squashes, bounces
 * and shows a little sign, never blocking anything. The checkpoints, the marker and the treasure chests arrive with
 * their slices.
 */
@Component({
  selector: 'pod-map-card',
  imports: [ArtDirective, MapIdleDirective],
  templateUrl: './map-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapCardComponent {
  readonly lang = input.required<Locale>();
  readonly scene = input.required<MapSceneView>();
  /** Counts the drawings that opened a region; each new one plays the map's arrival animation. */
  readonly arrivals = input(0);
  /** The time button: show the next time of day. */
  readonly cycleTime = output();

  private readonly mapRef = viewChild.required<ElementRef<HTMLElement>>('map');
  readonly #emotes = signal<readonly Emote[]>([]);
  readonly #regionIn = signal(false);
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  readonly #poked = new Map<Element, ReturnType<typeof setTimeout>>();
  #emoteKey = 0;
  protected readonly emotes = this.#emotes.asReadonly();
  protected readonly regionIn = this.#regionIn.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const timer of this.#timers) clearTimeout(timer);
      for (const timer of this.#poked.values()) clearTimeout(timer);
    });
    let seen = this.arrivals();
    effect(() => {
      const arrivals = this.arrivals();
      if (arrivals === seen) return;
      seen = arrivals;
      untracked(() => {
        this.#regionIn.set(true);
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
    clearTimeout(this.#poked.get(g));
    this.#poked.set(
      g,
      setTimeout(() => {
        g.classList.remove('is-poked');
        this.#poked.delete(g);
      }, POKED_MS),
    );
  }

  #later(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      run();
    }, ms);
    this.#timers.add(timer);
  }
}
