import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { combineLatest, firstValueFrom } from 'rxjs';
import type { Locale } from '../../../core/domain/locale';
import {
  applyDone,
  applyStagePreset,
  bridgeCount,
  clearedCount,
  currentIndex,
  doneCount,
  lessonCount,
  matchingPreset,
  PLANKS,
  progressPercent,
  STAGE_PRESETS,
  startProgress,
  type MapLesson,
  type MapProgress,
  type StagePreset,
} from '../../../core/domain/map/map-progress';
import { nth } from '../../../core/domain/map/geometry';
import { treasureById } from '../../../core/domain/map/treasures';
import { MH, MW } from '../../../core/domain/map/world-map';
import { rd } from '../art/draw-kit';
import {
  check,
  completeLesson,
  isFinished,
  next,
  pick,
  startLesson,
  type as typeAnswer,
  type FeedbackKind,
  type LessonSession,
} from '../../../core/domain/map/lesson-session';
import { PHASES } from '../../../core/domain/map/life';
import {
  FIRST_AT,
  initialGrowth,
  syncGrowth,
  type PodiGrowth,
} from '../../../core/domain/map/podi-growth';
import {
  current,
  initialWeather,
  isCondition,
  isSeason,
  refresh,
  setCity,
  setCondition,
  setLiveOptIn,
  setMode,
  setSeason,
  type Phase,
  type WeatherState,
} from '../../../core/domain/map/weather';
import { clean, DEFAULT, isLocked, randomLook, type AvatarConfig } from '../art/avatar';
import { AuthService } from '../../../core/services/auth.service';
import { ProgressApiService } from '../../../core/services/progress-api.service';
import { translate, type MapCopyKey } from '../map.i18n';
import { MapLessonsApiService } from './map-lessons-api.service';
import { MAP_SAVE_VERSION, parseMapSave, restoreProgress, type MapSave } from './map-save';
import { readDetail, readMotion, saveDetail, saveMotion, type MapDetail } from './map-preferences';

/*
 * One visit to the learning map: the state of the prototype's shared core (S) and world (W), and its rules. Provided
 * by the map page. A visit starts from what the account saved (D-038), or from nothing when it has saved nothing (a
 * new account: no lesson done, no XP), and what the learner earns or changes during the visit is saved to the account. A Design Lab progress preview
 * (the address or the Lab's buttons) is only shown: from then on the visit's lessons and Podi's form are not saved.
 * Only the page's document service touches the DOM.
 */

export const MAP_TABS = ['learn', 'practice', 'opps', 'profile'] as const;
export type MapTab = (typeof MAP_TABS)[number];
export type MapScreen = 'worlds' | 'world';
export const OUTFITS = [
  'none',
  'explorer',
  'student',
  'police',
  'doctor',
  'waiter',
  'builder',
  'electrician',
  'camp',
] as const;
export type Outfit = (typeof OUTFITS)[number];
export const AGES = ['kid', 'teen', 'adult'] as const;
export type LearnerAge = (typeof AGES)[number];
export const JOBS = [
  'none',
  'student',
  'doctor',
  'builder',
  'electrician',
  'shop',
  'waiter',
  'police',
] as const;
export type LearnerJob = (typeof JOBS)[number];
/** The avatar studio's tabs: look, clothes, extras and "about me". */
export const STUDIO_TABS = ['look', 'clothes', 'extras', 'about'] as const;
export type StudioTab = (typeof STUDIO_TABS)[number];
/** The learner's name when the account gives none (W.name), and a name's longest form. */
const DEFAULT_NAME = 'Bence',
  NAME_MAX = 16;
const cleanName = (value: string): string => value.replace(/\s+/g, ' ').slice(0, NAME_MAX).trim();
/** How long the map waits after a change before saving, so a burst of changes is one request. */
export const SAVE_DELAY_MS = 400;

export type LoadState = 'loading' | 'ready' | 'failed';
/** The time of day the learner picked with the map's time button (?time=), or the weather's own. */
export type MapTime = Phase | 'auto';
/** Festive winter decorations: auto = 1 December – 6 January (?festive=on|off). */
export type Festive = 'auto' | 'on' | 'off';
export type Toast = Readonly<{ text: string; on: boolean; seq: number }>;
/** The sheet of a lesson (its words and its start button), or the lesson itself and then its reward. */
export type MapOverlay = Readonly<
  | { type: 'sheet'; id: string }
  | { type: 'lesson' }
  | { type: 'spot'; id: string }
  | { type: 'evo' }
  | { type: 'cine'; id: 'bridge' }
  | { type: 'studio' }
  | { type: 'audio' }
  | { type: 'talk' }
  | { type: 'rp' }
>;
/**
 * The map's camera: leaning in towards a discovered chest (`peek`) or zooming onto the learner before a cinematic
 * (`zoom`), and where (CSS --zx, --zy).
 */
export type MapCamera = Readonly<{ zx: string; zy: string; peek: boolean; zoom?: boolean }>;
/** The bridge cinematic: its shot (a, then b) and whether it reached its end. */
export type CineState = Readonly<{ id: 'bridge'; shot: 'a' | 'b'; end: boolean }>;
/**
 * The overlay shown: `enter` while it has just appeared (its entrance motion plays once), `cheer` while Podi
 * encourages after a first miss. Both last until the overlay is drawn again, as in the prototype.
 */
export type OverlayState = Readonly<{
  overlay: MapOverlay;
  enter: boolean;
  cheer: boolean;
  /** Counts the overlay's drawings: the prototype rebuilt the overlay on each, so nothing in it animates between two. */
  draw: number;
}>;

const TOAST_MS = 2400;
const isTab = (v: string): v is MapTab => (MAP_TABS as readonly string[]).includes(v);
const isOutfit = (v: string): v is Outfit => (OUTFITS as readonly string[]).includes(v);
const isPreset = (v: string | null): v is StagePreset =>
  v !== null && (STAGE_PRESETS as readonly string[]).includes(v);

@Injectable()
export class MapStore {
  readonly #api = inject(MapLessonsApiService);
  readonly #saves = inject(ProgressApiService);
  /** The learner's name until they give one in the studio: the account's first name, at a name's longest form. */
  readonly #defaultName =
    cleanName((inject(AuthService).user()?.firstName ?? '').trim()) || DEFAULT_NAME;
  readonly #destroyRef = inject(DestroyRef);
  readonly #query = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly #load = signal<LoadState>('loading');
  readonly #lessons = signal<readonly MapLesson[]>([]);
  readonly #lang = signal<Locale>(this.#query.get('lang') === 'ro' ? 'ro' : 'hu');
  readonly #screen = signal<MapScreen>(this.#query.get('world') === 'ro0' ? 'world' : 'worlds');
  readonly #tab = signal<MapTab>('learn');
  readonly #progress = signal<MapProgress | null>(null);
  /** The Design Lab progress preview selected (W.stage); null after a ?done= preview. */
  readonly #labStage = signal<StagePreset | null>('start');
  readonly #growth = signal<PodiGrowth>(initialGrowth);
  readonly #calm = signal(this.#query.has('calm') || readMotion() === 'calm');
  readonly #motionOn = signal(readMotion() === 'on');
  readonly #deviceReduce = signal(false);
  readonly #outfit = signal<Outfit>('none');
  readonly #avatar = signal<AvatarConfig>(clean(DEFAULT));
  /** The learner's name as typed in the studio (W.name); the page shows it from its next drawing on. */
  #name = this.#defaultName;
  readonly #shownName = signal(this.#defaultName);
  /** The name as last typed, for the saved document (the page itself shows it from its next drawing on). */
  readonly #typedName = signal(this.#defaultName);
  /**
   * The lessons and Podi's form as they were before a Design Lab preview replaced them: from then on the saved
   * document keeps these, so a preview is never saved.
   */
  readonly #beforePreview = signal<Pick<MapSave, 'progress' | 'podiSeen'> | null>(null);
  /** The saved document was read: from now on changes are saved. */
  readonly #saveReady = signal(false);
  /** The document the account has (as JSON), the one waiting to be sent, and the request under way. */
  #savedJson = '';
  #saveTimer: ReturnType<typeof setTimeout> | undefined;
  #saveQueued: MapSave | null = null;
  #saving: Promise<void> | null = null;
  readonly #age = signal<LearnerAge>('teen');
  readonly #job = signal<LearnerJob>('none');
  /** The studio's tab (W.studioTab), kept between openings. */
  readonly #studioTab = signal<StudioTab>('look');
  /** A choice in the studio or the sound settings changed the page since the overlay opened (W.dirty): closing it
   *  draws the page again. */
  #dirty = false;
  readonly #detail = signal<MapDetail>(readDetail());
  readonly #toast = signal<Toast | null>(null);
  /** The clock the weather and the time of day were last read at (book.js read it at every render). */
  readonly #now = signal(new Date());
  readonly #weather = signal<WeatherState>(this.#startWeather());
  readonly #time = signal<MapTime>(this.#startTime());
  readonly #festive = signal<Festive>(this.#startFestive());
  /** Counts the times the world was entered: each visit draws the map afresh, without the growth of the last one. */
  readonly #visit = signal(0);
  /** Presses on Podi in the greeting card (W.poke): each one plays the next animation. */
  readonly #poke = signal(0);
  /** A progress preview is not a milestone: the next drawing announces opened regions but plays no cinematic. */
  #quietMilestone = false;
  /** The ?done= / ?stage= preview is applied once, the first time the world is shown. */
  #previewApplied = false;
  /**
   * The current checkpoint is scrolled into view the next time the Learn tab is drawn (core.js S.scrolled): on
   * entering the world, after a tab change and after a progress preview; never with ?noscroll.
   */
  #scrolled = false;
  readonly #scrollAsks = signal(0);
  readonly #overlay = signal<OverlayState | null>(null);
  /** The last overlay kind, which the overlay host keeps after closing (core.js host.dataset.kind). */
  readonly #overlayKind = signal<MapOverlay['type'] | null>(null);
  readonly #session = signal<LessonSession | null>(null);
  /** The progress after the lesson just completed: the reward screen shows it, the page once the overlay closes. */
  readonly #completed = signal<MapProgress | null>(null);
  #completedFrom: number | null = null;
  /** The checkpoint the marker walks from in this drawing (core.js S.markerFrom). */
  readonly #markerFrom = signal<number | null>(null);
  /** Treasures found, as the page shows them (a discovery shows once its sheet closes), and items owned. */
  readonly #found = signal<ReadonlySet<string>>(new Set());
  readonly #foundNow = signal<ReadonlySet<string> | null>(null);
  readonly #owned = signal<ReadonlySet<string>>(new Set());
  /** The treasure just discovered (W.openedNow): its chest opens in the drawing after its sheet closes. */
  #openedNow: string | null = null;
  readonly #opening = signal<string | null>(null);
  readonly #camera = signal<MapCamera | null>(null);
  /** Podi's evolution sheet is open (W.evoOpen). */
  #evoOpen = false;
  /** The walk that waits for Podi's evolution after a lesson (W.pendingWalk): from, to. */
  #pendingWalk: readonly [number, number] | null = null;
  /** The drawing after a lesson keeps the marker on the lesson finished while Podi evolves first. */
  readonly #walkHeld = signal(false);
  /** That drawing asks for the evolution sheet (opened 450 ms later, at once with reduced motion). */
  #evoDue = false;
  /** Podi has just evolved: the marker shows it in the drawing after the sheet closes (W.justEvolved). */
  readonly #evolved = signal(false);
  /** The bridge cinematic is open (W.cine); its shot and end change without drawing it again. */
  readonly #cineOpen = signal(false);
  #cine: CineState = { id: 'bridge', shot: 'b', end: true };
  /** The progress before the lesson just completed (whether it completed the bridge, the major milestone). */
  #completedBefore: MapProgress | null = null;
  /** The id of the element that opened the overlay, which gets focus back when it closes. */
  #lastFocus: string | null = null;
  /** Talk was opened from its card (not from the roleplay hub). */
  #talkFromCard = true;
  #toastTimer: ReturnType<typeof setTimeout> | undefined;

  readonly load = this.#load.asReadonly();
  readonly lessons = this.#lessons.asReadonly();
  readonly lang = this.#lang.asReadonly();
  readonly screen = this.#screen.asReadonly();
  readonly tab = this.#tab.asReadonly();
  readonly labStage = this.#labStage.asReadonly();
  readonly calm = this.#calm.asReadonly();
  readonly motionOn = this.#motionOn.asReadonly();
  readonly deviceReduce = this.#deviceReduce.asReadonly();
  readonly outfit = this.#outfit.asReadonly();
  readonly avatar = this.#avatar.asReadonly();
  /** The learner's name as the page shows it. */
  readonly name = this.#shownName.asReadonly();
  readonly age = this.#age.asReadonly();
  readonly job = this.#job.asReadonly();
  readonly studioTab = this.#studioTab.asReadonly();
  readonly detail = this.#detail.asReadonly();
  readonly toast = this.#toast.asReadonly();
  readonly weather = this.#weather.asReadonly();
  readonly festive = this.#festive.asReadonly();
  readonly visit = this.#visit.asReadonly();
  readonly poke = this.#poke.asReadonly();
  readonly overlay = this.#overlay.asReadonly();
  readonly found = this.#found.asReadonly();
  readonly owned = this.#owned.asReadonly();
  /** The chest drawn opening in this drawing, or null. */
  readonly opening = this.#opening.asReadonly();
  readonly camera = this.#camera.asReadonly();
  readonly walkHeld = this.#walkHeld.asReadonly();
  readonly evolved = this.#evolved.asReadonly();
  /** The evolution waiting to play, or the Design Lab's replay of one. */
  readonly evolution = computed(() => this.#growth().evo);
  readonly cineOpen = this.#cineOpen.asReadonly();
  /** Closing the overlay redraws the page: after a reward screen, or a treasure's sheet (W.dirty). */
  readonly overlayRedraws = computed(() => {
    const type = this.#overlay()?.overlay.type;
    return (
      !!this.#session()?.done ||
      type === 'spot' ||
      (type === 'evo' && !this.#growth().evo?.preview) ||
      ((type === 'studio' || type === 'audio') && this.#dirty)
    );
  });
  readonly overlayKind = this.#overlayKind.asReadonly();
  readonly session = this.#session.asReadonly();
  readonly markerFrom = this.#markerFrom.asReadonly();
  /** The progress the overlay shows: the completed lesson's on the reward screen, else the page's. */
  readonly overlayProgress = computed(() => this.#completed() ?? this.progress());
  /** Counts the requests to scroll the current checkpoint into view (see takeScroll()). */
  readonly scrollAsks = this.#scrollAsks.asReadonly();
  /** The time of day chosen in the Design Lab or with the time button ('auto' follows the sun). */
  readonly time = this.#time.asReadonly();

  /** The weather now: simulated, or the condition and season chosen in the Design Lab, with the time of day. */
  readonly weatherNow = computed(() => current(this.#weather(), this.#now()));
  /** The map's time of day: the learner's choice, else the simulated sunrise and sunset of the city. */
  readonly timeNow = computed((): Phase => {
    const time = this.#time();
    return time !== 'auto' ? time : this.weatherNow().phase;
  });

  /** The progress; a new account's until the lessons and what the account saved arrive. */
  readonly progress = computed(() => this.#progress() ?? startProgress(this.#lessons()));
  /** Calm mode, or the device's reduced-motion request unless the learner turned animations on. */
  readonly reduced = computed(() => this.#calm() || (this.#deviceReduce() && !this.#motionOn()));
  /** The form of Podi the learner has seen (the egg before the world was first shown). */
  readonly podiStage = computed(() => this.#growth().seen ?? 0);
  readonly doneCount = computed(() => doneCount(this.#lessons(), this.progress()));
  readonly lessonCount = computed(() => lessonCount(this.#lessons()));
  readonly progressPercent = computed(() => progressPercent(this.#lessons(), this.progress()));
  readonly bridge = computed(() => bridgeCount(this.#lessons(), this.progress()));
  /** The note on the Learn tab: the device's reduced-motion request alone keeps the map still. */
  readonly motionNote = computed(() => this.#deviceReduce() && !this.#motionOn() && !this.#calm());
  readonly currentLesson = computed(
    () => this.#lessons()[currentIndex(this.#lessons(), this.progress())] ?? null,
  );
  /** Checkpoints cleared, the level test included (Podi grows with them). */
  readonly cleared = computed(() => clearedCount(this.#lessons(), this.progress()));
  /** Podi's line on the greeting card (core.js podiLine): home, the next lesson, or all done. */
  readonly podiLine = computed(() => this.#podiLine(this.progress()));
  /** Podi's line on the reward screen, after the lesson just completed. */
  readonly overlayPodiLine = computed(() => this.#podiLine(this.overlayProgress()));

  /** What the account keeps of this visit (see map-save.ts). */
  readonly #document = computed((): MapSave => {
    const held = this.#beforePreview();
    return {
      v: MAP_SAVE_VERSION,
      progress: held ? held.progress : this.progress(),
      podiSeen: held ? held.podiSeen : this.#growth().seen,
      found: [...this.#found()],
      owned: [...this.#owned()],
      avatar: this.#avatar(),
      name: this.#typedName(),
      age: this.#age(),
      job: this.#job(),
      outfit: this.#outfit(),
    };
  });

  constructor() {
    this.#destroyRef.onDestroy(() => {
      clearTimeout(this.#toastTimer);
      // The page closes: what waits is sent now.
      void this.saved();
    });
    effect(() => {
      const document = this.#document();
      if (!this.#saveReady()) return;
      untracked(() => {
        this.#queueSave(document);
      });
    });
    this.#fetch();
  }

  /** The account is leaving (signed out or deleted): nothing more is saved in this visit. */
  stopSaving(): void {
    this.#saveReady.set(false);
    clearTimeout(this.#saveTimer);
    this.#saveTimer = undefined;
    this.#saveQueued = null;
  }

  /** Sends what waits to be saved and resolves once the account has it (before signing out, and when the page closes). */
  async saved(): Promise<void> {
    clearTimeout(this.#saveTimer);
    this.#saveTimer = undefined;
    this.#send();
    while (this.#saving) await this.#saving;
  }

  /** The interface text in the current language. */
  t(key: MapCopyKey, ...args: readonly (string | number)[]): string {
    return translate(this.#lang(), key, ...args);
  }

  retry(): void {
    this.#fetch();
  }

  /** The device's reduced-motion request (the document service follows the media query). */
  setDeviceReduce(reduce: boolean): void {
    this.#deviceReduce.set(reduce);
  }

  setLang(lang: string): boolean {
    if (lang !== 'hu' && lang !== 'ro') return false;
    this.#lang.set(lang);
    // The prototype redrew the page and the overlay: the page shows a completed lesson's progress and the treasures
    // found from now on.
    this.#commitCompleted(false);
    this.#commitFound();
    this.#redrawOverlay();
    return true;
  }

  /** A checkpoint was pressed: its sheet opens (core.js open). `focusId` gets focus back when it closes. */
  openSheet(key: string, focusId: string | null): void {
    if (!this.#lessons().some((l) => l.key === key)) return;
    this.#lastFocus = focusId;
    this.#show({ type: 'sheet', id: key });
  }

  /** The sheet's start button; a locked lesson does not start. Returns whether it started. */
  startLesson(key: string): boolean {
    const session = startLesson(this.#lessons(), this.progress(), key);
    if (!session) return false;
    this.#session.set(session);
    this.#show({ type: 'lesson' });
    return true;
  }

  /** An answer option, pressed (a press after a miss clears the "try again") or chosen with its number key. */
  pickOption(v: string, byKey = false): boolean {
    const s = this.#session();
    if (s?.phase !== 'answer' || s.done) return false;
    this.#session.set(byKey ? { ...s, pick: v } : pick(s, v));
    this.#redrawOverlay();
    return true;
  }

  /** What is typed in the answer field (no redraw). */
  typeAnswer(v: string): void {
    const s = this.#session();
    if (s && !s.done) this.#session.set(typeAnswer(s, v));
  }

  /** Checks the answer. A first miss makes Podi encourage the learner. */
  checkAnswer(): FeedbackKind | 'empty' | null {
    const s = this.#session();
    if (!s || s.done || s.phase !== 'answer') return null;
    const { session, outcome } = check(s);
    if (outcome === 'empty') return outcome;
    this.#session.set(session);
    this.#redrawOverlay(outcome === 'retry');
    return outcome;
  }

  /** The next question, or the lesson's completion and its reward screen. */
  nextQuestion(): 'question' | 'done' | null {
    const s = this.#session();
    if (!s || s.done || s.phase !== 'feedback') return null;
    const moved = next(s);
    if (!isFinished(moved)) {
      this.#session.set(moved);
      this.#redrawOverlay();
      return 'question';
    }
    const done = completeLesson(this.#lessons(), this.progress(), moved);
    this.#completedBefore = this.progress();
    this.#session.set(done.session);
    this.#completed.set(done.progress);
    this.#completedFrom = done.markerFrom;
    this.#show({ type: 'lesson' });
    return 'done';
  }

  /**
   * Closes the overlay. After a reward screen the page shows the new progress and the marker walks from the lesson
   * just finished. Returns the element to focus and whether a lesson was completed.
   */
  closeOverlay(): { focus: string | null; completed: boolean; cine: boolean; talk: boolean } {
    const talk = this.#overlay()?.overlay.type === 'talk' && this.#talkFromCard;
    const completed = this.#session()?.done ?? false,
      spot = this.#overlay()?.overlay.type === 'spot',
      evo = this.#evoOpen,
      cine = this.#cineOpen();
    this.#overlay.set(null);
    this.#session.set(null);
    this.#dirty = false;
    this.#commitCompleted(true);
    if (spot) {
      this.#commitFound();
      this.#opening.set(this.#openedNow);
      this.#openedNow = null;
      // The camera eases back from the chest.
      this.#camera.update((c) => c && { ...c, peek: false });
    }
    if (evo) this.#finishEvolution();
    if (cine) {
      // bridge-cinematic.js endCine(): the camera returns from the zoom.
      this.#cineOpen.set(false);
      this.#camera.update((c) => c && { ...c, zoom: false });
    }
    return { focus: talk ? null : this.#lastFocus, completed, cine, talk };
  }

  /**
   * The bridge cinematic (bridge-cinematic.js startCine()'s go()): only on the world, with no other overlay open.
   * With reduced motion it shows its final frame only. Returns whether it opened.
   */
  openCinematic(): boolean {
    if (this.#overlay() || this.#screen() !== 'world') return false;
    const red = this.reduced();
    this.#cine = { id: 'bridge', shot: red ? 'b' : 'a', end: red };
    this.#cineOpen.set(true);
    this.#lastFocus = null;
    this.#show({ type: 'cine', id: 'bridge' });
    return true;
  }

  /** The cinematic's state now (read when it is drawn; its timeline changes it without a redraw). */
  cinematic(): CineState {
    return this.#cine;
  }

  /** The cinematic's timeline: the second shot, then the end. */
  cineShot(shot: 'b'): void {
    this.#cine = { ...this.#cine, shot };
  }
  cineEnd(): void {
    this.#cine = { ...this.#cine, end: true };
  }

  /** The camera zooms onto the learner's marker (at its CSS left and top) before the cinematic. */
  zoomTo(zx: string, zy: string): void {
    this.#camera.set({ zx, zy, peek: false, zoom: true });
  }

  /** The jump button stays hidden while a walk waits for Podi's evolution or a cinematic plays (book.js ctaCheck()). */
  travelPaused(): boolean {
    return this.#pendingWalk !== null || this.#cineOpen();
  }

  /**
   * A chest was pressed (book.js spot()): the treasure is found (and its item owned), the map leans towards it and its
   * sheet opens. A first discovery opens the chest once the sheet closes.
   */
  discover(id: string, focusId: string | null): boolean {
    const t = treasureById(id);
    if (!t) return false;
    const found = this.#foundNow() ?? this.#found();
    if (!found.has(id)) this.#openedNow = id;
    this.#foundNow.set(new Set([...found, id]));
    const item = t.item;
    if (item) this.#owned.update((o) => new Set([...o, item[1]]));
    if (!this.reduced() && !this.#camera()?.peek)
      this.#camera.set({
        zx: `${String(rd((t.btn[0] / MW) * 100))}%`,
        zy: `${String(rd((t.btn[1] / MH) * 100))}%`,
        peek: true,
      });
    this.#lastFocus = focusId;
    this.#show({ type: 'spot', id });
    return true;
  }

  /** The element that opened the overlay. */
  overlayFocus(): string | null {
    return this.#lastFocus;
  }

  /**
   * Podi's evolution sheet (companion-growth.js openEvo()): only for an evolution waiting, when no other overlay is
   * open. Returns whether it opened.
   */
  openEvolution(): boolean {
    if (!this.#growth().evo || this.#evoOpen || this.#overlay()) return false;
    this.#evoOpen = true;
    this.#lastFocus = null;
    this.#show({ type: 'evo' });
    return true;
  }

  /** The Design Lab's replay of the evolution into `stage`; it changes nothing. */
  previewEvolution(stage: string): boolean {
    const to = Number(stage);
    if (this.#evoOpen || !Number.isInteger(to) || to < 1 || to > 5) return false;
    this.#growth.update((g) => ({ ...g, evo: { from: to - 1, to, preview: true } }));
    return this.openEvolution();
  }

  /** The Design Lab's growth stage: the lesson count where that form first appears, Podi in it at once. */
  previewPodiStage(stage: string): void {
    const k = Number(stage),
      lessons = this.#lessons();
    if (!Number.isInteger(k) || k < 0 || k >= FIRST_AT.length || !lessons.length) return;
    const n = FIRST_AT[k as 0 | 1 | 2 | 3 | 4 | 5];
    this.#holdSavedProgress();
    this.#quietMilestone = true;
    this.#progress.set(applyDone(lessons, this.progress(), n));
    this.#markerFrom.set(null);
    this.#labStage.set(null);
    this.#growth.update((g) =>
      syncGrowth({ ...g, stageJump: true }, clearedCount(lessons, this.progress())),
    );
    this.#askScroll();
  }

  /** Whether the drawing just made asked for Podi's evolution (after a lesson); asking answers it. */
  takeEvolutionDue(): boolean {
    const due = this.#evoDue;
    this.#evoDue = false;
    return due;
  }

  /** Whether an evolution is waiting on its own (no walk waits for it, no sheet is open). */
  evolutionWaiting(): boolean {
    const evo = this.#growth().evo;
    return !!evo && !evo.preview && !this.#pendingWalk && !this.#evoOpen && !this.#overlay();
  }

  /** After each redraw Podi catches up with the progress (book.js syncDragon(), in every render of the world). */
  afterRedraw(): void {
    this.#shownName.set(this.#name);
    const lessons = this.#lessons();
    if (this.#screen() !== 'world' || !lessons.length) return;
    this.#growth.update((g) => syncGrowth(g, clearedCount(lessons, this.progress())));
  }

  /** "Wear it" on a cosmetic treasure's sheet: the item goes on, the sheet closes, a toast says so. */
  wear(id: string): boolean {
    const item = treasureById(id)?.item;
    if (!item) return false;
    const [slot, v] = item;
    this.#owned.update((o) => new Set([...o, v]));
    this.#avatar.update((a) => clean({ ...a, [slot]: v }));
    this.closeOverlay();
    this.showToast(this.t('unlocked', this.t(`v_${v}`)));
    return true;
  }

  /**
   * "Talk with Podi" opens (core.js talk()): from its card, whose button gets focus back when it closes, or from the
   * roleplay hub (`focusId`, an element that is gone by then).
   */
  openTalk(focusId: string | null = null): void {
    this.#talkFromCard = focusId === null;
    this.#lastFocus = focusId;
    this.#show({ type: 'talk' });
  }

  /** The roleplay hub opens (PODRP.open()); focus returns to the dock's Podi button when it closes. */
  openRoleplay(): void {
    this.#lastFocus = null;
    this.#show({ type: 'rp' });
  }

  /** The sound and animation settings open (audio-settings.js audio()); `focusId` gets focus back when they close. */
  openAudio(focusId: string): void {
    this.#lastFocus = focusId;
    this.#show({ type: 'audio' });
  }

  /** The sound settings changed: their sheet is drawn again (rerenderAudio()). Returns whether it is open. */
  redrawAudio(): boolean {
    if (this.#overlay()?.overlay.type !== 'audio') return false;
    this.#redrawOverlay();
    return true;
  }

  /**
   * The avatar studio opens (book.js studio()) on the tab it was left on; `focusId` gets focus back when it closes.
   * Returns whether it opened.
   */
  openStudio(focusId: string): boolean {
    if (this.#overlay()) return false;
    this.#lastFocus = focusId;
    this.#show({ type: 'studio' });
    return true;
  }

  /** The learner's name as the studio draws it (the field and the character's label). */
  learnerName(): string {
    return this.#name;
  }

  /** A studio tab was chosen. */
  setStudioTab(tab: string): boolean {
    const found = STUDIO_TABS.find((k) => k === tab);
    if (!found) return false;
    this.#studioTab.set(found);
    this.#studioChanged();
    return true;
  }

  /**
   * A look, colour, piece of clothing or extra was chosen (book.js av()): `raw` is the option's value as the button
   * carries it, a palette index in digits or a key. A cosmetic still to be found only says so.
   */
  chooseLook(slot: keyof AvatarConfig, raw: string): boolean {
    const v = /^\d+$/.test(raw) ? Number(raw) : raw;
    if (isLocked(v, this.#owned())) {
      this.showToast(this.t('lockedFind'));
      return false;
    }
    this.#avatar.update((a) => clean({ ...a, [slot]: v }));
    this.#studioChanged();
    return true;
  }

  /** Whether a studio option waits to be found on the map (choosing it only says so). */
  lookLocked(raw: string): boolean {
    return isLocked(/^\d+$/.test(raw) ? Number(raw) : raw, this.#owned());
  }

  setAge(age: string): boolean {
    const found = AGES.find((k) => k === age);
    if (!found) return false;
    this.#age.set(found);
    this.#studioChanged();
    return true;
  }

  setJob(job: string): boolean {
    const found = JOBS.find((k) => k === job);
    if (!found) return false;
    this.#job.set(found);
    this.#studioChanged();
    return true;
  }

  /** The studio's shuffle: a random look from the options the learner may wear. */
  shuffleLook(random: () => number = Math.random): void {
    this.#avatar.set(randomLook(this.#owned(), random));
    this.#studioChanged();
  }

  /**
   * The name field changed (book.js input handler): spaces collapse, at most 16 characters, and an empty name is the
   * default one. Nothing is drawn again; the page shows the name from its next drawing on. Returns the name kept.
   */
  typeName(value: string): string {
    this.#name = cleanName(value) || this.#defaultName;
    this.#typedName.set(this.#name);
    return this.#name;
  }

  /**
   * A redraw starts (the prototype rebuilt the page): the marker is drawn where it stands, a chest that opened is a
   * keepsake now, and a camera that eased back leaves no trace.
   */
  settleMarker(): void {
    this.#markerFrom.set(null);
    this.#walkHeld.set(false);
    this.#evolved.set(false);
    this.#opening.set(null);
    if (this.#camera()?.peek === false) this.#camera.set(null);
  }

  setTab(tab: string): void {
    if (!isTab(tab)) return;
    this.#tab.set(tab);
    this.#askScroll();
  }

  /**
   * Whether the Learn tab just drawn should scroll the current checkpoint into view; asking answers it. Any drawing of
   * the Learn tab answers it, so it is asked again only by an entry, a tab change or a preview.
   */
  takeScroll(): boolean {
    if (this.#scrolled) return false;
    this.#scrolled = true;
    return !this.#query.has('noscroll');
  }

  showWorlds(): void {
    this.#screen.set('worlds');
    this.#tab.set('learn');
  }

  /** Enters a world; only Română de la 0 is open. Returns whether it was entered. */
  enterWorld(id: string): boolean {
    if (id !== 'ro0') return false;
    this.#screen.set('world');
    this.#visit.update((n) => n + 1);
    this.#showWorld();
    this.#askScroll();
    return true;
  }

  setOutfit(outfit: string): void {
    if (isOutfit(outfit)) this.#outfit.set(outfit);
  }

  /**
   * The Profile tab's Calm switch, which shows the effective state: turning it off while the device asks for less
   * motion is the learner's explicit "animations on". The choice is saved.
   */
  toggleCalm(): void {
    if (this.reduced()) {
      this.#calm.set(false);
      if (this.#deviceReduce()) this.#motionOn.set(true);
    } else this.#calm.set(true);
    saveMotion(this.#calm() ? 'calm' : this.#motionOn() ? 'on' : 'auto');
    this.showToast(`${this.t('calm')}: ${this.reduced() ? 'ON' : 'OFF'}`);
  }

  /** The map note's "animations on": the learner overrides the device's reduced-motion request. Saved. */
  allowMotion(): void {
    this.#calm.set(false);
    this.#motionOn.set(true);
    saveMotion('on');
    this.showToast(`${this.t('calm')}: OFF`);
  }

  /**
   * The settings sheet's animations (audio-settings.js motionmode): Automatic (the device decides), Rich (on, despite
   * the device's reduced-motion request, and the full map detail) or Calm (still). Saved; the page and the sheet are
   * drawn again, and once more when the sheet closes. Returns whether `mode` is one of the three.
   */
  setMotionMode(mode: string): boolean {
    if (mode === 'calm') {
      this.#calm.set(true);
      this.#motionOn.set(false);
      saveMotion('calm');
    } else if (mode === 'rich') {
      this.#calm.set(false);
      this.#motionOn.set(true);
      saveMotion('on');
      if (this.#detail() === 'lite') this.setDetail('rich');
    } else if (mode === 'auto') {
      this.#calm.set(false);
      this.#motionOn.set(false);
      saveMotion('auto');
    } else return false;
    this.#dirty = true;
    this.#redrawOverlay();
    this.showToast(
      `${this.t('motionLbl')}: ${this.t(mode === 'calm' ? 'mo_calm' : mode === 'rich' ? 'mo_rich' : 'mo_auto')}`,
    );
    return true;
  }

  /** The animation setting as the sheet shows it: Calm, Rich (animations on), or Automatic. */
  readonly motionMode = computed(() =>
    this.#calm() ? 'calm' : this.#motionOn() ? 'rich' : 'auto',
  );

  /** The Design Lab frame's calm switch (not saved, as before). */
  setCalm(calm: boolean): void {
    this.#calm.set(calm);
  }

  /** The map's time button: the next time of day after the one shown (dawn, day, dusk, night). */
  cycleTime(): void {
    this.#now.set(new Date());
    const shown = this.timeNow();
    this.#time.set(nth(PHASES, (PHASES.indexOf(shown) + 1) % PHASES.length));
  }

  /** The Design Lab's time of day: 'auto' or one of the four. */
  setTime(time: string): void {
    if (time === 'auto') this.#time.set('auto');
    else {
      const phase = PHASES.find((p) => p === time);
      if (phase) this.#time.set(phase);
    }
  }

  /** The Design Lab's weather controls: automatic or chosen weather, condition, season, city and live weather. */
  setWeatherMode(mode: string): void {
    this.#updateWeather((st, now) => setMode(st, mode, now));
  }
  setCondition(condition: string): void {
    this.#updateWeather((st, now) => setCondition(st, condition, now));
  }
  setSeason(season: string): void {
    this.#updateWeather((st, now) => setSeason(st, season, now));
  }
  setCity(id: string): void {
    this.#updateWeather((st, now) => setCity(st, id, now));
  }
  toggleLiveWeather(): void {
    this.#updateWeather((st, now) => setLiveOptIn(st, !st.liveOptIn, now));
  }

  setFestive(festive: string): void {
    if (festive === 'auto' || festive === 'on' || festive === 'off') this.#festive.set(festive);
  }

  /** The map's detail level; saved. */
  setDetail(detail: string): void {
    const d: MapDetail = detail === 'lite' ? 'lite' : 'rich';
    this.#detail.set(d);
    saveDetail(d);
  }

  /** The Design Lab's progress preview (book.js applyStage): the progress of that point, Podi at its form. */
  previewStage(stage: string): void {
    const lessons = this.#lessons();
    if (!isPreset(stage) || !lessons.length) return;
    this.#holdSavedProgress();
    this.#quietMilestone = true;
    this.#progress.set(applyStagePreset(lessons, this.progress(), stage));
    this.#markerFrom.set(null);
    this.#labStage.set(stage);
    this.#growth.update((g) =>
      syncGrowth({ ...g, stageJump: true }, clearedCount(lessons, this.progress())),
    );
    this.#askScroll();
  }

  /** Whether the drawing just made follows a preview (no cinematic for it); read once per drawing. */
  takeQuietMilestone(): boolean {
    const quiet = this.#quietMilestone;
    this.#quietMilestone = false;
    return quiet;
  }

  /** A press on Podi in the greeting card. */
  pokePodi(): void {
    this.#poke.update((n) => n + 1);
  }

  /** The weather service's refresh (every 30 minutes while the page is visible): the simulation for now. */
  refreshWeather(): void {
    const now = new Date();
    this.#now.set(now);
    this.#weather.update((st) => refresh(st, now));
  }

  /** The page became visible again: an opt-in to live weather retries it, which falls back to the simulation. */
  wakeWeather(): void {
    if (this.#weather().liveOptIn) this.refreshWeather();
  }

  /** The concept-only buttons: "coming in the real product". */
  conceptOnly(): void {
    this.showToast(this.t('conceptToast'));
  }

  showToast(text: string): void {
    clearTimeout(this.#toastTimer);
    this.#toast.update((toast) => ({ text, on: true, seq: (toast?.seq ?? 0) + 1 }));
    this.#toastTimer = setTimeout(() => {
      this.#toast.update((toast) => toast && { ...toast, on: false });
    }, TOAST_MS);
  }

  #podiLine(progress: MapProgress): string {
    const status = progress.status;
    if (status['l4'] === 'current') return this.t('podiHome');
    const next = this.#lessons().find((l) => status[l.key] === 'current');
    return next ? this.t('podiNext', next.title[this.#lang()]) : this.t('podiAllDone');
  }

  #commitFound(): void {
    const found = this.#foundNow();
    if (!found) return;
    this.#foundNow.set(null);
    this.#found.set(found);
  }

  #show(overlay: MapOverlay): void {
    this.#overlay.update((o) => ({ overlay, enter: true, cheer: false, draw: (o?.draw ?? 0) + 1 }));
    this.#overlayKind.set(overlay.type);
  }

  /** A studio choice: the page and the studio are drawn again (book.js rerenderStudio()). */
  #studioChanged(): void {
    this.#dirty = true;
    this.#redrawOverlay();
  }

  /** The overlay is drawn again: its entrance and Podi's encouragement end (unless this drawing encourages). */
  #redrawOverlay(cheer = false): void {
    this.#overlay.update((o) => o && { ...o, enter: false, cheer, draw: o.draw + 1 });
  }

  /** The completed lesson's progress becomes the page's; with `walk`, the marker walks from the lesson finished. */
  #commitCompleted(walk: boolean): void {
    const done = this.#completed();
    if (done) {
      this.#completed.set(null);
      this.#progress.set(done);
      this.#growth.update((g) => syncGrowth(g, clearedCount(this.#lessons(), done)));
    }
    if (walk) {
      const from = this.#completedFrom;
      this.#markerFrom.set(from);
      this.#completedFrom = null;
      // Podi grows first, then travels in the new form (companion-growth.js walkD()); not when the lesson completed
      // the bridge, whose milestone plays first.
      const before = this.#completedBefore,
        lessons = this.#lessons(),
        evo = this.#growth().evo;
      this.#completedBefore = null;
      const bridge =
        !!before &&
        bridgeCount(lessons, before).built < PLANKS &&
        bridgeCount(lessons, this.progress()).built >= PLANKS;
      if (from !== null && evo && !evo.preview && !bridge) {
        this.#pendingWalk = [from, currentIndex(lessons, this.progress())];
        this.#walkHeld.set(true);
        this.#evoDue = true;
      }
    }
  }

  /** The evolution sheet closed (companion-growth.js finishEvo()): Podi takes the new form, then walks on. */
  #finishEvolution(): void {
    const e = this.#growth().evo;
    this.#evoOpen = false;
    this.#growth.update((g) => ({ ...g, evo: null }));
    if (!e || e.preview) return;
    this.#growth.update((g) => ({ ...g, seen: e.to as PodiGrowth['seen'] }));
    this.#evolved.set(true);
    if (this.#pendingWalk) {
      this.#markerFrom.set(this.#pendingWalk[0]);
      this.#pendingWalk = null;
    }
  }

  #askScroll(): void {
    this.#scrolled = false;
    this.#scrollAsks.update((n) => n + 1);
  }

  /** Each time the world is shown: the address preview (once), then Podi catches up with the progress. */
  #showWorld(): void {
    const lessons = this.#lessons();
    if (!lessons.length) return;
    if (!this.#previewApplied) {
      this.#previewApplied = true;
      const done = this.#query.get('done') ?? '';
      const stage = this.#query.get('stage');
      if (/^[0-9]$/.test(done)) {
        this.#holdSavedProgress();
        this.#quietMilestone = true;
        this.#progress.set(applyDone(lessons, this.progress(), Number(done)));
        this.#labStage.set(null);
        this.#growth.update((g) => ({ ...g, stageJump: true }));
      } else if (isPreset(stage)) {
        this.#holdSavedProgress();
        this.#quietMilestone = true;
        this.#progress.set(applyStagePreset(lessons, this.progress(), stage));
        this.#labStage.set(stage);
        this.#growth.update((g) => ({ ...g, stageJump: true }));
      }
    }
    this.#growth.update((g) => syncGrowth(g, clearedCount(lessons, this.progress())));
  }

  /** The weather the visit starts with: simulated, or the condition and season in the address (?wx=, ?season=). */
  #startWeather(): WeatherState {
    const now = this.#now(),
      wx = this.#query.get('wx'),
      season = this.#query.get('season');
    let st = initialWeather(now);
    if (isCondition(wx)) st = setCondition(st, wx, now);
    if (isSeason(season)) st = setSeason(st, season, now);
    return st;
  }

  #updateWeather(change: (st: WeatherState, now: Date) => WeatherState): void {
    const now = new Date();
    this.#now.set(now);
    this.#weather.update((st) => change(st, now));
  }

  #startTime(): MapTime {
    const time = this.#query.get('time');
    return PHASES.find((p) => p === time) ?? 'auto';
  }

  #startFestive(): Festive {
    const festive = this.#query.get('festive');
    return festive === 'on' || festive === 'off' ? festive : 'auto';
  }

  /** The lessons and what the account saved arrive together: the map is never drawn from the seed and then changed. */
  #fetch(): void {
    this.#load.set('loading');
    combineLatest([this.#api.getLessons(), this.#saves.load('map')])
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: ([lessons, raw]) => {
          const saved = parseMapSave(raw);
          this.#lessons.set(lessons);
          if (saved) this.#restore(lessons, saved);
          else this.#progress.set(startProgress(lessons));
          // What was just read is what the account has: only a change from here on is sent.
          this.#savedJson = JSON.stringify(this.#document());
          this.#saveReady.set(true);
          if (this.#screen() === 'world') this.#showWorld();
          this.#load.set('ready');
        },
        error: () => {
          this.#load.set('failed');
        },
      });
  }

  /** The visit continues where the account left the map. */
  #restore(lessons: readonly MapLesson[], saved: MapSave): void {
    const progress = restoreProgress(lessons, saved.progress);
    this.#progress.set(progress);
    // The Lab shows a preset as chosen only when the progress is exactly that preset's.
    this.#labStage.set(matchingPreset(lessons, progress));
    this.#growth.set({ seen: saved.podiSeen as PodiGrowth['seen'], evo: null, stageJump: false });
    this.#found.set(new Set(saved.found.filter((id) => treasureById(id))));
    this.#owned.set(new Set(saved.owned));
    this.#avatar.set(clean(saved.avatar));
    this.#name = cleanName(saved.name) || this.#defaultName;
    this.#shownName.set(this.#name);
    this.#typedName.set(this.#name);
    this.#age.set(AGES.find((k) => k === saved.age) ?? this.#age());
    this.#job.set(JOBS.find((k) => k === saved.job) ?? this.#job());
    this.#outfit.set(OUTFITS.find((k) => k === saved.outfit) ?? this.#outfit());
  }

  /** A Design Lab preview is about to replace the progress: the saved document keeps what was there before. */
  #holdSavedProgress(): void {
    if (this.#beforePreview()) return;
    this.#beforePreview.set({ progress: this.progress(), podiSeen: this.#growth().seen });
  }

  /** A change waits a moment for the ones that follow it, then is sent; one request at a time. */
  #queueSave(document: MapSave): void {
    if (JSON.stringify(document) === this.#savedJson && !this.#saveQueued) return;
    this.#saveQueued = document;
    clearTimeout(this.#saveTimer);
    this.#saveTimer = setTimeout(() => {
      this.#saveTimer = undefined;
      this.#send();
    }, SAVE_DELAY_MS);
  }

  #send(): void {
    const document = this.#saveQueued;
    if (!document || this.#saving) return;
    this.#saveQueued = null;
    const json = JSON.stringify(document);
    if (json === this.#savedJson) return;
    this.#saving = firstValueFrom(this.#saves.save('map', document))
      .then(() => {
        this.#savedJson = json;
      })
      // Not saved (offline, or the session ended): the next change sends the newer document.
      .catch(() => undefined)
      .finally(() => {
        this.#saving = null;
        if (this.#saveQueued && this.#saveTimer === undefined) this.#send();
      });
  }
}
