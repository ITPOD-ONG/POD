import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import type { PodiContext } from '../../../../core/domain/map/life';
import { nth } from '../../../../core/domain/map/geometry';
import { MOVE, nextIn } from '../../../../core/domain/map/podi-growth';
import type { Phase } from '../../../../core/domain/map/weather';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { podiCue, podiMood } from '../../art/companion';
import { gameCoreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { icon, TIME_IC } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy, translate } from '../../map.i18n';
import type { OverlayState } from '../../services/map-store.service';

/** Close (the button, the backdrop, Escape), a press on Podi, or "Start the lesson". */
export type HelloAction = Readonly<{ action: 'close' | 'poke' | 'start' }>;

/** Podi's growth stages by name. */
const STAGE_NAMES = ['ds_0', 'ds_1', 'ds_2', 'ds_3', 'ds_4', 'ds_5'] as const;

/** Podi's animations, one per press in turn. */
const POKE_ANIMS = ['wave', 'nod', 'celebrate', 'point'] as const;

/**
 * Podi's greeting (D-054): a pop-up shown on the day's first entry, with what was the card above the map (book.js
 * helloCard()): Podi, who answers a press with the next animation and wears the sign of what the living world is
 * doing to them; the learner's character dressed for the weather; Podi's line and how far Podi is from growing.
 * "Start the lesson" leads to the next thing on the map and is left out once all is done. The close button, a press
 * on the backdrop and Escape close it. It is not drawn again after a press on Podi, so Podi keeps the focus. Escape
 * and the Tab key are the lesson overlay's (the dialog they share).
 */
@Component({
  selector: 'pod-hello-overlay',
  imports: [ArtDirective],
  templateUrl: './hello-overlay.component.html',
  host: { style: 'display: contents', '(click)': 'onClick($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelloOverlayComponent {
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<OverlayState | null>();
  readonly time = input.required<Phase>();
  /** Podi's companion behaviour for the time, season and weather. */
  readonly podi = input.required<PodiContext>();
  /** The form of Podi the learner has seen, 0–5. */
  readonly podiStage = input.required<number>();
  /** Checkpoints cleared, the level test included. */
  readonly cleared = input.required<number>();
  readonly pokes = input.required<number>();
  readonly avatar = input.required<AvatarConfig>();
  /** The characters' weather gear. */
  readonly gear = input.required<string>();
  readonly name = input.required<string>();
  /** Podi's line: home, the next lesson, or all done. */
  readonly line = input.required<string>();
  /** There is a next lesson on the map for "Start the lesson" to open. */
  readonly canStart = input.required<boolean>();
  readonly act = output<HelloAction>();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
  protected readonly closeIcon = gameCoreIcon('x');

  /** The pop-up's drawing, as a one-item list keyed by its count. */
  protected readonly draws = computed(() => {
    const st = this.state();
    return st?.overlay.type === 'hello' ? [{ draw: st.draw, enter: st.enter }] : [];
  });
  protected readonly view = computed(() => {
    const lang = this.lang(),
      k = this.podi(),
      pokes = this.pokes(),
      stage = this.podiStage(),
      left = nextIn(stage, this.cleared());
    const anim = POKE_ANIMS[pokes % POKE_ANIMS.length] ?? 'wave';
    return {
      podiClass: `w-pctx pc-${k}`,
      podi:
        renderDragon({ stage, anim, mood: pokes ? 'happy' : (podiMood(k) ?? 'idle'), size: 96 }) +
        podiCue(k),
      avatar: renderAvatar(this.avatar(), {
        size: 58,
        anim: pokes % 2 ? 'wave' : 'idle',
        weather: this.gear(),
      }),
      timeIcon: icon(TIME_IC[this.time()], 'w-kic'),
      hello: translate(lang, 'helloName', this.name()),
      pips: MOVE.map((_, i) => (i < stage ? 'is-past' : i === stage ? 'is-now' : '')),
      grow: `${translate(lang, 'growLine', translate(lang, nth(STAGE_NAMES, stage)))} · ${
        left
          ? translate(lang, left === 1 ? 'growNext1' : 'growNext', left)
          : translate(lang, 'growFinal')
      }`,
    };
  });

  /** A press on the backdrop closes the pop-up (Escape does the same from the keyboard). */
  protected onClick(e: MouseEvent): void {
    if (e.target instanceof Element && e.target.classList.contains('pod-backdrop'))
      this.act.emit({ action: 'close' });
  }
}
