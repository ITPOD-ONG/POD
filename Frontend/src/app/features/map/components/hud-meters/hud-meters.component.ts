import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PLANKS } from '../../../../core/domain/map/map-progress';
import { rd } from '../../art/draw-kit';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { translate } from '../../map.i18n';

type Meter = Readonly<{
  key: GainKey;
  classes: string;
  icon: string;
  fillStyle: string;
  num: number;
  of: number;
  label: string;
}>;

type GainKey = 'built' | 'xp';
/** A meter counting up to a gain: the number shown, and the "+N" over the XP meter. */
type Gain = Readonly<{ shown: number; plus: number | null }>;
const COUNT_MS = 900,
  GAIN_MS = 1500;
const SPARKS = [0, 1, 2] as const;

const pctStyle = (pct: number) => `width:${String(rd(Math.max(0, Math.min(100, pct))))}%`;

/**
 * The header's resource meters (ui/hud.js chipsHtml()): the bridge's planks built of the twelve, small beside the XP
 * total, which has today's progress toward the daily goal as its fill. The plank meter is the one place the bridge's
 * progress is shown since its card left the Learn tab (D-055). A real gain (book.js uiMotion() and gain()) counts the number
 * up, pops the meter, and for XP shows a small "+N" with sparks; it plays once the header can be seen (not under an
 * overlay), and not with reduced motion.
 */
@Component({
  selector: 'pod-hud-meters',
  imports: [ArtDirective],
  templateUrl: './hud-meters.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HudMetersComponent {
  readonly lang = input.required<AccountLocale>();
  /** Planks built on the bridge, of the twelve. */
  readonly planks = input.required<number>();
  readonly xp = input.required<number>();
  readonly today = input.required<number>();
  readonly goal = input.required<number>();
  /** An overlay covers the page: a gain waits until it closes. */
  readonly hidden = input(false);
  /** Calm mode or reduced motion: no gain animation. */
  readonly still = input(false);

  readonly #gain = signal<Readonly<Partial<Record<GainKey, Gain | undefined>>>>({});
  /** The values the learner last saw (book.js W.ui). */
  #seen: Readonly<Record<GainKey, number>> | null = null;
  readonly #frames = new Map<GainKey, number>();
  readonly #timers = new Map<GainKey, ReturnType<typeof setTimeout>>();
  protected readonly sparks = SPARKS;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const f of this.#frames.values()) cancelAnimationFrame(f);
      for (const t of this.#timers.values()) clearTimeout(t);
    });
    effect(() => {
      const now = { xp: this.xp(), built: this.planks() },
        hidden = this.hidden(),
        still = this.still();
      untracked(() => {
        const prev = this.#seen;
        if (prev && !hidden) {
          if (now.built > prev.built) this.#play('built', prev.built, now.built, still, false);
          if (now.xp > prev.xp) this.#play('xp', prev.xp, now.xp, still, true);
        }
        if (!hidden || !prev) this.#seen = now;
      });
    });
  }

  #play(key: GainKey, from: number, to: number, still: boolean, plus: boolean): void {
    if (still) return;
    cancelAnimationFrame(this.#frames.get(key) ?? 0);
    clearTimeout(this.#timers.get(key));
    const set = (g: Gain | undefined) => {
      this.#gain.update((all) => ({ ...all, [key]: g }));
    };
    const t0 = performance.now();
    set({ shown: from, plus: plus ? to - from : null });
    const tick = (now: number): void => {
      const k = Math.min(1, (now - t0) / COUNT_MS),
        e = 1 - Math.pow(1 - k, 3);
      this.#gain.update((all) => {
        const g = all[key];
        return g ? { ...all, [key]: { ...g, shown: Math.round(from + (to - from) * e) } } : all;
      });
      if (k < 1) this.#frames.set(key, requestAnimationFrame(tick));
    };
    this.#frames.set(key, requestAnimationFrame(tick));
    this.#timers.set(
      key,
      setTimeout(() => {
        set(undefined);
      }, GAIN_MS),
    );
  }

  protected readonly gain = this.#gain.asReadonly();

  protected readonly meters = computed((): readonly Meter[] => {
    const lang = this.lang(),
      built = this.planks(),
      goal = this.goal();
    const today = Math.min(this.today(), goal);
    return [
      {
        key: 'built',
        classes: 'chip chip-streak chip-bridge g-meter g-planks',
        icon: gameIcon('bridge', 'uic uic-bridge'),
        fillStyle: pctStyle((built / PLANKS) * 100),
        num: built,
        of: PLANKS,
        label: `${translate(lang, built >= PLANKS ? 'bridgeComplete' : 'bridgeTitle')} · ${translate(lang, 'planks', built, PLANKS)}`,
      },
      {
        key: 'xp',
        classes: 'chip chip-xp g-meter g-honey',
        icon: gameIcon('star', 'uic uic-xp'),
        fillStyle: pctStyle(goal ? (today / goal) * 100 : 0),
        num: this.xp(),
        of: 0,
        label: `${translate(lang, 'xpTotal', this.xp())} · ${translate(lang, 'goal')}: ${translate(lang, 'goalVal', today, goal)}`,
      },
    ];
  });
}
