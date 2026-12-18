import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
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
import {
  LessonOverlayComponent,
  type OverlayAction,
} from './components/lesson-overlay/lesson-overlay.component';
import {
  StudioOverlayComponent,
  type StudioAction,
} from './components/studio-overlay/studio-overlay.component';
import { OppsTabComponent } from './components/opps-tab/opps-tab.component';
import { PracticeTabComponent } from './components/practice-tab/practice-tab.component';
import { ProfileTabComponent } from './components/profile-tab/profile-tab.component';
import { SoundButtonComponent } from './components/sound-button/sound-button.component';
import { WorldBarComponent } from './components/world-bar/world-bar.component';
import { WorldsScreenComponent } from './components/worlds-screen/worlds-screen.component';
import { mapCopy } from './map.i18n';
import { BridgeCardComponent } from './components/progress-cards/bridge-card.component';
import { JourneyCardComponent } from './components/progress-cards/journey-card.component';
import { TreasureCardComponent } from './components/treasure-card/treasure-card.component';
import { MapDocumentService } from './services/map-document.service';
import { MapJumpService } from './services/map-jump.service';
import { MapPlatesService } from './services/map-plates.service';
import { MapWalkService } from './services/map-walk.service';
import { question } from '../../core/domain/map/lesson-session';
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

/** A studio control by its action and value (book.js sel()). */
const studioControl = (action: string, v: string, k?: string): string =>
  `[data-action="${action}"]${k ? `[data-k="${k}"]` : ''}[data-v="${v}"]`;

/** The overlay's title, which takes focus when the overlay is drawn (core.js renderOverlay()). */
const OVERLAY_TITLE = '#pod-overlay [tabindex="-1"]';
const CINE_AFTER_WALK_MS = 350,
  CINE_SCROLL_MS = 420,
  CINE_ZOOM_MS = 900,
  CINE_B_MS = 8600,
  CINE_END_MS = 10400,
  CINE_FOCUS_MS = 60,
  EVO_AFTER_CINE_MS = 500;
const EVO_AFTER_LESSON_MS = 450,
  EVO_WAITING_MS = 600,
  DMOVE_MS = 450;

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
    LessonOverlayComponent,
    OppsTabComponent,
    PracticeTabComponent,
    ProfileTabComponent,
    SoundButtonComponent,
    StudioOverlayComponent,
    TreasureCardComponent,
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
    MapWalkService,
  ],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapPageComponent {
  protected readonly store = inject(MapStore);
  readonly #document = inject(MapDocumentService);
  readonly #jump = inject(MapJumpService);
  readonly #walk = inject(MapWalkService);
  readonly #dom = inject(DOCUMENT);
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  readonly #injector = inject(Injector);
  #cineTok = 0;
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
    inject(DestroyRef).onDestroy(() => {
      for (const timer of this.#timers) clearTimeout(timer);
    });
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

  /** A checkpoint opens its lesson's sheet; the sheet's title takes focus (core.js open). */
  protected openLesson(key: string): void {
    this.store.openSheet(key, `node-${key}`);
    this.#document.refocus(OVERLAY_TITLE);
  }

  /** A chest opens its treasure's sheet; the sheet's title takes focus (book.js spot()). */
  protected openSpot({ id, focus }: Readonly<{ id: string; focus: string }>): void {
    if (this.store.discover(id, focus)) this.#document.refocus(OVERLAY_TITLE);
  }

  /** The overlay's actions (core.js actions), each moving focus where the prototype put it. */
  protected overlayAct(a: OverlayAction): void {
    const store = this.store;
    switch (a.action) {
      case 'close':
        this.#closeOverlay();
        return;
      case 'start':
        if (store.startLesson(a.id)) this.#document.refocus(OVERLAY_TITLE);
        return;
      case 'pick':
        if (store.pickOption(a.v, a.byKey))
          this.#document.refocus(`#pod-overlay .opt[data-v="${CSS.escape(a.v)}"]`);
        return;
      case 'check': {
        const s = store.session(),
          outcome = store.checkAnswer();
        if (!s || !outcome) return;
        const typed = question(s).type === 'type';
        if (outcome === 'empty') this.#document.refocus('#type-in');
        else if (outcome === 'retry')
          this.#document.refocus(typed ? '#type-in' : '#pod-overlay .opt:not(.is-wrong)');
        else this.#document.refocus('#pod-overlay .lesson-foot .btn');
        return;
      }
      case 'next':
        if (store.nextQuestion()) this.#document.refocus(OVERLAY_TITLE);
        return;
      case 'wear': {
        const focus = store.overlayFocus();
        this.motion.change(() => {
          store.wear(a.id);
        });
        this.#jump.watch();
        if (focus) this.#document.refocus(`#${focus}`);
        return;
      }
    }
  }

  /**
   * Closes the overlay (core.js closeOverlay()). After a reward screen the page is drawn again with the new progress
   * and the marker walks on; focus goes back to the checkpoint that opened the sheet.
   */
  #closeOverlay(): void {
    let closed = { focus: null as string | null, completed: false, cine: false };
    if (this.store.overlayRedraws())
      this.motion.change(() => {
        closed = this.store.closeOverlay();
      });
    else closed = this.store.closeOverlay();
    this.#jump.watch();
    if (closed.focus) this.#document.refocus(`#${closed.focus}`);
    if (closed.cine) {
      // bridge-cinematic.js endCine() and afterClose(): focus on today's lesson, then a waiting evolution.
      this.#cineTok++;
      this.#later(CINE_FOCUS_MS, () => {
        this.#document.refocus('.cp-current');
      });
      const evo = this.store.evolution();
      if (evo && !evo.preview)
        this.#later(this.store.reduced() ? 0 : EVO_AFTER_CINE_MS, () => {
          this.#openEvolution();
        });
    }
  }

  /** The learner's name, read by the studio when it is drawn. */
  protected readonly learnerName = (): string => this.store.learnerName();

  /** "Edit character" opens the avatar studio; its title takes focus (book.js studio()). */
  protected openStudio(focusId: string): void {
    if (this.store.openStudio(focusId)) this.#document.refocus(OVERLAY_TITLE);
  }

  /**
   * The studio's choices (book.js av, stab, age, job, rand): each draws the page and the studio again and keeps focus
   * on the pressed control (rerenderStudio()). A cosmetic still to be found only says so, and typing a name changes
   * only the character's label.
   */
  protected studioAct(a: StudioAction): void {
    const store = this.store;
    switch (a.action) {
      case 'close':
        this.#closeOverlay();
        return;
      case 'name': {
        const name = store.typeName(a.v);
        this.#dom.querySelector('.w-studio-av svg')?.setAttribute('aria-label', name);
        return;
      }
      case 'av':
        if (store.lookLocked(a.v)) store.chooseLook(a.k, a.v);
        else this.#studio(() => store.chooseLook(a.k, a.v), studioControl('av', a.v, a.k));
        return;
      case 'stab':
        this.#studio(() => store.setStudioTab(a.v), studioControl('stab', a.v));
        return;
      case 'age':
        this.#studio(() => store.setAge(a.v), studioControl('age', a.v));
        return;
      case 'job':
        this.#studio(() => store.setJob(a.v), studioControl('job', a.v));
        return;
      case 'rand':
        this.#studio(() => {
          store.shuffleLook();
        }, '[data-action="rand"]');
        return;
    }
  }

  #studio(apply: () => unknown, control: string): void {
    this.motion.change(() => {
      apply();
    });
    this.#document.refocus(`#pod-overlay ${control}`);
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
    if (action === 'evoplay') {
      if (store.previewEvolution(value)) this.#document.refocus(OVERLAY_TITLE);
      return;
    }
    if (action === 'dmove') {
      this.#replayMove();
      return;
    }
    if (action === 'cineplay') {
      this.#startCinematic();
      return;
    }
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
        case 'dstage':
          store.previewPodiStage(value);
          break;
      }
    });
  }

  /**
   * Opened regions get a toast and the map settles in; the completed bridge says so. A real milestone (the bridge
   * completed by learning, not by a preview) plays the bridge cinematic instead, which arrives with its slice.
   */
  #announce(announce: MapSceneView['announce']): void {
    // The preview flag lasts one drawing (book.js W.suppressCine, reset after every render).
    const store = this.store,
      quiet = store.takeQuietMilestone(),
      major = announce.bridge && !quiet;
    const msgs = announce.opened
      .filter((id) => !(major && id === 'town'))
      .map((id) => store.t('regionOpened', store.t(`r_${id}`)));
    if (announce.bridge && !major) msgs.unshift(store.t('bridgeComplete'));
    if (msgs.length) store.showToast(msgs.join(' · '));
    if (announce.opened.length && !major && !store.reduced()) this.#arrivals.update((n) => n + 1);
    this.#evolveLater(major);
    // The major milestone plays its cinematic once the walk has ended (book.js afterRender()).
    if (major && !store.overlay())
      afterNextRender(
        () => {
          this.#later(
            Math.max(0, this.#walk.endsAt - performance.now()) + CINE_AFTER_WALK_MS,
            () => {
              this.#startCinematic();
            },
          );
        },
        { injector: this.#injector },
      );
  }

  /**
   * The bridge cinematic (bridge-cinematic.js startCine()): the map zooms onto the learner, then the scene plays its
   * shots and ends on its title; reduced motion shows the final frame at once.
   */
  #startCinematic(): void {
    const store = this.store;
    if (store.overlay() || store.screen() !== 'world') return;
    const red = store.reduced(),
      map = this.#dom.querySelector('.w-mapcard .map'),
      mk = this.#dom.querySelector<HTMLElement>('.w-world .pod-marker');
    const go = (): void => {
      if (store.overlay() || !store.openCinematic()) return;
      this.#document.refocus(OVERLAY_TITLE);
      this.#runCinematic();
    };
    if (!red && map && mk) {
      mk.scrollIntoView({ block: 'center', behavior: 'smooth' });
      this.#later(CINE_SCROLL_MS, () => {
        store.zoomTo(mk.style.left, mk.style.top);
        this.#later(CINE_ZOOM_MS, go);
      });
    } else go();
  }

  /** The cinematic's timeline (runCine()): the second shot at 8.6 s, the end with Continue focused at 10.4 s. */
  #runCinematic(): void {
    const store = this.store,
      tok = ++this.#cineTok;
    // (Its music, sounds and the ambience crossing into the town at 5.4 s, cineAudio(), arrive with slice 9.)
    if (store.cinematic().end) return;
    const el = () => this.#dom.querySelector<HTMLElement>('.w-cine');
    this.#later(CINE_B_MS, () => {
      if (tok !== this.#cineTok || !store.cineOpen()) return;
      store.cineShot('b');
      const e = el();
      if (e) e.dataset['shot'] = 'b';
    });
    this.#later(CINE_END_MS, () => {
      if (tok !== this.#cineTok || !store.cineOpen()) return;
      store.cineEnd();
      const e = el();
      if (!e) return;
      e.classList.add('is-end');
      e.querySelector<HTMLElement>('.w-cine-continue')?.focus({ preventScroll: true });
    });
  }

  #later(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      run();
    }, ms);
    this.#timers.add(timer);
  }

  /**
   * Podi's evolution sheet after a drawing (book.js afterRender(), companion-growth.js walkD()): 450 ms after the
   * drawing that ends a lesson (at once with reduced motion), or 600 ms after any drawing while an evolution waits
   * on its own; not after a major milestone, whose cinematic comes first (slice 7).
   */
  #evolveLater(major: boolean): void {
    const store = this.store;
    let ms: number | null = null;
    if (store.takeEvolutionDue()) ms = store.reduced() ? 0 : EVO_AFTER_LESSON_MS;
    else if (store.evolutionWaiting() && !major) ms = EVO_WAITING_MS;
    if (ms === null) return;
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      this.#openEvolution();
    }, ms);
    this.#timers.add(timer);
  }

  #openEvolution(): void {
    if (this.store.openEvolution()) this.#document.refocus(OVERLAY_TITLE);
  }

  /** The Design Lab's "replay the last move" (companion-growth.js dmove): no redraw, the marker travels again. */
  #replayMove(): void {
    const store = this.store,
      lessons = store.lessons(),
      m = this.#dom.querySelector<HTMLElement>('.w-world .pod-marker');
    if (!m) return;
    const cur = lessons.findIndex((l) => l.key === store.currentLesson()?.key),
      all = store.cleared() >= lessons.length,
      from = all ? cur : Math.max(0, cur - 1);
    if (cur < 0 || (from === cur && !all)) return;
    const reduced = store.reduced();
    m.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    const timer = setTimeout(
      () => {
        this.#timers.delete(timer);
        this.#walk.move(m, from, cur, lessons[cur]?.kind === 'podium' ? '14px' : '5px', {
          stage: store.podiStage(),
          allDone: all,
          reduced,
        });
      },
      reduced ? 0 : DMOVE_MS,
    );
    this.#timers.add(timer);
  }

  protected allowMotion(): void {
    this.motion.change(() => {
      this.store.allowMotion();
    });
  }
}
