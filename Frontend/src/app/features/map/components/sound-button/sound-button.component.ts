import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Locale } from '../../../../core/domain/locale';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';
import type { SoundState } from '../../services/map-store.service';

const LABEL = { on: 'audioBtnOn', muted: 'audioBtnMuted', off: 'audioBtnOff' } as const;

/** The settings gear in the header and side rail, with a badge for the sound state (features/audio-settings.js). */
@Component({
  selector: 'pod-sound-button',
  imports: [ArtDirective],
  templateUrl: './sound-button.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoundButtonComponent {
  readonly lang = input.required<Locale>();
  readonly state = input.required<SoundState>();
  readonly buttonId = input.required<string>();
  readonly open = output();

  protected readonly classes = computed(() => `w-soundbtn g-gear is-${this.state()}`);
  protected readonly label = computed(() => mapCopy[this.lang()][LABEL[this.state()]]);
  protected readonly gear = gameIcon('gear', 'g-gear-ic');
  protected readonly badge = computed(() => gameIcon(this.state() === 'on' ? 'sound' : 'soundOff'));
}
