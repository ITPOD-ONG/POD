import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  catchError,
  combineLatest,
  EMPTY,
  firstValueFrom,
  from,
  of,
  Subject,
  switchMap,
  tap,
  throwError,
  type Observable,
} from 'rxjs';
import {
  ACCESS_SWITCHES,
  HANDS,
  type AccessSettings,
} from '../../../core/domain/map/accessibility';
import { MAP_TABS, type MapPlace, type MapTab } from '../../../core/domain/map/map-address';
import { labelText } from '../../../core/domain/content-label';
import { isAccountLocale, type AccountLocale } from '../../../core/domain/locale';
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
import {
  CHAPTER_CONTENT,
  resolveContent,
  type ChapterContent,
} from '../../../core/domain/map/chapter-content';
import { nth, type Point } from '../../../core/domain/map/geometry';
import {
  addStudy,
  dayKey,
  goalState,
  studiedOn,
  suggestions,
  type StudyTime,
  type SuggestionTarget,
} from '../../../core/domain/map/learning-goal';
import {
  CATEGORIES,
  lastStep,
  STEP_CONTENT,
  stepCount,
} from '../../../core/domain/map/lesson-path';
import { PATH, type PathRecord, type Statuses } from '../../../core/domain/map/lesson-progress';
import {
  allDone,
  hasPage,
  here,
  lastStone,
  markerDest,
  onMap,
  roadIndex,
  stoneId,
  stoneOf,
  waits,
  type Here,
} from '../../../core/domain/map/path-map';
import { spotAt, treasureById } from '../../../core/domain/map/treasures';
import { MW } from '../../../core/domain/map/world-map';
import { rd } from '../art/draw-kit';
import { COURSE_CONTENT, findLesson } from '../course/course-content';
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
  forgetDevice,
  initialWeather,
  isCondition,
  isSeason,
  LIVE_REFRESH_MS,
  LIVE_RETRY_MS,
  liveFailed,
  placeKey,
  placeOf,
  refresh,
  sameWeather,
  setCity,
  setCondition,
  setDevice,
  setLiveOptIn,
  setMode,
  setSeason,
  wantsLive,
  withLive,
  type Phase,
  type Place,
  type WeatherState,
} from '../../../core/domain/map/weather';
import { clean, DEFAULT, isLocked, randomLook, type AvatarConfig } from '../art/avatar';
import { AuthService } from '../../../core/services/auth.service';
import { InterfaceLocaleService } from '../../../core/services/interface-locale.service';
import { PendingProgressService } from '../../../core/services/pending-progress.service';
import {
  ACCOUNT_CHECK_MIN_MS,
  isStaleSave,
  isTransientFailure,
  ProgressApiService,
  saveRetryDelay,
} from '../../../core/services/progress-api.service';
import { accountCopy } from '../components/account-panel/account.i18n';
import { pathText } from '../lesson-path.i18n';
import { translate, type MapCopyKey } from '../map.i18n';
import { accessCopy } from '../access.i18n';
import { profileCopy, type ProfileCopy } from '../profile.i18n';
import { DeviceLocationService } from './device-location.service';
import { MapLessonsApiService } from './map-lessons-api.service';
import { MapWeatherApiService } from './map-weather-api.service';
import { CHAPTER_PACK } from './chapter-pack';
import {
  MAP_SAVE_VERSION,
  mergeMapSaves,
  parseMapSave,
  restoreProgress,
  type MapSave,
  type SavedPath,
  type SavedSound,
} from './map-save';
import { MAP_WORLD } from './map-world';
import { placeOnArrival } from './map-address.service';
import {
  QUALITIES,
  readDetail,
  readGreeted,
  readMotion,
  readAccess,
  readQuality,
  saveDetail,
  saveAccess,
  saveQuality,
  saveGreeted,
  saveMotion,
  type MapDetail,
  type MapQuality,
  type SavedMotion,
} from './map-preferences';
import { environment } from '../../../../environments/environment';

/** A build that may show the Design Lab (development and the browser tests); a production build never does. */
const labBuild = (): boolean => !environment.production;

/*
 * One visit to the learning map: the state of the prototype's shared core (S) and world (W), and its rules. Provided
 * by the map page. A visit starts from what the account saved (D-039), or from nothing when it has saved nothing (a
 * new account: no lesson done, no XP), and what the learner earns or changes during the visit is saved to the account. A Design Lab progress preview
 * (the address or the Lab's buttons) is only shown: from then on the visit's lessons, its learning path and Podi's
 * form are not saved.
 *
 * The account is the truth on every device (D-040): each save says which revision of the account's document the
 * visit last saw, and when another device saved meanwhile the visit continues from the account's document (see
 * refresh() and takeAccount()).
 *
 * With no network the learner plays on (D-041). Every change is written to the device at once (the pending record)
 * and removed when the account has it: it is sent again with growing pauses, at once when the network returns, and
 * by the next visit if the page was closed first. If another device saved meanwhile, what both earned is kept
 * (mergeMapSaves). The learner's settings (sound, animations, detail) are part of the saved document.
 *
 * The map also opens with no network (D-042): the device keeps the account's document as the visit last knew it
 * (the snapshot), and a visit that cannot read the account starts from that, and from what an earlier visit left
 * unsent. The lessons then come from the service worker's copy. When the server can be reached, the visit goes on
 * as after any outage.
 * Only the page's document service touches the DOM.
 */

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
/** The avatar studio's tabs: look, clothes and extras ("about me" was removed, D-069). */
export const STUDIO_TABS = ['look', 'clothes', 'extras'] as const;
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
  | { type: 'cat'; id: string }
  | { type: 'chapter'; id: string; tab: ChapterTab | null }
  | { type: 'step'; id: string }
  | { type: 'hello' }
>;
/** A lesson of the course, open over the map: its place on the path and its id in the course pack (D-061). */
export type CourseOpen = Readonly<{ step: string; lesson: string }>;
/** What finishing a course lesson did: recorded on the path, the chapter's reward screen, or a replay (nothing). */
export type CourseOutcome = 'recorded' | 'reward' | 'replay';
/** A chapter's teaching page: its two tabs. */
export type ChapterTab = 'teach' | 'lessons';
/** What counts as learning time while it is open (D-048): a lesson, a teaching page, the talk and the roleplay. */
const STUDY_OVERLAYS: ReadonlySet<MapOverlay['type']> = new Set([
  'lesson',
  'chapter',
  'talk',
  'rp',
]);
/** What the map draws of the learning path in one drawing (null on the classic map). */
export type PathView = Readonly<{
  rec: PathRecord;
  /** Chapters finished in this visit whose stones have not turned mint yet (the wave has not started). */
  held: ReadonlySet<string>;
  /** No sheet covered the map when it was drawn: a held chapter's wave is drawn, paused. */
  clear: boolean;
  /** A sheet covers the map now (the wave waits for it). */
  covered: () => boolean;
  /** The chapter's wave has started: from the next drawing on its stones are simply mint. */
  waveStarted: (cat: string) => void;
  /**
   * Where the marker is drawn before anything moves (lesson-steps.js markerAt()): where a walk sets off from, or the
   * learner's stone; null for the checkpoint the classic map would use.
   */
  start: Point | null;
  /** The learner stands on a stone (the current lesson's), not on a checkpoint. */
  onStone: boolean;
  /** Where the learner will stand (world units): the nameplates keep clear of it. */
  dest: Point;
  /** A lesson was just finished or a chapter started: this drawing walks between these two road points. */
  stepWalk: readonly [number, number] | null;
  /** The walk has started; the next drawing shows the learner where they arrived. */
  takeStepWalk: () => void;
  /**
   * The way of the walk after a lesson, along the drawn road (lesson-steps.js walkTo()): from the chapter's last stone
   * to the next stone or checkpoint; undefined for the classic walk between two checkpoints.
   */
  via: (from: number, to: number) => Point[] | undefined;
}>;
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
  readonly #pending = inject(PendingProgressService);
  readonly #user = inject(AuthService).user();
  /** The account's id: what waits on the device to be sent is kept for this account only. */
  readonly #owner = this.#user?.id ?? null;
  /** The learner's name until they give one in the studio: the account's first name, at a name's longest form. */
  readonly #defaultName = cleanName((this.#user?.firstName ?? '').trim()) || DEFAULT_NAME;
  readonly #destroyRef = inject(DestroyRef);
  readonly #route = inject(ActivatedRoute).snapshot;
  readonly #query = this.#route.queryParamMap;
  /** The world and tab the address named when the visit began (D-059). */
  readonly #arrival = placeOnArrival(this.#route);
  /** The visit's world space: the learning path's map, or the classic map (plain). */
  readonly #ws = inject(MAP_WORLD);
  readonly #courses = inject(COURSE_CONTENT);

  readonly #load = signal<LoadState>('loading');
  readonly #lessons = signal<readonly MapLesson[]>([]);
  /** The interface's language, the same as the sign-in pages'. */
  readonly #locales = inject(InterfaceLocaleService);
  readonly #lang = this.#locales.locale;
  readonly #screen = signal<MapScreen>(this.#arrival.world === null ? 'worlds' : 'world');
  readonly #tab = signal<MapTab>(this.#arrival.world === null ? 'learn' : this.#arrival.tab);
  readonly #progress = signal<MapProgress | null>(null);
  /** The Design Lab progress preview selected (W.stage); null after a ?done= preview. */
  readonly #labStage = signal<StagePreset | null>('start');
  readonly #growth = signal<PodiGrowth>(initialGrowth);
  /**
   * The Design Lab and the map's time and weather controls: an internal tool for the reference scenarios (?lab), never
   * shown to learners and never in a production build. Without it the season, weather and time of day are automatic.
   */
  readonly lab = labBuild() && this.#query.has('lab');
  readonly #calm = signal(this.#query.has('calm') || readMotion() === 'calm');
  readonly #motionOn = signal(readMotion() === 'on');
  /** The animation choice as it is saved (the address's ?calm and the Design Lab frame's switch are not). */
  readonly #savedMotion = signal<SavedMotion>(readMotion());
  /** The sound settings, as the page's sound engine reports them; null on a page without sound. */
  readonly #sound = signal<SavedSound | null>(null);
  /** The account's sound settings, for the sound engine to take over when the map continues from the account. */
  readonly #accountSound = signal<SavedSound | null>(null);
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
  readonly #beforePreview = signal<Pick<MapSave, 'progress' | 'podiSeen' | 'path'> | null>(null);
  /** The saved document was read: from now on changes are saved. */
  readonly #saveReady = signal(false);
  /** The document the account has (as JSON), the one waiting to be sent, and the request under way. */
  #savedJson = '';
  #saveTimer: ReturnType<typeof setTimeout> | undefined;
  #saveQueued: MapSave | null = null;
  #saving: Promise<void> | null = null;
  /** The document of the request under way. */
  #sendingDoc: MapSave | null = null;
  /** The revision of the account's document this visit last read or saved (0: the account had saved nothing). */
  #revision = 0;
  /** The account's document at that revision: what a change is told from when two copies are made one. */
  #accountDoc: MapSave | null = null;
  /** Something waited on the device (the server could not be reached, or an earlier visit left it): the learner
   *  is told when the account has it. */
  #backlog = false;
  /** The visit started from the device's copy, and the account has not been read or saved to since. */
  #unconfirmed = false;
  /** What the map will continue from once an overlay that was open has closed (see closeOverlay()). */
  #incomingTarget: Readonly<{ doc: MapSave; merged: boolean; localJson: string }> | null = null;
  /** Saves in a row that the server could not be reached for: the next one waits longer. */
  #failures = 0;
  /** A save was refused because another device saved first: nothing is sent until the account was read again. */
  #behind = false;
  /** The account's document is being read again, and when that was last asked for by refresh(). */
  #checking: Promise<void> | null = null;
  #checkedAt = Number.NEGATIVE_INFINITY;
  /** The page closed or the account left: nothing is sent again or read again. */
  #closed = false;
  /** What another device saved, until the map continues from it (takeAccount()). Nothing is saved meanwhile. */
  readonly #incoming = signal<Readonly<{ saved: MapSave; revision: number }> | null>(null);
  /**
   * The learning path's record as the account saved it. The classic map (?path=classic) has no path of its own and
   * saves this one back unchanged.
   */
  #loadedPath: SavedPath | undefined;
  /** The language the learner switched the map to (saved with the account); null until they do. */
  readonly #langChoice = signal<AccountLocale | null>(null);
  /**
   * The learner's age group and job or goal, as the account's saved document holds them. Nothing in the interface
   * sets them since the studio's "about me" was removed (D-069): they are read, kept and saved on unchanged, so the
   * document's format stays what it was. The age group still sets the style of Talk with Podi (an internal tool).
   */
  readonly #age = signal<LearnerAge>('teen');
  readonly #job = signal<LearnerJob>('none');
  /** The studio's tab (W.studioTab), kept between openings. */
  readonly #studioTab = signal<StudioTab>('look');
  /** A choice in the studio or the sound settings changed the page since the overlay opened (W.dirty): closing it
   *  draws the page again. */
  #dirty = false;
  readonly #detail = signal<MapDetail>(readDetail());
  /** The graphics quality the learner chose on this device (D-070); the detail above is what it comes to. */
  readonly #quality = signal<MapQuality>(readQuality());
  /** The accessibility options chosen on this device (D-073). */
  readonly #access = signal<AccessSettings>(readAccess());
  readonly #toast = signal<Toast | null>(null);
  /** The device's clock as the weather and the time of day last read it (tick(), and every weather action). */
  readonly #now = signal(new Date());
  /** The learning time of the day it was last added to (D-048); null before any. */
  readonly #study = signal<StudyTime | null>(null);
  /** Since when what is open counts as learning; null while nothing that counts is open, or the page is hidden. */
  #studyFrom: number | null = null;
  /** Changes only when something in it does, so the clock's ticks do not draw the map again. */
  readonly #weather = signal<WeatherState>(this.#startWeather(), { equal: sameWeather });
  readonly #weatherApi = inject(MapWeatherApiService);
  readonly #location = inject(DeviceLocationService);
  /**
   * Asks for the real weather (D-044); an ask replaces the one under way. With `true` the browser may ask the
   * learner for the device's position.
   */
  readonly #liveAsks = new Subject<boolean>();
  /** When the real weather was last asked for (the device's clock, ms). */
  #liveAskedAt = Number.NEGATIVE_INFINITY;
  /** The browser has asked the learner for the position in this visit: it is not asked again by itself. */
  #positionAsked = false;
  readonly #time = signal<MapTime>(this.#startTime());
  readonly #festive = signal<Festive>(this.#startFestive());
  /** Counts the times the world was entered: each visit draws the map afresh, without the growth of the last one. */
  readonly #visit = signal(0);
  /** Presses on Podi in the greeting (W.poke): each one plays the next animation. */
  readonly #poke = signal(0);
  /** This visit has had its chance to greet the learner (D-054): a visit greets once at most, on entry. */
  #greetAsked = false;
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
  /**
   * The learning path (features/lesson-steps.js): which lessons of each chapter are done and which chapters were
   * started on their teaching page. Saved with the account, like the lessons' own progress (D-040); it holds no
   * reward.
   */
  readonly #pathRec = signal<PathRecord>(PATH.fresh());
  /**
   * The chapters' teaching content: the pending placeholders, replaced chapter by chapter by a well-formed content pack
   * if one is loaded. The page still shows only what is approved and sourced.
   */
  readonly chapterContent: Readonly<Record<string, ChapterContent>>;
  /** The chapters' states at the last reconciliation (a chapter finishing since then is new). */
  #pathPrev: Statuses = {};
  /** The chapter whose own lesson (its last) was started through the path. */
  #pathLesson: string | null = null;
  /** The course lesson open over the map (D-061); it is not an overlay: the lesson is a layer of its own. */
  readonly #course = signal<CourseOpen | null>(null);
  /** The address's ?chapter=start and ?steps=N were applied (once). */
  #pathSeeded = false;
  /** Chapters finished just now: their stones turn mint in a short wave, once. */
  readonly #fresh = new Set<string>();
  /**
   * A lesson was just finished or a chapter started: the next drawing walks between these two road points
   * (W.stepWalk). Not a signal: the walk taking it must not draw the map again.
   */
  #stepWalk: readonly [number, number] | null = null;
  /** Talk was opened from its card (not from the roleplay hub). */
  #talkFromCard = true;
  #toastTimer: ReturnType<typeof setTimeout> | undefined;

  readonly load = this.#load.asReadonly();
  readonly lessons = this.#lessons.asReadonly();
  readonly lang = this.#lang;
  readonly screen = this.#screen.asReadonly();
  readonly tab = this.#tab.asReadonly();
  /** Where the learner is, for the address. */
  readonly place = computed((): MapPlace =>
    this.#screen() === 'world' ? { world: 'ro0', tab: this.#tab() } : { world: null },
  );
  readonly labStage = this.#labStage.asReadonly();
  readonly calm = this.#calm.asReadonly();
  readonly motionOn = this.#motionOn.asReadonly();
  readonly deviceReduce = this.#deviceReduce.asReadonly();
  readonly outfit = this.#outfit.asReadonly();
  readonly avatar = this.#avatar.asReadonly();
  /** The learner's name as the page shows it. */
  readonly name = this.#shownName.asReadonly();
  readonly age = this.#age.asReadonly();
  readonly studioTab = this.#studioTab.asReadonly();
  readonly detail = this.#detail.asReadonly();
  readonly quality = this.#quality.asReadonly();
  readonly access = this.#access.asReadonly();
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
    // a path action marks the page dirty together with the record: read it, so an earlier answer is not kept
    this.#pathRec();
    return (
      !!this.#session()?.done ||
      type === 'spot' ||
      (type === 'evo' && !this.#growth().evo?.preview) ||
      ((type === 'studio' || type === 'audio' || type === 'chapter' || type === 'step') &&
        this.#dirty)
    );
  });
  readonly overlayKind = this.#overlayKind.asReadonly();
  /**
   * Another device saved newer progress, which waits for the map to continue from it: the page calls takeAccount()
   * once no overlay is open.
   */
  readonly accountChanged = computed(() => this.#incoming() !== null);
  /** The account's sound settings, which the page's sound engine takes over (null until the account has any). */
  readonly accountSound = this.#accountSound.asReadonly();
  /** The learning path is on the map (every address but ?path=classic). */
  readonly pathOn = !this.#ws.plain;
  readonly pathRecord = this.#pathRec.asReadonly();
  /** The current lesson's stone, while a chapter's lessons are under way. */
  readonly pathHere = computed((): Here | null =>
    this.pathOn ? here(this.#ws, this.#pathRec(), this.progress().status) : null,
  );
  readonly session = this.#session.asReadonly();
  readonly course = this.#course.asReadonly();
  readonly markerFrom = this.#markerFrom.asReadonly();
  /** The progress the overlay shows: the completed lesson's on the reward screen, else the page's. */
  readonly overlayProgress = computed(() => this.#completed() ?? this.progress());
  /** Counts the requests to scroll the current checkpoint into view (see takeScroll()). */
  readonly scrollAsks = this.#scrollAsks.asReadonly();
  /** The time of day chosen in the Design Lab or with the time button ('auto' follows the sun). */
  readonly time = this.#time.asReadonly();

  /**
   * The weather now, with the time of day: the real weather at the device's place (or the chosen city), the estimate
   * while that is not known, or the condition and season chosen in the Design Lab.
   */
  readonly weatherNow = computed(() => current(this.#weather(), this.#now()), {
    equal: sameWeather,
  });
  /** The map's time of day: the learner's choice, else where the device's clock is between sunrise and sunset. */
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
  /** Today's learning time against the daily goal (D-048); a new day starts from zero. */
  readonly studyGoal = computed(() => goalState(studiedOn(this.#study(), dayKey(this.#now()))), {
    equal: (a, b) => a.minutes === b.minutes && a.goal === b.goal,
  });
  /** The next thing on the map and the lesson finished last, each with its length where that is known. */
  readonly #places = computed(() => {
    const lessons = this.#lessons(),
      status = this.progress().status;
    /** A chapter's lesson; its length is known where it has content. */
    const step = (key: string, n: number) => {
      const id = `${key}.${String(n)}`,
        content = STEP_CONTENT[id],
        own =
          content?.kind === 'lesson' ? lessons.find((l) => l.key === content.lesson) : undefined,
        course =
          content?.kind === 'course' ? findLesson(this.#courses.packs, content.lesson) : null;
      return {
        target: { kind: 'step', id, key, n } as const,
        minutes: own?.minutes ?? course?.lesson.minutes ?? null,
      };
    };
    const lesson = (l: MapLesson) => ({
      target: { kind: 'lesson', key: l.key, test: l.kind === 'podium' } as const,
      minutes: l.minutes,
    });
    const onPath = this.pathOn ? PATH.next(this.#pathRec(), status) : null,
      current = lessons.find((l) => status[l.key] === 'current'),
      done = lessons.filter((l) => l.kind !== 'podium' && status[l.key] === 'done').at(-1);
    const next = onPath
      ? onPath.id === null
        ? ({ target: { kind: 'chapter', key: onPath.cat }, minutes: null } as const)
        : step(onPath.cat, onPath.n)
      : current
        ? lesson(current)
        : null;
    return {
      next,
      last: done
        ? this.pathOn && onMap(this.#ws, done.key)
          ? step(done.key, stepCount(done.key))
          : lesson(done)
        : null,
    };
  });
  /**
   * What to learn now, for the Profile tab (D-048): the next thing on the map (a chapter's teaching page, its next
   * lesson, a checkpoint's lesson or the level test) and the lesson finished last, to repeat.
   */
  readonly suggestions = computed(() => {
    const progress = this.progress();
    return suggestions({
      ...this.#places(),
      goal: this.studyGoal(),
      plankToday: progress.week[progress.todayIdx] === 1,
      streak: progress.streak,
    });
  });
  /** The next thing on the map, which the greeting's "Start the lesson" opens (D-054); null once all is done. */
  readonly nextTarget = computed(
    (): SuggestionTarget | null => this.#places().next?.target ?? null,
  );
  /** Checkpoints cleared, the level test included (Podi grows with them). */
  readonly cleared = computed(() => clearedCount(this.#lessons(), this.progress()));
  /** Podi's line in the greeting (core.js podiLine): home, the next lesson, or all done. */
  readonly podiLine = computed(() => this.#podiLine(this.progress()));
  /** Podi's line on the reward screen, after the lesson just completed. */
  readonly overlayPodiLine = computed(() => this.#podiLine(this.overlayProgress()));

  /** What the account keeps of this visit (see map-save.ts). */
  readonly #document = computed((): MapSave => {
    const held = this.#beforePreview();
    // A lesson counts from the moment it is completed, and a treasure from the moment it is found: neither waits
    // for its screen to be closed, which a learner who leaves the app there never does.
    const done = held ? null : this.#completed();
    const path = held ? held.path : this.#pathToSave(done);
    const lang = this.#langChoice();
    const sound = this.#sound();
    const study = this.#study();
    return {
      v: MAP_SAVE_VERSION,
      progress: held ? held.progress : (done ?? this.progress()),
      podiSeen: held ? held.podiSeen : this.#growth().seen,
      found: [...(this.#foundNow() ?? this.#found())],
      owned: [...this.#owned()],
      avatar: this.#avatar(),
      name: this.#typedName(),
      age: this.#age(),
      job: this.#job(),
      outfit: this.#outfit(),
      ...(path ? { path } : {}),
      ...(lang ? { lang } : {}),
      ...(study ? { study } : {}),
      settings: {
        motion: this.#savedMotion(),
        detail: this.#detail(),
        ...(sound ? { sound } : {}),
      },
    };
  });

  constructor() {
    this.#locales.useForVisit(this.#query.get('lang'));
    const pack = resolveContent(CHAPTER_CONTENT, inject(CHAPTER_PACK));
    this.chapterContent = pack.content;
    if (pack.rejected.length) console.warn('POD content pack rejected:', pack.rejected);
    this.#destroyRef.onDestroy(() => {
      clearTimeout(this.#toastTimer);
      // The page closes: what waits is sent now, once.
      void this.saved();
      this.#closed = true;
    });
    this.#liveAsks
      .pipe(
        switchMap((prompt) => this.#readLive(prompt)),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe();
    // The real weather is asked for at once; the device's position only once the map itself is shown.
    this.#askLive(this.#screen() === 'world');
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
    this.#closed = true;
    clearTimeout(this.#saveTimer);
    this.#saveTimer = undefined;
    this.#saveQueued = null;
  }

  /**
   * Sends what waits to be saved and resolves once the account has it, or could not be given it (before signing
   * out, when the page is hidden, and when it closes).
   */
  async saved(): Promise<void> {
    clearTimeout(this.#saveTimer);
    // What the timer would have done later is done now (and waits again if it fails).
    this.#tick();
    while (this.#saving) await this.#saving;
  }

  /**
   * The page is shown again: another device may have saved since. The account is asked, at most once per
   * ACCOUNT_CHECK_MIN_MS, unless this visit has changes of its own on the way (the answer to their save tells).
   */
  refresh(): void {
    if (this.#closed || !this.#saveReady()) return;
    if (this.#behind) {
      void this.#check();
      return;
    }
    if (this.#incoming() || this.#saving || this.#saveQueued) return;
    const now = Date.now();
    if (now - this.#checkedAt < ACCOUNT_CHECK_MIN_MS) return;
    this.#checkedAt = now;
    void this.#check();
  }

  /**
   * The network is back, or the page is shown again: what waits is sent now instead of at its next attempt, and a
   * map that could not be loaded is loaded again.
   */
  reconnect(): void {
    if (this.#closed) return;
    if (this.#load() === 'failed') {
      this.retry();
      return;
    }
    if (!this.#saveReady() || this.#saving) return;
    if (this.#behind || this.#saveQueued) {
      clearTimeout(this.#saveTimer);
      this.#tick();
    }
    // Nothing to send after a start from the device's copy: the account is read, in case another device saved.
    else if (this.#unconfirmed) void this.#check();
  }

  /** The page's sound engine reports its settings (on or off, mute, volumes): they are saved with the account. */
  reportSound(sound: SavedSound): void {
    if (JSON.stringify(sound) !== JSON.stringify(this.#sound())) this.#sound.set(sound);
  }

  /**
   * The map continues from what another device saved (accountChanged): the lessons, the learning path, Podi, the
   * treasures, the character and the settings become the account's. If this visit holds changes the account never
   * received, nothing earned on either device is lost (mergeMapSaves), and the result is saved. Not while an overlay
   * is open: it is taken once the overlay closes. No cinematic plays for a milestone reached on the other device.
   * Returns whether it was taken; the page draws the world again around it.
   */
  takeAccount(): boolean {
    const incoming = this.#incoming();
    if (!incoming || this.#overlay()) return false;
    const target = this.#incomingTarget ?? this.#meet(incoming.saved);
    this.#incoming.set(null);
    this.#incomingTarget = null;
    this.#dropUnsaved();
    this.#pendingWalk = null;
    this.#walkHeld.set(false);
    this.#evoDue = false;
    this.#evoOpen = false;
    this.#camera.set(null);
    this.#opening.set(null);
    this.#markerFrom.set(null);
    this.#beforePreview.set(null);
    this.#fresh.clear();
    this.#stepWalk = null;
    this.#pathLesson = null;
    this.#pathPrev = {};
    this.#quietMilestone = true;
    clearTimeout(this.#saveTimer);
    this.#saveTimer = undefined;
    this.#saveQueued = null;
    const lessons = this.#lessons();
    // First the account's own document, to know it as this visit would save it; then what both have earned.
    this.#restore(lessons, incoming.saved);
    this.#accountDoc = incoming.saved;
    this.#revision = incoming.revision;
    this.#keepSnapshot();
    this.#behind = false;
    this.#failures = 0;
    this.#savedJson = JSON.stringify(this.#document());
    if (target.merged) this.#restore(lessons, target.doc);
    const document = this.#document();
    // What this device had earned beyond the account goes to the account; else nothing waits any more.
    if (JSON.stringify(document) !== this.#savedJson) this.#queueSave(document);
    else this.#keep();
    if (this.#screen() === 'world') this.#showWorld();
    this.#askScroll();
    // The learner is told when something changed for them (not when only this device's changes were sent).
    if (JSON.stringify(document) !== target.localJson)
      this.showToast(accountCopy[this.#lang()].synced);
    return true;
  }

  /** The road point the teal progress line reaches: the current stone, else the current lesson's checkpoint. */
  roadIndex(current: number): number {
    return roadIndex(this.#ws, this.#pathRec(), this.progress().status, current);
  }

  /** The learning path as the map draws it now; null on the classic map. Read once per drawing. */
  pathView(): PathView | null {
    if (!this.pathOn) return null;
    const ws = this.#ws,
      lessons = this.#lessons(),
      progress = this.progress(),
      rec = this.#pathRec(),
      h = this.pathHere(),
      walk = this.#stepWalk,
      from = this.#markerFrom(),
      last = from === null ? undefined : lastStone(ws, lessons[from]?.key ?? '');
    return {
      rec,
      held: new Set(this.#fresh),
      clear: !untracked(this.#overlay) && !untracked(this.#course),
      covered: () => !!untracked(this.#overlay) || !!untracked(this.#course),
      waveStarted: (cat) => {
        this.#fresh.delete(cat);
      },
      start: walk
        ? (ws.ROUTE[walk[0]] ?? null)
        : from !== null
          ? (last?.at ?? null)
          : (h?.w.at ?? null),
      onStone: !!h,
      dest: markerDest(ws, rec, progress.status, currentIndex(lessons, progress)),
      stepWalk: walk,
      takeStepWalk: () => {
        this.#stepWalk = null;
      },
      via: (a, b) => {
        const first = lastStone(ws, lessons[a]?.key ?? '')?.r ?? ws.RIDX[a],
          end = h ? h.w.r : ws.RIDX[b];
        if (first === undefined || end === undefined) return undefined;
        return first !== ws.RIDX[a] || h ? ws.curve(first, end) : undefined;
      },
    };
  }

  /** The learning path's text in the current language. */
  pt(key: Parameters<typeof pathText>[1], ...args: readonly (string | number)[]): string {
    return pathText(this.#lang(), key, ...args);
  }

  /**
   * A chapter's checkpoint was pressed (lesson-steps.js cat): its teaching page once the chapter is unlocked, else the
   * chapter's sheet with its locked lessons.
   */
  openChapter(key: string, focusId: string | null): boolean {
    if (!this.pathOn || !onMap(this.#ws, key)) return false;
    const status = this.progress().status;
    this.#lastFocus = focusId;
    if (hasPage(key) && PATH.chapterState(this.#pathRec(), status, key) !== 'locked')
      this.#show({ type: 'chapter', id: key, tab: null });
    else this.#show({ type: 'cat', id: key });
    return true;
  }

  /** "The chapter's teaching content" on a lesson's sheet: the page opens on that tab; focus returns to the chapter. */
  openChapterPage(key: string, tab: ChapterTab | null): boolean {
    if (!this.pathOn || !hasPage(key) || !onMap(this.#ws, key)) return false;
    this.#lastFocus = `node-${key}`;
    this.#show({ type: 'chapter', id: key, tab });
    return true;
  }

  /** The teaching page's tab changed (no redraw: a playing video keeps playing); the page reopens on it. */
  setChapterTab(tab: ChapterTab): void {
    const o = this.#overlay();
    if (o?.overlay.type === 'chapter') this.#overlay.set({ ...o, overlay: { ...o.overlay, tab } });
  }

  /**
   * Start on the teaching page (lesson-steps.js chstart): lesson 1 opens and the learner walks to it. Nothing is
   * awarded. Returns whether the page may close.
   */
  startChapter(key: string): boolean {
    if (!this.pathOn) return false;
    const status = this.progress().status,
      r = PATH.startChapter(this.#pathRec(), status, key);
    if (!r.ok) return false;
    if (r.first) {
      this.#pathRec.set(r.rec);
      const h = here(this.#ws, r.rec, status),
        from = this.#ws.RIDX[this.#lessons().findIndex((l) => l.key === key)];
      if (h && from !== undefined) {
        this.#stepWalk = [from, h.w.r];
        this.#lastFocus = stoneId(h.id);
      }
      this.#dirty = true;
    }
    return true;
  }

  /**
   * A stone or a lesson's row was pressed (lesson-steps.js step): its sheet opens. Focus returns to the stone when it
   * is the current one on the map, else to the chapter's checkpoint.
   */
  openStep(id: string): boolean {
    const p = PATH.parse(id);
    if (!this.pathOn || !p || !stoneOf(this.#ws, id)) return false;
    this.#lastFocus = this.pathHere()?.id === id ? stoneId(id) : `node-${p.cat}`;
    this.#show({ type: 'step', id });
    return true;
  }

  /**
   * "Mark as done (prototype)" on a pending lesson's sheet (lesson-steps.js stepdone): the lesson is recorded and the
   * learner walks on to the next stone. It awards nothing. A locked lesson only says so; returns whether the sheet
   * may close.
   */
  completeStep(id: string): boolean {
    if (!this.pathOn) return false;
    const status = this.progress().status,
      r = PATH.complete(this.#pathRec(), status, id);
    if (!r.ok) {
      this.showToast(this.pt('stepLockedToast'));
      return false;
    }
    if (r.first) {
      const a = stoneOf(this.#ws, id);
      this.#pathRec.set(r.rec);
      const h = here(this.#ws, r.rec, status);
      if (a && h) {
        this.#stepWalk = [a.r, h.w.r];
        this.#lastFocus = stoneId(h.id);
      }
      this.#dirty = true;
    }
    return true;
  }

  /**
   * Start on a course lesson's sheet (D-061): the lesson opens over the map as a layer of its own. The order is
   * enforced here: the current lesson, or a finished one as a replay. Returns whether it opened; the sheet then closes.
   */
  startCourse(id: string): boolean {
    const content = STEP_CONTENT[id];
    if (!this.pathOn || !PATH.parse(id) || content?.kind !== 'course' || this.#course())
      return false;
    if (!findLesson(this.#courses.packs, content.lesson)) return false;
    if (!PATH.canStart(this.#pathRec(), this.progress().status, id)) {
      this.showToast(this.pt('stepLockedToast'));
      return false;
    }
    this.#course.set({ step: id, lesson: content.lesson });
    this.#trackStudy(this.#overlay()?.overlay.type ?? null);
    return true;
  }

  /** The course lesson was left before its end: nothing is recorded and nothing is awarded. */
  closeCourse(): void {
    if (!this.#course()) return;
    this.#course.set(null);
    this.#trackStudy(this.#overlay()?.overlay.type ?? null);
  }

  /**
   * The course lesson open now was finished (D-061). It closes, and what it did is recorded exactly once:
   *   a lesson before the chapter's last   it is recorded on the path and the learner walks on to the next stone. It
   *                                        awards nothing, as the lessons before a chapter's last never did.
   *   the chapter's closing lesson         the chapter's own completion, unchanged: its reward screen opens with the
   *                                        chapter's XP, plank and medal rules (30 XP the first time, 5 for a replay).
   * The score is shown; it never changes a reward. A lesson that is not open, or is locked, records nothing (null).
   */
  finishCourse(score: Readonly<{ first: number; total: number }>): CourseOutcome | null {
    const open = this.#course();
    if (!open) return null;
    this.#course.set(null);
    this.#trackStudy(this.#overlay()?.overlay.type ?? null);
    const id = open.step,
      p = PATH.parse(id),
      content = STEP_CONTENT[id],
      status = this.progress().status;
    if (!this.pathOn || !p || content?.kind !== 'course') return null;
    if (!content.closes) {
      const r = PATH.complete(this.#pathRec(), status, id);
      if (!r.ok) return null;
      if (!r.first) return 'replay';
      const a = stoneOf(this.#ws, id);
      this.#pathRec.set(r.rec);
      const h = here(this.#ws, r.rec, status);
      if (a && h) {
        this.#stepWalk = [a.r, h.w.r];
        this.#lastFocus = stoneId(h.id);
      }
      return 'recorded';
    }
    if (!PATH.canStart(this.#pathRec(), status, id)) return null;
    const session = startLesson(this.#lessons(), this.progress(), p.cat);
    if (!session) return null;
    this.#pathLesson = p.cat;
    const done = completeLesson(this.#lessons(), this.progress(), {
      ...session,
      first: score.first,
      score,
    });
    this.#completedBefore = this.progress();
    this.#session.set(done.session);
    this.#completed.set(done.progress);
    this.#completedFrom = done.markerFrom;
    this.#show({ type: 'lesson' });
    return 'reward';
  }

  /** Whether the chapter waits for Start on its teaching page. */
  chapterWaits(key: string): boolean {
    return this.pathOn && waits(this.#pathRec(), this.progress().status, key);
  }

  /** Whether all the chapter's lessons are done. */
  chapterDone(key: string): boolean {
    return allDone(this.#pathRec(), this.progress().status, key);
  }

  /** The interface text in the current language. */
  t(key: MapCopyKey, ...args: readonly (string | number)[]): string {
    return translate(this.#lang(), key, ...args);
  }

  /** The map's own text (not the prototype's) in the current language. */
  own(): ProfileCopy {
    return profileCopy[this.#lang()];
  }

  retry(): void {
    this.#fetch();
  }

  /** The device's reduced-motion request (the document service follows the media query). */
  setDeviceReduce(reduce: boolean): void {
    this.#deviceReduce.set(reduce);
  }

  setLang(lang: string): boolean {
    if (!isAccountLocale(lang)) return false;
    this.#locales.keep(lang);
    // The learner's choice follows the account to the next visit and device.
    this.#langChoice.set(lang);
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
    // On the learning path a chapter's checkpoint opens the chapter, whatever asked (lesson-steps.js order guard).
    if (this.openChapter(key, focusId)) return;
    this.#lastFocus = focusId;
    this.#show({ type: 'sheet', id: key });
  }

  /** The sheet's start button; a locked lesson does not start. Returns whether it started. */
  startLesson(key: string): boolean {
    // The order is enforced here, not by the buttons (lesson-steps.js order guard): a chapter's own lesson is its
    // last, and starts only once the lessons before it are done (or as a replay). Where the course teaches the last
    // lesson, the chapter's former lesson is not on the path at all.
    if (this.pathOn && onMap(this.#ws, key)) {
      const id = lastStep(key);
      if (
        id === undefined ||
        STEP_CONTENT[id]?.kind !== 'lesson' ||
        !PATH.canStart(this.#pathRec(), this.progress().status, id)
      ) {
        this.showToast(this.pt('stepLockedToast'));
        return false;
      }
      this.#pathLesson = key;
    }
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
    // Another device saved newer progress, which the map continues from as soon as the overlay is closed. What this
    // overlay earned is put together with it now, and is not shown on top of the older progress first.
    const incoming = this.#incoming();
    if (incoming) {
      this.#incomingTarget ??= this.#meet(incoming.saved);
      this.#dropUnsaved();
    }
    this.#overlay.set(null);
    this.#trackStudy(null);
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
    if (!this.reduced() && !this.#camera()?.peek) {
      const [bx, by] = spotAt(t, this.#ws);
      this.#camera.set({
        zx: `${String(rd((bx / MW) * 100))}%`,
        zy: `${String(rd((by / this.#ws.WH) * 100))}%`,
        peek: true,
      });
    }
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
    this.#syncPath(true);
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
    // The map and its weather are shown now: the browser may ask the learner for the device's position.
    const weather = this.#weather();
    if (wantsLive(weather) && weather.useDevice && !this.#positionAsked) this.#askLive(true);
    return true;
  }

  /**
   * Podi's accessory. Nothing in the interface chooses it since "Edit Podi" and its sheet were removed (D-068): the
   * account's saved choice is kept and saved on, as the document's format requires, until Podi's accessories follow
   * the learner's context by themselves (AGENTS.md, "Mandatory design direction").
   */
  setOutfit(outfit: string): void {
    if (isOutfit(outfit)) this.#outfit.set(outfit);
  }

  /** The map note's "animations on": the learner overrides the device's reduced-motion request. Saved. */
  allowMotion(): void {
    this.#calm.set(false);
    this.#motionOn.set(true);
    this.#keepMotion('on');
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
      this.#keepMotion('calm');
    } else if (mode === 'rich') {
      this.#calm.set(false);
      this.#motionOn.set(true);
      this.#keepMotion('on');
      if (this.#detail() === 'lite') this.setDetail('rich');
    } else if (mode === 'auto') {
      this.#calm.set(false);
      this.#motionOn.set(false);
      this.#keepMotion('auto');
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
    const live = wantsLive(this.#weather());
    this.#updateWeather((st, now) => setMode(st, mode, now));
    if (!live) this.#askLive(false);
  }
  setCondition(condition: string): void {
    this.#updateWeather((st, now) => setCondition(st, condition, now));
  }
  setSeason(season: string): void {
    this.#updateWeather((st, now) => setSeason(st, season, now));
  }
  setCity(id: string): void {
    const before = placeKey(this.#weather());
    this.#updateWeather((st, now) => setCity(st, id, now));
    if (placeKey(this.#weather()) !== before) this.#askLive(false);
  }
  /** Live weather on (the learner's own press: the browser may ask for the position again) or off. */
  toggleLiveWeather(): void {
    this.#updateWeather((st, now) => setLiveOptIn(st, !st.liveOptIn, now));
    this.#positionAsked = false;
    this.#askLive(true);
  }

  setFestive(festive: string): void {
    if (festive === 'auto' || festive === 'on' || festive === 'off') this.#festive.set(festive);
  }

  /**
   * The map's detail level, set directly (the Design Lab's control, and the Rich animations, which restore the full
   * detail); saved. The graphics quality follows it, High or Low, so that the two never disagree.
   */
  setDetail(detail: string): void {
    const d: MapDetail = detail === 'lite' ? 'lite' : 'rich';
    this.#keepDetail(d);
    this.#keepQuality(d === 'lite' ? 'low' : 'high');
  }

  /**
   * The settings' graphics quality (D-070): Automatic (the full detail until the device proves slow), High (always
   * the full detail) or Low (always the lighter one). Kept on this device; the page and the sheet are drawn again.
   * Returns whether `quality` is one of the three.
   */
  setQuality(quality: string): boolean {
    const q = QUALITIES.find((k) => k === quality);
    if (!q) return false;
    this.#keepQuality(q);
    this.#keepDetail(q === 'low' ? 'lite' : 'rich');
    this.#dirty = true;
    this.#redrawOverlay();
    this.showToast(`${this.own().quality}: ${this.own()[`q_${q}`]}`);
    return true;
  }

  /**
   * The settings' accessibility options (D-073): 'largeText', 'highContrast' and 'soundFree' are switched by their
   * name (the value is ignored), 'hand' takes 'both', 'left' or 'right'. Kept on this device; the sheet is drawn
   * again and the change is said in the toast. Returns the options after the change, or null when `option` or its
   * value is not one of them.
   */
  setAccess(option: string, value?: string): AccessSettings | null {
    const now = this.#access(),
      copy = accessCopy[this.#lang()];
    let next: AccessSettings, said: string;
    const toggle = ACCESS_SWITCHES.find((k) => k === option);
    if (toggle) {
      next = { ...now, [toggle]: !now[toggle] };
      said = `${copy[toggle]}: ${next[toggle] ? copy.on : copy.off}`;
    } else if (option === 'hand') {
      const hand = HANDS.find((h) => h === value);
      if (!hand) return null;
      next = { ...now, hand };
      said = `${copy.hand}: ${copy.hands[hand]}`;
    } else return null;
    this.#access.set(next);
    saveAccess(next);
    this.#redrawOverlay();
    this.showToast(said);
    return next;
  }

  /**
   * The device did not keep 30 frames a second on the full detail (the page's frame meter): under Automatic the map
   * goes to the lighter detail, stays there on this device, and says so once. Returns whether it changed.
   */
  lowerDetail(): boolean {
    if (this.#quality() !== 'auto' || this.#detail() === 'lite') return false;
    this.#keepDetail('lite');
    this.showToast(this.own().qualityLowered);
    return true;
  }

  #keepDetail(detail: MapDetail): void {
    this.#detail.set(detail);
    saveDetail(detail);
  }

  #keepQuality(quality: MapQuality): void {
    this.#quality.set(quality);
    saveQuality(quality);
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
    this.#syncPath(true);
    this.#askScroll();
  }

  /** Whether the drawing just made follows a preview (no cinematic for it); read once per drawing. */
  takeQuietMilestone(): boolean {
    const quiet = this.#quietMilestone;
    this.#quietMilestone = false;
    return quiet;
  }

  /** A press on Podi in the greeting. */
  pokePodi(): void {
    this.#poke.update((n) => n + 1);
  }

  /**
   * Podi's greeting (D-054): a pop-up over the Learn tab on the day's first entry on this device, by the device's
   * own date. Asked once per visit, when the world is first shown; when another tab, a sheet or the roleplay's
   * address opened the visit, the day's greeting is left for the next entry. Returns whether it opened.
   */
  greet(): boolean {
    if (this.#greetAsked || this.#screen() !== 'world') return false;
    this.#greetAsked = true;
    if (this.#tab() !== 'learn' || this.#overlay() || this.#query.has('rp')) return false;
    const day = dayKey(new Date());
    if (readGreeted() === day) return false;
    saveGreeted(day);
    this.#lastFocus = null;
    this.#show({ type: 'hello' });
    return true;
  }

  /**
   * The device's clock is read again (twice a minute while the page is visible, and when it is shown again): the
   * time of day follows it, the estimate moves to its next block, and the real weather is read again when the last
   * reading is due for it.
   */
  tick(): void {
    this.#updateWeather(refresh);
    const wait = this.#weather().lastError ? LIVE_RETRY_MS : LIVE_REFRESH_MS;
    if (Date.now() - this.#liveAskedAt >= wait) this.#askLive(false);
  }

  /** The network is back: the real weather is read now. */
  refreshWeather(): void {
    this.#updateWeather(refresh);
    this.#askLive(false);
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

  /** The animation choice is kept on the device and, with the next save, in the account. */
  #keepMotion(motion: SavedMotion): void {
    saveMotion(motion);
    this.#savedMotion.set(motion);
  }

  #podiLine(progress: MapProgress): string {
    const status = progress.status;
    if (status['l4'] === 'current') return this.t('podiHome');
    const next = this.#lessons().find((l) => status[l.key] === 'current');
    return next ? this.t('podiNext', labelText(next.title, this.#lang())) : this.t('podiAllDone');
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
    this.#trackStudy(overlay.type);
  }

  /**
   * The page was hidden or is shown again (D-048): a hidden page learns nothing. What was learned until then waits
   * to be saved from this moment, not from the next drawing, as a hidden page may never draw again.
   */
  studyVisible(visible: boolean): void {
    if (visible) this.#trackStudy(this.#overlay()?.overlay.type ?? null);
    else this.#pauseStudy();
    if (!visible && this.#saveReady() && !this.#closed) this.#queueSave(this.#document());
  }

  /**
   * The learning time follows what is open (D-048): it counts while a lesson, a chapter's teaching page, the talk
   * with Podi or the roleplay is, and is added to the day when that closes or gives way to something else.
   */
  #trackStudy(type: MapOverlay['type'] | null): void {
    // A course lesson is learning time like any lesson, whatever lies over it.
    const learning = (type !== null && STUDY_OVERLAYS.has(type)) || !!this.#course(),
      now = Date.now();
    if (this.#studyFrom !== null && !learning) {
      const from = this.#studyFrom;
      this.#studyFrom = null;
      this.#study.update((time) => addStudy(time, dayKey(new Date(now)), now - from));
    } else if (this.#studyFrom === null && learning) this.#studyFrom = now;
  }

  /** The page was hidden: what was learned until now is added to the day, and the count stops. */
  #pauseStudy(): void {
    if (this.#studyFrom === null) return;
    const from = this.#studyFrom,
      now = Date.now();
    this.#studyFrom = null;
    this.#study.update((time) => addStudy(time, dayKey(new Date(now)), now - from));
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
      this.#syncPath(false);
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
    let jump = false;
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
        jump = true;
      } else if (isPreset(stage)) {
        this.#holdSavedProgress();
        this.#quietMilestone = true;
        this.#progress.set(applyStagePreset(lessons, this.progress(), stage));
        this.#labStage.set(stage);
        this.#growth.update((g) => ({ ...g, stageJump: true }));
        jump = true;
      }
    }
    this.#syncPath(jump);
    this.#growth.update((g) => syncGrowth(g, clearedCount(lessons, this.progress())));
  }

  /**
   * The learning path's record made true for the chapters' states now (lesson-steps.js sync(), which ran before every
   * drawing of the world; here whenever the world is shown and after every change of the lessons' progress). A Design Lab preview (`jump`) sets every lesson anew,
   * and so the path; a chapter's own lesson just completed records its last lesson; a chapter finished in this visit
   * gets its mint wave. The address's ?chapter=start and ?steps=N apply once.
   */
  #syncPath(jump: boolean): void {
    if (!this.pathOn || !this.#lessons().length) return;
    const status = this.progress().status;
    if (jump) this.#pathLesson = null;
    let rec = PATH.migrate(jump ? null : this.#pathRec(), status);
    const lesson = this.#pathLesson;
    if (lesson && status[lesson] === 'done') {
      if (this.#pathPrev[lesson] === 'current') rec = PATH.coreDone(rec, status, lesson);
      this.#pathLesson = null;
    }
    if (!jump)
      for (const { id } of CATEGORIES) {
        const was = this.#pathPrev[id];
        if (was && was !== 'done' && status[id] === 'done') this.#fresh.add(id);
      }
    if (!this.#pathSeeded) {
      this.#pathSeeded = true;
      const current = CATEGORIES.find((c) => status[c.id] === 'current')?.id ?? '';
      const n = Math.min(
        Math.max(0, stepCount(current) - 1),
        Math.max(0, Math.floor(Number(this.#query.get('steps') ?? 0) || 0)),
      );
      // The address's path preview is shown but, like every preview, never saved.
      if (n > 0 || this.#query.get('chapter') === 'start') this.#holdSavedProgress();
      let nx = PATH.next(rec, status);
      if (nx?.id === null && (n > 0 || this.#query.get('chapter') === 'start')) {
        rec = PATH.startChapter(rec, status, nx.cat).rec;
        nx = PATH.next(rec, status);
      }
      for (let k = 1; nx && k <= n; k++)
        rec = PATH.complete(rec, status, `${nx.cat}.${String(k)}`).rec;
    }
    this.#pathPrev = { ...status };
    this.#pathRec.set(rec);
  }

  /**
   * The weather the visit starts with: live (the estimate until the first reading arrives), or the condition and
   * season in the address (?wx=, ?season=). ?live=off starts with live weather off.
   */
  #startWeather(): WeatherState {
    const now = this.#now(),
      wx = this.#query.get('wx'),
      season = this.#query.get('season');
    let st = initialWeather(now, this.#query.get('live') !== 'off');
    if (isCondition(wx)) st = setCondition(st, wx, now);
    if (isSeason(season)) st = setSeason(st, season, now);
    return st;
  }

  #updateWeather(change: (st: WeatherState, now: Date) => WeatherState): void {
    const now = new Date();
    this.#now.set(now);
    this.#weather.update((st) => change(st, now));
  }

  /** Asks for the real weather now, if it is wanted. */
  #askLive(prompt: boolean): void {
    this.#liveAskedAt = Date.now();
    this.#liveAsks.next(prompt);
  }

  /**
   * Reads the real weather. When the browser already gives the device's position, that comes first and the weather
   * is read for it (so the map follows a device that travels). When the browser would ask the learner (`prompt`,
   * once a visit), the weather of the place known so far is read meanwhile, and the device's as soon as the learner
   * agrees. When the browser refuses, a position it gave before is let go of.
   */
  #readLive(prompt: boolean): Observable<unknown> {
    const st = this.#weather();
    if (!wantsLive(st)) return EMPTY;
    if (!st.useDevice) return this.#fetchLive();
    return from(this.#location.permission()).pipe(
      switchMap((state) => {
        const first = prompt && !this.#positionAsked;
        if (prompt) this.#positionAsked = true;
        if (state === 'granted')
          return from(this.#location.locate()).pipe(
            tap((place) => this.#takeDevice(place)),
            switchMap(() => this.#fetchLive()),
          );
        if (state === 'denied') this.#updateWeather(forgetDevice);
        else if (first)
          // Not part of this reading: the learner may answer the browser long after it, or after the next one.
          void this.#location.locate().then((place) => {
            if (this.#takeDevice(place)) this.#askLive(false);
          });
        return this.#fetchLive();
      }),
    );
  }

  /** The device's position is known (rounded): returns whether the weather's place changed with it. */
  #takeDevice(place: Place | null): boolean {
    if (!place) return false;
    const before = placeKey(this.#weather());
    this.#updateWeather((st, now) => setDevice(st, place, now));
    return placeKey(this.#weather()) !== before;
  }

  /** The real weather of the place, taken unless the place changed meanwhile; a failure leaves the estimate. */
  #fetchLive(): Observable<unknown> {
    const st = this.#weather(),
      key = placeKey(st);
    return this.#weatherApi.read(placeOf(st)).pipe(
      tap((reading) => {
        this.#updateWeather((s, now) => (placeKey(s) === key ? withLive(s, reading, now) : s));
      }),
      catchError(() => {
        this.#updateWeather(liveFailed);
        return EMPTY;
      }),
    );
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
    // With no network the visit starts from the account's document as the device last knew it.
    const account = this.#saves.load('map').pipe(
      catchError((error: unknown) => {
        const kept =
          this.#owner && isTransientFailure(error) ? this.#pending.mapSnapshot(this.#owner) : null;
        if (!kept) return throwError(() => error);
        this.#unconfirmed = true;
        return of(kept);
      }),
    );
    this.#unconfirmed = false;
    combineLatest([this.#api.getLessons(), account])
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: ([lessons, { state, revision }]) => {
          const saved = parseMapSave(state);
          this.#lessons.set(lessons);
          this.#revision = revision;
          this.#accountDoc = saved;
          if (!this.#unconfirmed) this.#keepSnapshot();
          // Chosen on the sign-in pages since the account was last seen: newer than what the account has (D-043).
          const chosenLang = this.#locales.takeChoice();
          if (saved) this.#restore(lessons, saved);
          else this.#progress.set(startProgress(lessons));
          // What was just read is what the account has: only a change from here on is sent.
          this.#savedJson = JSON.stringify(this.#document());
          // What an earlier visit could not send (no network, or the page closed first): the visit continues from
          // it, with what another device saved since, and it is sent now.
          const owed = this.#owed();
          if (owed) {
            const moved = saved && owed.revision !== revision;
            this.#restore(
              lessons,
              moved ? mergeMapSaves(saved, owed.state, owed.base) : owed.state,
            );
            this.#backlog = true;
          }
          if (chosenLang) {
            this.#langChoice.set(chosenLang);
            if (!this.#query.has('lang')) this.#locales.keep(chosenLang);
          }
          this.#saveReady.set(true);
          if (this.#screen() === 'world') this.#showWorld();
          this.#load.set('ready');
          if (this.#unconfirmed) {
            // Opened with no network: the learner is told that what they do is kept until it can be saved.
            this.#backlog = true;
            this.showToast(accountCopy[this.#lang()].offlineKept);
          }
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
    this.#study.set(saved.study ?? null);
    // The learning path continues where it was left; its engine makes the record true for the lessons' states.
    this.#loadedPath = saved.path;
    if (this.pathOn) this.#pathRec.set(PATH.migrate(saved.path ?? null, progress.status));
    // The language the learner chose, unless the address asks for one.
    if (saved.lang) {
      this.#langChoice.set(saved.lang);
      if (!this.#query.has('lang')) this.#locales.keep(saved.lang);
    }
    // The learner's settings: they replace the device's (the address's ?calm still calms this visit).
    const settings = saved.settings;
    if (settings?.motion) {
      this.#keepMotion(settings.motion);
      this.#calm.set(this.#query.has('calm') || settings.motion === 'calm');
      this.#motionOn.set(settings.motion === 'on');
    }
    // The map's detail is not taken from the account (D-070): it follows this device's graphics quality, since what
    // one device needs says nothing about another. The document still carries the field, in the same format.
    if (settings?.sound) {
      this.#sound.set(settings.sound);
      this.#accountSound.set(settings.sound);
    }
  }

  /** What an earlier visit of this account left on the device for the account, if it can be read. */
  #owed(): Readonly<{ revision: number | null; state: MapSave; base: MapSave | null }> | null {
    const pending = this.#owner ? this.#pending.read('map', this.#owner) : null;
    if (!pending) return null;
    const state = parseMapSave(pending.state);
    if (!state) {
      this.#pending.remove('map');
      return null;
    }
    return { revision: pending.revision, state, base: parseMapSave(pending.base) };
  }

  /** The account's document is known: the device keeps it, to start from when the account cannot be read. */
  #keepSnapshot(): void {
    if (this.#owner) this.#pending.keepMapSnapshot(this.#owner, this.#revision, this.#accountDoc);
  }

  /**
   * The device's record of what the account is still owed follows what waits to be sent: written while something
   * waits or is on its way, removed when nothing does.
   */
  #keep(): void {
    if (!this.#owner) return;
    const unsent = this.#saveQueued ?? this.#sendingDoc;
    if (!unsent) this.#pending.remove('map');
    else
      this.#pending.write('map', {
        owner: this.#owner,
        revision: this.#revision,
        base: this.#accountDoc,
        state: unsent,
      });
  }

  /**
   * What the map continues from when the account's document (`account`) arrives: the account's, or, if this visit
   * holds changes the account never received, what both have earned.
   */
  #meet(account: MapSave): Readonly<{ doc: MapSave; merged: boolean; localJson: string }> {
    const local = untracked(() => this.#document()),
      localJson = JSON.stringify(local),
      merged = localJson !== this.#savedJson;
    return {
      doc: merged ? mergeMapSaves(account, local, this.#accountDoc) : account,
      merged,
      localJson,
    };
  }

  /** A Design Lab preview is about to replace the progress: the saved document keeps what was there before. */
  #holdSavedProgress(): void {
    if (this.#beforePreview()) return;
    this.#beforePreview.set({
      progress: this.progress(),
      podiSeen: this.#growth().seen,
      path: this.#pathToSave(null),
    });
  }

  /**
   * The learning path's record for the saved document: with a lesson just completed (`done`), as it will be once
   * its reward screen closes. The classic map saves back the record the account had.
   */
  #pathToSave(done: MapProgress | null): SavedPath | undefined {
    if (!this.pathOn) return this.#loadedPath;
    return PATH.serialize(done ? this.#pathAfter(done.status) : this.#pathRec());
  }

  /** The learning path's record made true for `status`, the chapter's own lesson recorded if it was just done. */
  #pathAfter(status: Statuses): PathRecord {
    const rec = PATH.migrate(this.#pathRec(), status),
      lesson = this.#pathLesson;
    return lesson && status[lesson] === 'done' && this.#pathPrev[lesson] === 'current'
      ? PATH.coreDone(rec, status, lesson)
      : rec;
  }

  /** What this visit earned and has not shown on the page yet (a completed lesson, a treasure just found). */
  #dropUnsaved(): void {
    this.#completed.set(null);
    this.#completedFrom = null;
    this.#completedBefore = null;
    this.#foundNow.set(null);
    this.#openedNow = null;
  }

  /** Nothing is sent while the account's document is ahead of this visit's. */
  #paused(): boolean {
    return this.#behind || this.#incoming() !== null;
  }

  /** A change waits a moment for the ones that follow it, then is sent; one request at a time. */
  #queueSave(document: MapSave): void {
    if (JSON.stringify(document) === this.#savedJson && !this.#saveQueued) return;
    this.#saveQueued = document;
    // Kept on the device from this moment: it reaches the account even if this page never gets to send it.
    this.#keep();
    if (this.#paused()) return;
    clearTimeout(this.#saveTimer);
    this.#saveTimer = setTimeout(() => {
      this.#tick();
    }, SAVE_DELAY_MS);
  }

  /** The wait is over: what is queued is sent, or, after a refused save, the account is read again. */
  #tick(): void {
    this.#saveTimer = undefined;
    if (this.#behind) void this.#check();
    else this.#send();
  }

  /** Tries again later, a little longer after each failure, unless something already waits to be sent sooner. */
  #later(): void {
    if (this.#saveTimer !== undefined || this.#closed) return;
    this.#failures++;
    this.#saveTimer = setTimeout(() => {
      this.#tick();
    }, saveRetryDelay(this.#failures));
  }

  #send(): void {
    const document = this.#saveQueued;
    if (!document || this.#saving || this.#paused()) return;
    this.#saveQueued = null;
    const json = JSON.stringify(document);
    if (json === this.#savedJson) {
      // Changed back before it was sent: the account already has it.
      this.#keep();
      return;
    }
    this.#sendingDoc = document;
    this.#saving = firstValueFrom(this.#saves.save('map', document, this.#revision))
      .then((revision) => {
        this.#savedJson = json;
        this.#accountDoc = document;
        this.#revision = revision;
        this.#unconfirmed = false;
        this.#keepSnapshot();
        this.#failures = 0;
        this.#sendingDoc = null;
        // The account has it: the device's copy goes (or holds only the newer change that still waits).
        this.#keep();
        if (this.#backlog && !this.#saveQueued) {
          this.#backlog = false;
          this.showToast(accountCopy[this.#lang()].offlineSynced);
        }
      })
      .catch((error: unknown) => {
        this.#sendingDoc = null;
        if (isStaleSave(error)) {
          // Another device saved first. Nothing is sent until the account was read: the map then continues from
          // what both have (takeAccount()). The device keeps this document meanwhile.
          this.#saveQueued ??= document;
          this.#behind = true;
          void this.#check();
        } else if (isTransientFailure(error) && !this.#closed) {
          // The server could not be reached: the newest document stays on the device and is sent again later (not
          // by a page that has closed, whose attempts nothing would stop: the next visit sends it).
          this.#saveQueued ??= document;
          this.#later();
          if (!this.#backlog) {
            this.#backlog = true;
            this.showToast(accountCopy[this.#lang()].offlineKept);
          }
        } else if (!isTransientFailure(error)) {
          // Refused for good (an unknown format, the session ended): it is not kept to be refused again.
          this.#keep();
        }
      })
      .finally(() => {
        this.#saving = null;
        if (this.#saveQueued && this.#saveTimer === undefined) this.#send();
      });
  }

  /**
   * Reads the account's document again. When another device saved since this visit last saw it, that document waits
   * for the map to continue from it (accountChanged, takeAccount()).
   */
  #check(): Promise<void> {
    this.#checking ??= firstValueFrom(this.#saves.load('map'))
      .then(({ state, revision }) => {
        // While a save of this visit's own is under way, its answer tells (and the document read may be that save).
        if (this.#closed || this.#saving) return;
        // Revisions only grow: an answer that is not ahead was overtaken by a save of this visit's own.
        const saved = revision > this.#revision ? parseMapSave(state) : null;
        this.#failures = 0;
        this.#unconfirmed = false;
        if (saved) {
          this.#incomingTarget = null;
          this.#incoming.set({ saved, revision });
        } else {
          // Nothing newer, or nothing this app can read: the visit goes on with its own, and what it kept back is
          // tried again.
          this.#revision = Math.max(revision, this.#revision);
          this.#behind = false;
          if (this.#saveQueued) this.#later();
        }
      })
      .catch(() => {
        // Unreachable. After a refused save nothing may be sent before the account was read: it is asked again.
        if (this.#behind) this.#later();
      })
      .finally(() => {
        this.#checking = null;
      });
    return this.#checking;
  }
}
