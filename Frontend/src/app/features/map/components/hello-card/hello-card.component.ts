import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import type { PodiContext } from '../../../../core/domain/map/life';
import { nth } from '../../../../core/domain/map/geometry';
import { MOVE, nextIn } from '../../../../core/domain/map/podi-growth';
import type { Phase } from '../../../../core/domain/map/weather';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { podiCue, podiMood } from '../../art/companion';
import { render as renderDragon } from '../../art/dragon';
import { icon, TIME_IC } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy, translate } from '../../map.i18n';

/** Podi's growth stages by name. */
const STAGE_NAMES = ['ds_0', 'ds_1', 'ds_2', 'ds_3', 'ds_4', 'ds_5'] as const;

/** Podi's animations, one per press in turn. */
const POKE_ANIMS = ['wave', 'nod', 'celebrate', 'point'] as const;

/**
 * Podi's greeting above the map (book.js helloCard()): Podi, who answers a press with the next animation and shows
 * what the living world is doing to them; the learner's character dressed for the weather; Podi's line and how far
 * Podi is from growing.
 */
@Component({
  selector: 'pod-hello-card',
  imports: [ArtDirective],
  templateUrl: './hello-card.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelloCardComponent {
  readonly lang = input.required<AccountLocale>();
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
  readonly poke = output();
  /** "Edit character": the avatar studio opens. */
  readonly studio = output();

  protected readonly copy = computed(() => mapCopy[this.lang()]);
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
        renderDragon({ stage, anim, mood: pokes ? 'happy' : (podiMood(k) ?? 'idle'), size: 76 }) +
        podiCue(k),
      avatar: renderAvatar(this.avatar(), {
        size: 46,
        anim: pokes % 2 ? 'wave' : 'idle',
        weather: this.gear(),
      }),
      timeIcon: icon(TIME_IC[this.time()], 'w-kic'),
      hello: translate(lang, 'helloName', this.name()),
      // The autumn and spring lines (leaf, bloom) are the owner's wording; the prototype showed the key itself.
      context: k === 'idle' ? null : translate(lang, `podi_${k}`),
      pips: MOVE.map((_, i) => (i < stage ? 'is-past' : i === stage ? 'is-now' : '')),
      grow: `${translate(lang, 'growLine', translate(lang, nth(STAGE_NAMES, stage)))} · ${
        left
          ? translate(lang, left === 1 ? 'growNext1' : 'growNext', left)
          : translate(lang, 'growFinal')
      }`,
      shirt: icon('shirt'),
    };
  });
}
