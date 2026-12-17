import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import type { Locale } from '../../core/domain/locale';
import type { WorldId } from './art/world-art';
import { BrandLogoComponent } from './components/brand-logo/brand-logo.component';
import { DockComponent } from './components/dock/dock.component';
import { GoalCardComponent } from './components/goal-card/goal-card.component';
import { HudMetersComponent } from './components/hud-meters/hud-meters.component';
import { LangToggleComponent } from './components/lang-toggle/lang-toggle.component';
import { LearnTabComponent } from './components/learn-tab/learn-tab.component';
import { OppsTabComponent } from './components/opps-tab/opps-tab.component';
import { PracticeTabComponent } from './components/practice-tab/practice-tab.component';
import { ProfileTabComponent } from './components/profile-tab/profile-tab.component';
import { SoundButtonComponent } from './components/sound-button/sound-button.component';
import { WorldBarComponent } from './components/world-bar/world-bar.component';
import { WorldsScreenComponent } from './components/worlds-screen/worlds-screen.component';
import { mapCopy } from './map.i18n';
import { MapDocumentService } from './services/map-document.service';
import { MapMotionService } from './services/map-motion.service';
import { MapSceneService } from './services/map-scene.service';
import { MapStore, type MapTab, type Outfit } from './services/map-store.service';

/**
 * The page's own status text while the lessons load or when they cannot be loaded (the prototype had its lessons
 * built in). The retry wording is the lesson page's.
 */
const STATUS = {
  hu: {
    loading: 'A térkép betöltése…',
    failed: 'A térkép nem tölthető be.',
    retry: 'Próbáld újra',
  },
  ro: {
    loading: 'Se încarcă harta…',
    failed: 'Harta nu a putut fi încărcată.',
    retry: 'Încearcă din nou',
  },
} as const satisfies Record<Locale, Record<string, string>>;

type MapView = 'loading' | 'failed' | 'worlds' | 'world';

/**
 * The learning map at /map: the Design Lab's Living Picture-Book world (prototype/index.html), ported. The page
 * holds the visit's state and its document effects and wires the presentational parts to them. Its stylesheet is
 * the prototype's own, linked while the page is open (MapDocumentService), so the page itself is unencapsulated
 * and adds no box of its own.
 */
@Component({
  selector: 'pod-map-page',
  imports: [
    BrandLogoComponent,
    DockComponent,
    GoalCardComponent,
    HudMetersComponent,
    LangToggleComponent,
    LearnTabComponent,
    OppsTabComponent,
    PracticeTabComponent,
    ProfileTabComponent,
    SoundButtonComponent,
    WorldBarComponent,
    WorldsScreenComponent,
  ],
  templateUrl: './map-page.component.html',
  styleUrl: './map-page.component.css',
  encapsulation: ViewEncapsulation.None,
  providers: [MapStore, MapDocumentService, MapMotionService, MapSceneService],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapPageComponent {
  protected readonly store = inject(MapStore);
  readonly #document = inject(MapDocumentService);
  protected readonly motion = inject(MapMotionService);
  protected readonly scene = inject(MapSceneService);

  protected readonly view = computed((): MapView => {
    if (!this.#document.stylesReady()) return 'loading';
    const load = this.store.load();
    return load === 'ready' ? this.store.screen() : load;
  });
  protected readonly status = computed(() => STATUS[this.store.lang()]);
  protected readonly copy = computed(() => mapCopy[this.store.lang()]);
  protected readonly progress = this.store.progress;
  protected readonly toastOn = computed(() => this.store.toast()?.on ?? false);
  protected readonly toastText = computed(() => this.store.toast()?.text ?? '');

  constructor() {
    effect(() => {
      if (this.view() === 'world')
        untracked(() => {
          this.motion.shown();
        });
    });
  }

  protected chooseLang(lang: Locale): void {
    this.motion.change(() => {
      if (this.store.setLang(lang)) this.#document.announceLang(lang);
    });
  }

  protected selectTab(tab: MapTab): void {
    this.motion.change(() => {
      this.store.setTab(tab);
    });
    this.#document.scrollToTop();
    this.#document.focusMain();
  }

  protected showWorlds(): void {
    this.motion.change(() => {
      this.store.showWorlds();
    });
    this.#document.scrollToTop();
    this.#document.refocus('.w-worlds-h');
  }

  protected enter(id: WorldId): void {
    this.motion.change(() => {
      if (this.store.enterWorld(id)) this.#document.refocus('#worlds-open');
    });
  }

  protected chooseOutfit(outfit: Outfit): void {
    this.motion.change(() => {
      this.store.setOutfit(outfit);
    });
  }

  protected toggleCalm(): void {
    this.motion.change(() => {
      this.store.toggleCalm();
    });
  }

  protected cycleTime(): void {
    this.motion.change(() => {
      this.store.cycleTime();
    });
    this.#document.refocus('#time-btn');
  }

  protected allowMotion(): void {
    this.motion.change(() => {
      this.store.allowMotion();
    });
  }
}
