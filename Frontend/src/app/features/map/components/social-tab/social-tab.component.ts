import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { render as renderAvatar, type AvatarConfig } from '../../art/avatar';
import { render as renderDragon } from '../../art/dragon';
import { gameIcon } from '../../art/game-icons';
import { socialIcon } from '../../art/social-icons';
import { ArtDirective } from '../../directives/art.directive';
import { mapCopy } from '../../map.i18n';
import {
  RANKING_EXAMPLE,
  RANKING_PERIODS,
  SOCIAL_SECTIONS,
  socialCopy,
  type RankingPeriod,
  type SocialSection,
} from './social.i18n';

const SECTION_ICON: Readonly<Record<Exclude<SocialSection, 'profile'>, string>> = {
  chat: gameIcon('dialog'),
  ranking: gameIcon('trophy'),
  teams: socialIcon('team'),
  class: socialIcon('school'),
};

/** A team has five places (the owner's instruction): the learner's own, and four more. */
const TEAM_FREE_PLACES = [1, 2, 3, 4] as const;

/**
 * The Social tab (D-068), the former Profile tab: a bar of five sections under the header, and the chosen section
 * under it. Profile is the first, open on arrival, and is what the Profile tab was (the page passes it in).
 * The other four (the chat with Podi, the leaderboard, the teams, the classroom) are not built yet: each is a
 * "coming soon" preview that says so, with unavailable buttons. The leaderboard's names and numbers are examples,
 * labelled; only its period switch works, between the two examples.
 */
@Component({
  selector: 'pod-social-tab',
  imports: [ArtDirective],
  templateUrl: './social-tab.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SocialTabComponent {
  readonly lang = input.required<AccountLocale>();
  readonly avatar = input.required<AvatarConfig>();
  readonly name = input.required<string>();
  readonly podiStage = input.required<number>();

  /** The section shown. Not kept: every arrival on the tab starts on Profile. */
  protected readonly section = signal<SocialSection>('profile');
  protected readonly period = signal<RankingPeriod>('week');
  protected readonly periods = RANKING_PERIODS;
  protected readonly freePlaces = TEAM_FREE_PLACES;

  protected readonly copy = computed(() => socialCopy[this.lang()]);
  protected readonly soon = computed(() => mapCopy[this.lang()].soon);
  protected readonly face = computed(() =>
    renderAvatar(this.avatar(), { size: 34, bust: true, anim: 'still' }),
  );
  protected readonly podi = computed(() => {
    const stage = this.podiStage();
    return renderDragon({ stage, size: stage <= 2 ? 26 : 36, tight: stage <= 2, anim: 'still' });
  });
  protected readonly items = computed(() => {
    const copy = this.copy(),
      section = this.section();
    return SOCIAL_SECTIONS.map((key) => ({
      key,
      label: copy.section[key],
      on: section === key,
      art: key === 'profile' ? this.face() : SECTION_ICON[key],
    }));
  });
  /** The preview's large icon; Profile has none. */
  protected readonly hero = computed(() => {
    const section = this.section();
    return section === 'profile' ? '' : SECTION_ICON[section];
  });
  protected readonly ranking = computed(() => {
    const example = RANKING_EXAMPLE[this.period()],
      names = this.copy().rankNames;
    return {
      top: example.top.map((xp, i) => ({ place: i + 1, name: names[i] ?? '', xp })),
      place: example.place,
      xp: example.xp,
    };
  });

  protected readonly lock = gameIcon('lock');
  protected readonly voice = socialIcon('mic');
  protected readonly send = gameIcon('next');
  protected readonly trophy = gameIcon('trophy');
  protected readonly dialog = gameIcon('dialog');
  protected readonly book = gameIcon('book');
  protected readonly goal = gameIcon('goal');
}
