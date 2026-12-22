import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { gameCoreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy, translate, translateAny } from '../../map.i18n';
import { OUTFITS, type Outfit, type OverlayState } from '../../services/map-store.service';

export type PodiAction = Readonly<{ action: 'close' }> | Readonly<{ action: 'outfit'; v: Outfit }>;

type OutfitChoice = Readonly<{ key: Outfit; pressed: string; thumb: string; label: string }>;

/**
 * Podi's accessories (D-047): the sheet the Profile tab's "Edit Podi" opens, with what was the tab's wardrobe panel
 * (shared/core.js wardrobeHTML()): Podi in the form the learner has seen, and the accessory choices. The dragon wears
 * no outfit yet, so a choice changes only which one is pressed, as before. The sheet is not drawn again after a
 * choice, so the pressed button keeps the focus. Escape and the Tab key are the lesson overlay's (the dialog they
 * share).
 */
@Component({
  selector: 'pod-podi-overlay',
  imports: [ArtDirective],
  templateUrl: './podi-overlay.component.html',
  host: { style: 'display: contents', '(click)': 'onClick($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PodiOverlayComponent {
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<OverlayState | null>();
  /** The form of Podi the learner has seen. */
  readonly podiStage = input.required<number>();
  readonly outfit = input.required<Outfit>();
  readonly act = output<PodiAction>();

  protected readonly t = (key: Parameters<typeof translate>[1]) => translate(this.lang(), key);
  protected readonly closeIcon = gameCoreIcon('x');
  protected readonly badge = icon('shirt');

  /** The sheet's drawing, as a one-item list keyed by its count. */
  protected readonly draws = computed(() => {
    const st = this.state();
    return st?.overlay.type === 'podi' ? [{ draw: st.draw, enter: st.enter }] : [];
  });

  /** The name of Podi's form (Egg … Winged dragon), above the title. */
  protected readonly stageName = computed(() =>
    translateAny(this.lang(), `ds_${String(this.podiStage())}`),
  );
  protected readonly podi = computed(() =>
    renderDragon({
      stage: this.podiStage(),
      anim: 'wave',
      size: 132,
      label: mapCopy[this.lang()].podiName,
    }),
  );
  protected readonly outfits = computed((): readonly OutfitChoice[] => {
    const copy = mapCopy[this.lang()],
      stage = this.podiStage(),
      chosen = this.outfit();
    return OUTFITS.map((key) => ({
      key,
      pressed: String(chosen === key),
      thumb: renderDragon({ stage, anim: 'still', size: 52 }),
      label: copy[`acc_${key}`],
    }));
  });

  /** A press on the backdrop closes the sheet (Escape does the same from the keyboard). */
  protected onClick(e: MouseEvent): void {
    if (e.target instanceof Element && e.target.classList.contains('pod-backdrop'))
      this.act.emit({ action: 'close' });
  }
}
