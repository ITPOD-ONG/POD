import { DOCUMENT } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { LOGIN_PATH } from '../../core/guards/auth.guard';
import type { AccountLocale } from '../../core/domain/locale';
import { addressOf, type MapPlace, type MapTab } from '../../core/domain/map/map-address';
import { AuthService } from '../../core/services/auth.service';
import { StartScreenService } from '../../core/services/start-screen.service';
import type { AccountAction } from './components/account-panel/account-panel.component';
import { accessCopy } from './access.i18n';
import { icon } from './art/icons';
import type { WorldId } from './art/world-art';
import { ArtDirective } from './directives/art.directive';
import { BrandLogoComponent } from './components/brand-logo/brand-logo.component';
import { DockComponent } from './components/dock/dock.component';
import {
  HelloOverlayComponent,
  type HelloAction,
} from './components/hello-overlay/hello-overlay.component';
import { LabCardComponent, type LabAction } from './components/lab-card/lab-card.component';
import { HudMetersComponent } from './components/hud-meters/hud-meters.component';
import { LearnTabComponent } from './components/learn-tab/learn-tab.component';
import {
  LessonOverlayComponent,
  type OverlayAction,
} from './components/lesson-overlay/lesson-overlay.component';
import {
  StudioOverlayComponent,
  type StudioAction,
} from './components/studio-overlay/studio-overlay.component';
import { TalkOverlayComponent } from './components/talk-overlay/talk-overlay.component';
import { RoleplayOverlayComponent } from './components/roleplay-overlay/roleplay-overlay.component';
import {
  AudioOverlayComponent,
  type AudioAction,
} from './components/audio-overlay/audio-overlay.component';
import { OppsTabComponent } from './components/opps-tab/opps-tab.component';
import {
  PathOverlayComponent,
  type PathAction,
} from './components/path-overlay/path-overlay.component';
import { PodiTabComponent } from './components/podi-tab/podi-tab.component';
import { PracticeTabComponent } from './components/practice-tab/practice-tab.component';
import { practiceLangs } from './practice/practice-content';
import {
  PracticeLayerComponent,
  type PracticeSound,
} from './practice/practice-layer/practice-layer.component';
import { PracticeRouteService } from './practice/practice-route.service';
import {
  CourseLayerComponent,
  type CourseResult,
} from './course/course-layer/course-layer.component';
import { CourseSessionService } from './course/course-session.service';
import { COURSE_PLAYER, type CoursePlayer } from './course/course-voice';
import { STEP_CONTENT } from '../../core/domain/map/lesson-path';
import type { PracticeGameId } from '../../core/domain/practice/types';
import { ProfileTabComponent } from './components/profile-tab/profile-tab.component';
import { SocialTabComponent } from './components/social-tab/social-tab.component';
import { SoundButtonComponent } from './components/sound-button/sound-button.component';
import { WorldBarComponent } from './components/world-bar/world-bar.component';
import { WorldsScreenComponent } from './components/worlds-screen/worlds-screen.component';
import { mapCopy } from './map.i18n';
import { MapAddressService } from './services/map-address.service';
import { MapDocumentService } from './services/map-document.service';
import { MapFrameRateService } from './services/map-frame-rate.service';
import { MapJumpService } from './services/map-jump.service';
import { TODAY_NODE } from './services/today-node';
import { MapPlatesService } from './services/map-plates.service';
import { MapWalkService } from './services/map-walk.service';
import { question } from '../../core/domain/map/lesson-session';
import { MapMotionService } from './services/map-motion.service';
import { MapAudioService } from './services/map-audio.service';
import { MapTalkService } from './services/map-talk.service';
import { MapRoleplayService } from './services/map-roleplay.service';
import { N, regionAt } from '../../core/domain/map/world-map';
import { nth } from '../../core/domain/map/geometry';
import { MapSceneService, type MapSceneView } from './services/map-scene.service';
import type { SuggestionTarget } from '../../core/domain/map/learning-goal';
import { MapStore } from './services/map-store.service';
import { MAP_WORLD, worldFor } from './services/map-world';

/**
 * The page's own status text while the lessons load or when they cannot be loaded (the prototype had its lessons
 * built in). The retry wording is the lesson page's.
 */
const STATUS = {
  en: {
    loading: 'Loading the map…',
    failed: 'The map could not be loaded.',
    retry: 'Try again',
  },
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
} as const satisfies Record<AccountLocale, Record<string, string>>;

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
  CINE_TOWN_MS = 5400,
  EVO_AFTER_CINE_MS = 500;
const EVO_AFTER_LESSON_MS = 450,
  EVO_WAITING_MS = 600,
  DMOVE_MS = 450;

/**
 * The learning map at /worlds and /ro-zero/<tab> (D-059): the Design Lab's Living Picture-Book world
 * (prototype/index.html), ported. The page holds the visit's state and its document effects and wires the
 * presentational parts to them. Its stylesheet is the prototype's own, linked while the page is open
 * (MapDocumentService), so the page itself is unencapsulated and adds no box of its own.
 */
@Component({
  selector: 'pod-map-page',
  imports: [
    AudioOverlayComponent,
    BrandLogoComponent,
    DockComponent,
    HelloOverlayComponent,
    HudMetersComponent,
    LabCardComponent,
    LearnTabComponent,
    LessonOverlayComponent,
    OppsTabComponent,
    PathOverlayComponent,
    PodiTabComponent,
    PracticeLayerComponent,
    CourseLayerComponent,
    PracticeTabComponent,
    ArtDirective,
    ProfileTabComponent,
    SocialTabComponent,
    SoundButtonComponent,
    StudioOverlayComponent,
    TalkOverlayComponent,
    RoleplayOverlayComponent,
    WorldBarComponent,
    WorldsScreenComponent,
  ],
  templateUrl: './map-page.component.html',
  styleUrl: './map-page.component.css',
  encapsulation: ViewEncapsulation.None,
  providers: [
    {
      provide: MAP_WORLD,
      useFactory: () => worldFor(inject(ActivatedRoute).snapshot.queryParamMap.get('path')),
    },
    MapStore,
    MapAddressService,
    MapDocumentService,
    MapMotionService,
    MapSceneService,
    MapJumpService,
    MapFrameRateService,
    MapPlatesService,
    MapWalkService,
    MapAudioService,
    MapTalkService,
    MapRoleplayService,
    PracticeRouteService,
    CourseSessionService,
    {
      // The course's recordings play on the map's own voice channel, under the learner's sound settings.
      provide: COURSE_PLAYER,
      useFactory: (): CoursePlayer => {
        const audio = inject(MapAudioService);
        return {
          state: () => audio.voiceState(),
          play: (src, ended) => audio.lessonSay(src, ended),
          stop: () => {
            audio.stopLessonVoice();
          },
          enable: (then) => {
            audio.enableVoice(then);
          },
        };
      },
    },
  ],
  host: {
    style: 'display: contents',
    // The accessibility options (D-073), for the map's stylesheets (styles/access.css); absent while off.
    '[attr.data-text]': "store.access().largeText ? 'large' : null",
    '[attr.data-contrast]': "store.access().highContrast ? 'high' : null",
    '[attr.data-hand]': "store.access().hand === 'both' ? null : store.access().hand",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapPageComponent {
  protected readonly store = inject(MapStore);
  readonly #address = inject(MapAddressService);
  readonly #document = inject(MapDocumentService);
  readonly #jump = inject(MapJumpService);
  readonly #walk = inject(MapWalkService);
  readonly #dom = inject(DOCUMENT);
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  readonly #injector = inject(Injector);
  #cineTok = 0;
  protected readonly motion = inject(MapMotionService);
  protected readonly scene = inject(MapSceneService);
  protected readonly audio = inject(MapAudioService);
  readonly #roleplay = inject(MapRoleplayService);
  /** The address's ?rp= opened the roleplay once (book.js W.rpAuto). */
  #rpAuto = false;
  readonly #auth = inject(AuthService);
  readonly #router = inject(Router);
  /** The mini game open over the map, by the address (Phase 9, D-049). Practice changes nothing of the map's. */
  protected readonly practice = inject(PracticeRouteService);
  /** The course lesson being played (Phase 10, D-061): kept for the visit, so a lesson left can be taken up again. */
  readonly #course = inject(CourseSessionService);
  /** What this world teaches and from which language: the games follow it, not the interface language. */
  protected readonly practiceLangs = practiceLangs('ro0');
  /** The account action under way (the Profile tab's dialog shows it), and whether deleting the account failed. */
  protected readonly accountBusy = signal<AccountAction | null>(null);
  protected readonly deleteFailed = signal(false);

  protected readonly view = computed((): MapView => {
    if (!this.#document.stylesReady()) return 'loading';
    const load = this.store.load();
    return load === 'ready' ? this.store.screen() : load;
  });
  protected readonly status = computed(() => STATUS[this.store.lang()]);
  protected readonly copy = computed(() => mapCopy[this.store.lang()]);
  /** The logo is a button to the world selection (D-057): it says where it leads, after the name it shows. */
  protected readonly brandLabel = computed(() => `POD – ${this.copy().worldsTitle}`);
  protected readonly progress = this.store.progress;
  protected readonly toastOn = computed(() => this.store.toast()?.on ?? false);
  protected readonly toastText = computed(() => this.store.toast()?.text ?? '');
  /** The sound-free mode's caption (D-073): what the sound that would play now says. */
  protected readonly caption = computed(() => {
    const caption = this.audio.caption();
    return caption ? accessCopy[this.store.lang()].captions[caption.key] : null;
  });
  protected readonly captionIcon = icon('speakerOff');
  /** Counts the drawings that opened a region, for the map's arrival animation. */
  readonly #arrivals = signal(0);
  protected readonly arrivals = this.#arrivals.asReadonly();
  /** The sound state as of the page's last drawing: the Design Lab card's sound icon (the header's follows at once). */
  protected readonly labSound = computed(() => {
    this.motion.redraws();
    return untracked(this.audio.state);
  });
  /** The sound settings, read by their sheet when it is drawn. */
  protected readonly audioSheet = () => this.audio.sheet();
  /** The learning path as the map draws it: read afresh on every redraw of the world (null on the classic map). */
  protected readonly pathView = computed(() => {
    this.motion.redraws();
    return this.store.pathView();
  });

  constructor() {
    // The automatic graphics quality watches the map's frame rate from the visit's start (D-070).
    inject(MapFrameRateService);
    this.#address.places.pipe(takeUntilDestroyed()).subscribe((place) => {
      this.#follow(place);
    });
    this.#roleplay.connect(() => {
      this.#closeOverlay();
    });
    // The application's loading screen stands until the map can be seen: its stylesheet and its lessons (D-071).
    // Held here, before the first render, so that nothing shows between the two.
    const start = inject(StartScreenService);
    let ready = this.view() === 'loading' ? start.hold() : null;
    effect(() => {
      const loading = this.view() === 'loading';
      untracked(() => {
        if (loading) ready ??= start.hold();
        else {
          ready?.();
          ready = null;
        }
      });
    });
    inject(DestroyRef).onDestroy(() => {
      ready?.();
      for (const timer of this.#timers) clearTimeout(timer);
    });
    effect(() => {
      if (this.view() === 'world')
        untracked(() => {
          this.motion.shown();
        });
    });
    // A game opens over the Practice tab and, when it closes, hands focus back to its card on the hub.
    let played: PracticeGameId | null = null;
    effect(() => {
      const game = this.practice.game();
      untracked(() => {
        if (game) {
          if (this.store.tab() !== 'practice') this.store.setTab('practice');
        } else if (played) this.#document.refocus(`[data-practice-card="${played}"]`);
        played = game;
      });
    });
    // A chapter's recording never outlives its teaching page: closing it, opening a lesson from it, anything else.
    effect(() => {
      if (this.store.overlay()?.overlay.type !== 'chapter')
        untracked(() => {
          this.audio.stopChapterVoice();
        });
    });
    // Another device saved newer progress (D-040): the map continues from it as soon as no overlay is open, drawn
    // again as after a progress preview.
    effect(() => {
      if (!this.store.accountChanged() || this.store.overlay()) return;
      untracked(() => {
        this.motion.change(() => {
          this.store.takeAccount();
        });
        this.#jump.watch();
      });
    });
    // The day's first entry greets the learner (D-054): Podi's pop-up opens over the Learn tab once the world is
    // shown, and its title takes focus.
    effect(() => {
      if (this.view() !== 'world') return;
      untracked(() => {
        if (this.store.greet()) this.#document.refocus(OVERLAY_TITLE);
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
    // Each drawing of the world announces what it opened since the one before, then its soundscape follows the map
    // and the planks laid, the regions opened and the bridge completed sound (book.js afterRender()).
    effect(() => {
      if (this.view() !== 'world') return;
      const v = this.scene.view();
      untracked(() => {
        const major = this.#announce(v.announce),
          tab = this.store.tab();
        // Design Lab deep link: /ro-zero/learn?rp=mama-manu opens the roleplay (and starts that scene) once
        if (
          new URLSearchParams(this.#dom.location.search).get('rp') &&
          !this.#rpAuto &&
          !this.store.overlay()
        ) {
          this.#rpAuto = true;
          this.#later(0, () => {
            this.openRoleplay();
          });
        }
        this.audio.updateScape({
          phase: v.time,
          season: v.season,
          condition: v.condition,
          region:
            tab === 'opps' ? 'camp' : regionAt(nth(N, Math.min(v.current, N.length - 1))[1]).id,
        });
        v.freshPlanks.forEach((_, n) => {
          this.audio.sfx('sfx.plank', { at: 0.15 + n * 0.14 });
        });
        if (v.announce.opened.length && !major)
          this.audio.sfx('sfx.region.unlock', { at: 0.3 + v.freshPlanks.length * 0.14 });
        if (v.announce.bridge && !major) this.audio.sfx('sfx.bridge.complete', { at: 0.2 });
      });
    });
  }

  /**
   * The interface's language, chosen in the settings (D-043, D-047). The page and the sheet are drawn again in it, so
   * the sheet's new language button takes the focus the old one had.
   */
  protected chooseLang(lang: AccountLocale): void {
    this.motion.change(() => {
      if (this.store.setLang(lang)) this.#document.announceLang(lang);
    });
    this.#document.refocus('#pod-overlay #language-button');
  }

  protected selectTab(tab: MapTab): void {
    this.#showTab(tab);
    this.#address.record(this.store.place());
  }

  #showTab(tab: MapTab): void {
    this.motion.change(() => {
      this.store.setTab(tab);
    });
    this.#document.scrollToTop();
    this.#document.focusMain();
  }

  /**
   * The browser's Back and Forward buttons (and any other change of the address that no control here made) show the
   * place the address names, as the control that leads there does. Whatever is open over the map has no address: it is
   * closed first, as its close button would.
   */
  #follow(place: MapPlace): void {
    if (addressOf(place) === addressOf(this.store.place())) return;
    if (this.store.overlay()) this.#closeOverlay();
    if (place.world === null) {
      this.#showSelection();
      return;
    }
    if (this.store.screen() === 'worlds') this.#enter(place.world);
    this.#showTab(place.tab);
  }

  /** A game's answer sounds are the lessons' own; it never plays the sounds of XP or of an achievement. */
  protected practiceSound(sound: PracticeSound): void {
    this.audio.sfx(sound === 'correct' ? 'sfx.answer.correct' : 'sfx.answer.retry');
  }

  protected showWorlds(): void {
    this.#showSelection();
    this.#address.record(this.store.place());
  }

  #showSelection(): void {
    this.motion.change(() => {
      this.store.showWorlds();
    });
    this.#document.scrollToTop();
    this.#document.refocus('.w-worlds-h');
  }

  protected enter(id: WorldId): void {
    this.#enter(id);
    this.#address.record(this.store.place());
  }

  #enter(id: WorldId): void {
    this.motion.change(() => {
      if (this.store.enterWorld(id)) this.#document.focusMain();
    });
  }

  /** The account section's Log out, confirmed: what waits is saved, the session ends, the sign-in page opens. */
  protected async logout(): Promise<void> {
    if (this.accountBusy()) return;
    this.accountBusy.set('logout');
    await this.store.saved();
    this.store.stopSaving();
    await this.#auth.logout();
    await this.#router.navigateByUrl(LOGIN_PATH);
  }

  /** The account section's Delete account, confirmed with its sentence: the account and all it saved are removed. */
  protected async deleteAccount(): Promise<void> {
    if (this.accountBusy()) return;
    this.accountBusy.set('delete');
    this.deleteFailed.set(false);
    try {
      await this.#auth.deleteAccount();
    } catch {
      this.deleteFailed.set(true);
      this.accountBusy.set(null);
      return;
    }
    this.store.stopSaving();
    await this.#router.navigateByUrl(LOGIN_PATH);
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

  /** The current lesson's stone opens its sheet; the sheet's title takes focus (lesson-steps.js step). */
  protected openStep(id: string): void {
    if (this.store.openStep(id)) this.#document.refocus(OVERLAY_TITLE);
  }

  /**
   * The learning path's sheets (lesson-steps.js and chapter-page.js actions). Start on a teaching page and "mark as
   * done" on a pending lesson change the path, close the sheet and draw the map again, on which the learner walks on;
   * neither awards anything. A chapter's recording stops whenever its page is left.
   */
  protected pathAct(a: PathAction): void {
    const store = this.store,
      audio = this.audio;
    switch (a.action) {
      case 'close':
        this.#closeOverlay();
        return;
      case 'start':
        if (store.startLesson(a.id)) this.#document.refocus(OVERLAY_TITLE);
        return;
      case 'step':
        if (store.openStep(a.id)) this.#document.refocus(OVERLAY_TITLE);
        return;
      case 'chapter':
        if (store.openChapterPage(a.id, 'teach')) this.#document.refocus(OVERLAY_TITLE);
        return;
      case 'chstart':
        if (store.startChapter(a.id)) this.#closeOverlay();
        return;
      case 'stepdone':
        if (store.completeStep(a.id)) this.#closeOverlay();
        return;
      case 'course':
        // A lesson of the course opens over the map as its own layer; its sheet closes.
        if (store.startCourse(a.id)) this.#closeOverlay();
        return;
      case 'chtab':
        if (a.v !== 'teach') audio.stopChapterVoice();
        store.setChapterTab(a.v);
        return;
      case 'chsay':
        // sound is opt-in: with sound off the page says where to turn it on
        if (
          audio.chapterSay(a.key, a.src, () => {
            store.showToast(store.pt('chSayFailed'));
          }) === 'off'
        )
          store.showToast(store.pt('chSoundOff'));
        return;
      case 'chplay':
        audio.stopChapterVoice();
        return;
    }
  }

  /** The course lesson was left before its end: nothing is recorded; focus returns to where the lesson was opened. */
  protected courseClosed(): void {
    this.store.closeCourse();
    this.audio.stopLessonVoice();
    const focus = this.store.overlayFocus();
    if (focus) this.#document.refocus(`#${focus}`);
  }

  /**
   * The course lesson was finished (D-061). A chapter's closing lesson opens the chapter's own reward screen; a
   * lesson before it is recorded on the path, the map is drawn again and the learner walks on to the next stone.
   * The store decides what was earned, once; the layer's session is then forgotten.
   */
  protected courseFinished(result: CourseResult): void {
    const store = this.store,
      open = store.course(),
      content = open ? STEP_CONTENT[open.step] : undefined;
    this.audio.stopLessonVoice();
    this.#course.forget();
    if (content?.kind === 'course' && content.closes) {
      if (store.finishCourse(result) === 'reward') this.#document.refocus(OVERLAY_TITLE);
      return;
    }
    this.motion.change(() => {
      store.finishCourse(result);
    });
    this.#jump.watch();
    const focus = store.overlayFocus();
    if (focus) this.#document.refocus(`#${focus}`);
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
      case 'enter':
        // Enter in the answer field (core.js onKey()): checks the answer, then goes on.
        this.overlayAct({ action: store.session()?.phase === 'feedback' ? 'next' : 'check' });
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
    const greeting = this.store.overlay()?.overlay.type === 'hello';
    let closed = { focus: null as string | null, completed: false, cine: false, talk: false };
    if (this.store.overlayRedraws())
      this.motion.change(() => {
        closed = this.store.closeOverlay();
      });
    else closed = this.store.closeOverlay();
    // Talk returns focus to its card's button (core.js closeOverlay()).
    if (closed.talk) {
      this.#document.refocus('[data-action="talk"]');
      return;
    }
    // book.js afterClose(): the roleplay's scene stops if the overlay was its own.
    this.#roleplay.hostClosed();
    this.#jump.watch();
    if (closed.focus) this.#document.refocus(`#${closed.focus}`);
    if (greeting) {
      // Podi's greeting (D-054) opened by itself, on entry: the learner is left where entering leaves them, on the
      // page's content, and an evolution that waited behind the greeting plays.
      this.#document.focusMain();
      if (this.store.evolutionWaiting())
        this.#later(this.store.reduced() ? 0 : EVO_WAITING_MS, () => {
          this.#openEvolution();
        });
    }
    if (closed.cine) {
      // bridge-cinematic.js endCine() and afterClose(): its sound stops and the ambience returns to the map; focus on
      // today's lesson, then a waiting evolution.
      this.audio.endCinematic(this.store.cinematic().end);
      this.#cineTok++;
      this.#later(CINE_FOCUS_MS, () => {
        this.#document.refocus(TODAY_NODE);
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
   * The studio's choices (book.js av, stab, rand): each draws the page and the studio again and keeps focus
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

  /**
   * A suggestion's button in the Profile tab (D-048) leads straight to its lesson: the Learn tab is shown and the
   * lesson's sheet (or the chapter's teaching page) opens on it, as if its place on the map had been pressed. Its
   * title takes focus; closing it returns to that place on the map.
   */
  protected openSuggestion(target: SuggestionTarget): void {
    this.motion.change(() => {
      this.store.setTab('learn');
      this.#openTarget(target);
    });
    this.#address.record(this.store.place());
    this.#document.scrollToTop();
    this.#document.refocus(OVERLAY_TITLE);
  }

  /** Opens a lesson's sheet (or a chapter's teaching page) as its place on the map does. */
  #openTarget(target: SuggestionTarget): void {
    const store = this.store;
    if (target.kind === 'step') store.openStep(target.id);
    else if (target.kind === 'chapter') store.openChapter(target.key, `node-${target.key}`);
    else store.openSheet(target.key, `node-${target.key}`);
  }

  /** The scenes' card in the Practice tab opens the roleplay hub (PODRP.open()); the dock's Podi button did (D-065). */
  protected openRoleplay(): void {
    this.#roleplay.open();
  }

  /**
   * The settings gear opens the sound and animation settings. A returning learner's first click resumes the sound
   * (MapAudioService); the prototype then redrew the gear's icon under the pointer, so a click on the icon (not on the
   * button's edge) lost its target and opened nothing. Kept as it was.
   */
  protected openGear(focusId: string, e: MouseEvent): void {
    if (this.audio.resumedBy(e) && e.target !== e.currentTarget) return;
    this.openAudio(focusId);
  }

  /** The gear or the Design Lab's sound row opens the sound and animation settings; their title takes focus. */
  protected openAudio(focusId: string): void {
    this.store.openAudio(focusId);
    this.#document.refocus(OVERLAY_TITLE);
  }

  /**
   * The settings' actions (audio-settings.js voicetest, motionmode and the volume sliders; the one "Sounds" switch
   * of D-067 for its audioon, audiooff and audiomute; the graphics quality of D-070): each change draws the page and the sheet again and keeps
   * focus on the control that was pressed.
   */
  protected audioAct(a: AudioAction): void {
    const store = this.store,
      audio = this.audio;
    switch (a.action) {
      case 'close':
        this.#closeOverlay();
        return;
      case 'soundtoggle':
        // Turning on, the engine starts inside this click (autoplay rule); the sheet is drawn once it runs.
        audio.switchSound(() => {
          if (store.overlay()?.overlay.type === 'audio') this.#audioRedraw('#audio-toggle');
        });
        return;
      case 'voicetest':
        audio.voiceTest();
        return;
      case 'vol':
        audio.setVolume(a.k, a.v);
        return;
      case 'motionmode':
        this.motion.change(() => {
          store.setMotionMode(a.v);
        });
        this.#document.refocus(`#pod-overlay #mo-${a.v}`);
        return;
      case 'quality':
        this.motion.change(() => {
          store.setQuality(a.v);
        });
        this.#document.refocus(`#pod-overlay #q-${a.v}`);
        return;
      case 'access':
        // The page's look changes with the option: its positions are measured again, as after any other change.
        this.motion.change(() => {
          store.setAccess(a.k, a.v);
        });
        this.#document.refocus(
          a.k === 'hand' ? `#pod-overlay #hand-${a.v ?? 'both'}` : `#pod-overlay #access-${a.k}`,
        );
        return;
    }
  }

  /** The page and the sound settings are drawn again (rerenderAudio()); `focus` is in the sheet. */
  #audioRedraw(focus: string): void {
    this.motion.change(() => {
      this.store.redrawAudio();
    });
    this.#document.refocus(`#pod-overlay ${focus}`);
  }

  /**
   * Podi's greeting (D-054). A press on Podi plays the next animation; the pop-up is not drawn again and nothing of
   * the map changes, so Podi keeps the focus. "Start the lesson" closes it and opens the next thing on the map, as
   * if its place had been pressed (a suggestion's button does the same, D-048); the map stays where it is. Closing
   * it any way (the button, the backdrop, Escape) is #closeOverlay()'s.
   */
  protected helloAct(a: HelloAction): void {
    const store = this.store;
    if (a.action === 'poke') {
      store.pokePodi();
      // Not every browser focuses a button it is pressed with a pointer (Safari).
      this.#document.refocus('#pod-overlay .w-poke');
      return;
    }
    const next = a.action === 'start' ? store.nextTarget() : null;
    this.#closeOverlay();
    if (!next) return;
    this.#openTarget(next);
    this.#document.refocus(OVERLAY_TITLE);
  }

  /** The Design Lab's controls (book.js actions); each keeps focus on the pressed control. */
  protected labAct({ action, value }: LabAction): void {
    const store = this.store;
    if (action === 'evoplay') {
      if (store.previewEvolution(value)) this.#evolutionOpened();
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
    if (action === 'audio') {
      this.openAudio(value);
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
   * completed by learning, not by a preview) plays the bridge cinematic instead. Returns whether it was one.
   */
  #announce(announce: MapSceneView['announce']): boolean {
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
    return major;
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
    // Its sound (cineAudio()): music and effects in one group, and the ambience crosses into the town at 5.4 s.
    const end = store.cinematic().end;
    if (this.audio.cinematic(end) && !end)
      this.#later(CINE_TOWN_MS, () => {
        if (tok === this.#cineTok && store.cineOpen()) this.audio.cinematicRegion('town');
      });
    if (end) return;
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

  /** Podi grows inside a world only: Back may have led to the world selection meanwhile, and the sheet then waits. */
  #openEvolution(): void {
    if (this.store.screen() === 'world' && this.store.openEvolution()) this.#evolutionOpened();
  }

  /** The evolution sheet opened (companion-growth.js openEvo()): a discovery, then a fanfare; its title takes focus. */
  #evolutionOpened(): void {
    this.audio.sfx('sfx.discovery');
    this.audio.sfx('sfx.achievement', { at: this.store.reduced() ? 0 : 1.15 });
    this.#document.refocus(OVERLAY_TITLE);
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
