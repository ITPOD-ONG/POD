import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { gameIcon } from '../../art/game-icons';
import { ArtDirective } from '../../directives/art.directive';
import { profileCopy } from '../../profile.i18n';
import type { SoundState } from '../../services/map-audio.service';

const LABEL = { on: 'gearOn', muted: 'gearMuted', off: 'gearOff' } as const;

/**
 * The settings gear in the header and side rail, with a badge for the sound state (features/audio-settings.js). It
 * opens every setting (D-047), so it is named Settings, with the state of the sound.
 */
@Component({
  selector: 'pod-sound-button',
  imports: [ArtDirective],
  templateUrl: './sound-button.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoundButtonComponent {
  readonly lang = input.required<AccountLocale>();
  readonly state = input.required<SoundState>();
  readonly buttonId = input.required<string>();
  /** The press, which the page reads (a returning learner's first press on the icon only resumes the sound). */
  readonly open = output<MouseEvent>();

  protected readonly classes = computed(() => `w-soundbtn g-gear is-${this.state()}`);
  protected readonly label = computed(() => profileCopy[this.lang()][LABEL[this.state()]]);
  protected readonly gear = gameIcon('gear', 'g-gear-ic');
  protected readonly badge = computed(() => gameIcon(this.state() === 'on' ? 'sound' : 'soundOff'));
}
