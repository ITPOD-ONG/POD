import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import type { Locale } from '../../core/domain/locale';
import type { WorldId } from './art/world-art';
import { BrandLogoComponent } from './components/brand-logo/brand-logo.component';
import { DockComponent } from './components/dock/dock.component';
import { GoalCardComponent } from './components/goal-card/goal-card.component';
import { HelloCardComponent } from './components/hello-card/hello-card.component';
import { LabCardComponent, type LabAction } from './components/lab-card/lab-card.component';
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
import { BridgeCardComponent } from './components/progress-cards/bridge-card.component';
import { JourneyCardComponent } from './components/progress-cards/journey-card.component';
import { MapDocumentService } from './services/map-document.service';
import { MapJumpService } from './services/map-jump.service';
import { MapPlatesService } from './services/map-plates.service';
import { MapMotionService } from './services/map-motion.service';
import { MapSceneService, type MapSceneView } from './services/map-scene.service';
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
    BridgeCardComponent,
    JourneyCardComponent,
    DockComponent,
    GoalCardComponent,
    HelloCardComponent,
    HudMetersComponent,
    LabCardComponent,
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
  providers: [
    MapStore,
    MapDocumentService,
    MapMotionService,
    MapSceneService,
    MapJumpService,
    MapPlatesService,
  ],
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
  /** Counts the drawings that opened a region, for the map's arrival animation. */
  readonly #arrivals = signal(0);
  protected readonly arrivals = this.#arrivals.asReadonly();

  constructor() {
    effect(() => {
      if (this.view() === 'world')
        untracked(() => {
          this.motion.shown();
        });
    });
    // The Learn tab scrolls today's checkpoint into view on entry, after a tab change and after a preview (core.js
    // render()).
    effect(() => {
      this.store.scrollAsks();
      if (this.view() !== 'world' || this.store.tab() !== 'learn') return;
      untracked(() => {
        if (this.store.takeScroll()) this.#document.scrollToCurrent();
      });
    });
    // Each drawing of the world announces what it opened since the one before (book.js afterRender()).
    effect(() => {
      if (this.view() !== 'world') return;
      const announce = this.scene.view().announce;
      untracked(() => {
        this.#announce(announce);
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

  protected jump(): void {
    this.#document.jumpToCurrent();
  }

  protected pokePodi(): void {
    this.motion.change(() => {
      this.store.pokePodi();
    });
    this.#document.refocus('.w-poke');
  }

  /** The Design Lab's controls (book.js actions); each keeps focus on the pressed control. */
  protected labAct({ action, value }: LabAction): void {
    const store = this.store;
    this.motion.change(() => {
      switch (action) {
        case 'time':
          store.setTime(value);
          break;
        case 'wxmode':
          store.setWeatherMode(value);
          break;
        case 'wxcond':
          store.setCondition(value);
          break;
        case 'season':
          store.setSeason(value);
          break;
        case 'festive':
          store.setFestive(value);
          break;
        case 'city':
          store.setCity(value);
          break;
        case 'wxlive':
          store.toggleLiveWeather();
          break;
        case 'detail':
          store.setDetail(value);
          break;
        case 'stage':
          store.previewStage(value);
          break;
      }
    });
  }

  /**
   * Opened regions get a toast and the map settles in; the completed bridge says so. A real milestone (the bridge
   * completed by learning, not by a preview) plays the bridge cinematic instead, which arrives with its slice.
   */
  #announce(announce: MapSceneView['announce']): void {
    const store = this.store,
      major = announce.bridge && !store.takeQuietMilestone();
    const msgs = announce.opened
      .filter((id) => !(major && id === 'town'))
      .map((id) => store.t('regionOpened', store.t(`r_${id}`)));
    if (announce.bridge && !major) msgs.unshift(store.t('bridgeComplete'));
    if (msgs.length) store.showToast(msgs.join(' · '));
    if (announce.opened.length && !major && !store.reduced()) this.#arrivals.update((n) => n + 1);
  }

  protected allowMotion(): void {
    this.motion.change(() => {
      this.store.allowMotion();
    });
  }
}
