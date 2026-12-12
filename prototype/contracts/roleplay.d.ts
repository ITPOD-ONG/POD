/**
 * POD Design Lab · Opus prototype · roleplay contract: window.PODRP (roleplay/rp-engine.js and its layers), the scenario
 * definition a conversation file passes to PODRP.define(), and the director vocabulary its choreography uses. Types
 * only; see storage.d.ts for what that means here.
 *
 * docs/prototype/ROLEPLAY_ENGINE.md explains the engine and how to add a conversation.
 * tests/prototype/unit/contracts.unit.mjs checks the
 * member lists of PodRoleplay, ScenarioDefinition, ScenarioStep, ScenarioOption and Director against the real objects;
 * tests/prototype/unit/rp-scenario.unit.mjs checks every registered scenario's content.
 */
import type { PlayOptions, PodAudio } from './audio';
import type { StoredRoleplayProgressV1 } from './storage';

/** Text in both interface languages. */
export interface LocalizedText {
  hu: string;
  ro: string;
}
/** A spoken line: always Romanian, with an optional Hungarian translation and a recording id. */
export interface RoleplayLine {
  ro: string;
  hu?: string;
  voice?: string;
}
/** A rig name ('podi', 'learner', …), an anchor or prop id, or a world point [x, y]. */
export type Target = string | [number, number];
export type Hand = 'near' | 'far';
/** Easing curves in PODRP.EASE. */
export type EaseName = 'linear' | 'io' | 'out' | 'in' | 'back' | 'soft' | 'spring';
/** A keyed pose: root placement and bone channels (rotation in degrees, translation, scale). */
export interface PoseKey {
  root?: { x?: number; y?: number; s?: number; face?: number; [channel: string]: number | undefined };
  bones?: Record<string, { r?: number; tx?: number; ty?: number; sx?: number; sy?: number }>;
}
/** A prop's placement for move() and inHand(). */
export interface Placement {
  x?: number;
  y?: number;
  r?: number;
  s?: number;
}

/**
 * The director D: every action belongs to one run. An action of a superseded run throws the engine's CANCEL value at
 * its next step, so old choreography stops instead of fighting the new one. Durations are milliseconds of scene time.
 */
export interface Director {
  /** The run this director belongs to. */
  readonly tok: number;
  /** Throws CANCEL when the run is over. */
  live(): void;
  /** Ends this director's run early. */
  kill(): void;
  /** Quicker timings for the rest of the run (replays, repeated answers). */
  fast(on: boolean): void;
  isFast(): boolean;
  /** Whether the clock runs instantly (calm or reduced motion): every tween and wait lands at once. */
  instant(): boolean;
  wait(ms: number): Promise<void>;
  all(...actions: Array<Promise<unknown>>): Promise<void>;
  /** A scene sound cue (the scenario's audio map); silent for a superseded run, and in calm mode unless it is feedback. */
  sfx(cue: string, options?: PlayOptions & { who?: string }): void;
  pose(who: string, pose: PoseKey, d?: number, ease?: EaseName): Promise<void>;
  /** Bones back to rest (the root is kept); `keep` lists bones to leave alone. */
  rest(who: string, d?: number, keep?: string[]): Promise<void>;
  /** An expression from the rig's `faces`. */
  face(who: string, name: string): void;
  /** Gaze toward a rig, anchor, prop or point; none: straight ahead. */
  look(who: string, target?: Target | null): void;
  /** Shows the bubble at once, moves the mouth, plays the recording if one exists. */
  say(who: string, line: RoleplayLine, options?: { beat?: number }): Promise<void>;
  hush(who: string): void;
  hand(who: string, hand: Hand, shape: string): void;
  /** Face right (1) or left (-1). */
  turn(who: string, face: number, d?: number): Promise<void>;
  /** Walk the root to x (footstep cues follow the walk cycle). */
  walk(who: string, x: number, options?: { y?: number; s?: number; d?: number; face?: boolean; speed?: number; ease?: EaseName }): Promise<void>;
  /** Two-bone IK reach; `level` keeps a held tray level. */
  reach(who: string, hand: Hand, target: Target, d?: number,
    options?: { pose?: PoseKey; dx?: number; dy?: number; bend?: number; level?: boolean; wrist?: number; hand?: string; ease?: EaseName }): Promise<void>;
  relax(who: string, hand: Hand, d?: number, handShape?: string): Promise<void>;
  /** Reach a prop, close the hand around it and attach it (no jump). */
  grab(who: string, hand: Hand, propId: string, d?: number,
    options?: { grip?: string; layer?: string; ease?: boolean; gx?: number; gy?: number; gr?: number; cue?: string; [option: string]: unknown }): Promise<void>;
  /** Carry the held prop to a target and release it there. */
  place(who: string, hand: Hand, target: Target, d?: number,
    options?: { layer?: string; snap?: boolean | Target; r?: number; cue?: string; level?: boolean; [option: string]: unknown }): Promise<void>;
  /** Put a held prop back to its home spot. */
  putBack(who: string, hand: Hand, propId: string, d?: number, options?: { cue?: string }): Promise<void>;
  /** Show a prop at a target; returns the prop (undefined for an unknown id). */
  spawn(propId: string, at: Target, options?: { r?: number; s?: number; layer?: string }): unknown;
  hide(propId: string): void;
  /** Toggle a named part inside a prop (a wrap's filling, the terminal's screen). */
  part(propId: string, part: string, on?: boolean, pop?: boolean): void;
  /** Camera move to a named shot of env().cams, or to a point. */
  cam(focus: string | { x: number; y: number; z?: number }, d?: number): Promise<void>;
  /** Animate a scene value that ambient() reads (a door hinge, a sauce stream). */
  val(name: string, to: number, d?: number, ease?: EaseName): Promise<void>;
  setv(name: string, value: number): void;
  /** Slide or lift a free prop. */
  move(propId: string, to: Target | Placement, d?: number, ease?: EaseName): Promise<void>;
  /** Adjust a held prop inside the hand. */
  inHand(propId: string, to: Placement, d?: number, ease?: EaseName): Promise<void>;
  nod(who: string, times?: number): Promise<void>;
  shake(who: string, times?: number): Promise<void>;
  tilt(who: string, degrees?: number, d?: number): Promise<void>;
  hop(who: string, height?: number): Promise<void>;
  jolt(who: string): Promise<void>;
  flutter(who: string, strength?: number, ms?: number): void;
  /** A gesture from the rig definition's `gestures`. */
  gesture(who: string, name: string, ...args: unknown[]): Promise<void>;
  /** Scratch space for a scenario's own helpers. */
  fx: Record<string, unknown>;
  rig(who: string): unknown;
  prop(propId: string): unknown;
  anchor(target: Target): [number, number];
}

/** One answer of a step. */
export interface ScenarioOption {
  /** Stable id: evaluation compares ids with step.accept, never the displayed text. */
  id: string;
  /** What the learner says (the conversation is always Romanian). */
  ro: string;
  /** The optional translation. */
  hu: string;
  /** The recording id (recordings()). */
  voice: string;
  /** How the learner's line is delivered (scenario-specific). */
  gesture: string;
  /** The tip for a wrong answer. */
  explain?: LocalizedText;
  /** The reaction; a wrong answer may return a function that puts its temporary props away. */
  react(D: Director, order: unknown, options?: { fast?: boolean; calm?: boolean }): Promise<void | (() => void)>;
}

/** One step of a conversation. */
export interface ScenarioStep {
  id: string;
  /** The step stone's icon (stepIcon()). */
  icon: string;
  label: LocalizedText;
  /** Podi asks the question. */
  ask(D: Director, order: unknown): Promise<void>;
  options: ScenarioOption[];
  /** The accepted option ids. */
  accept: string[];
  /** Applies an accepted answer to the order state (the only place it changes). */
  commit(order: unknown, optionId: string): void;
  /** The key phrase, shown after two wrong answers. */
  key: { ro: string; hu: string };
  /** The help card. */
  hint: LocalizedText;
  /** The help card's word list: [Romanian, Hungarian]. */
  words: Array<[string, string]>;
}

/** A branding variant (branding.concept or branding.neutral). */
export interface ScenarioBrand {
  /** The location's name; null for the neutral variant. */
  name: string | null;
  /** For example 'concept-unapproved' (not approved until DECISIONS.md records it) or 'neutral'. */
  status: string;
  scene: LocalizedText;
  intro: { ro: string; hu: string };
  disclaimer: LocalizedText | null;
  /** Sponsor configuration fields only: inactive, nothing is tracked or collected, education never depends on it. */
  sponsor: { active: boolean; [field: string]: unknown };
}

/** What env() returns: the scene's SVG markup and the rigs, props, anchors and camera shots inside it. */
export interface SceneEnvironment {
  /** SVG markup with data-layer, data-rig, data-prop and data-cam hooks. */
  svg: string;
  /** Rig name → its definition and start placement. */
  rigs: Record<string, { def: unknown; at: { x: number; y: number; s: number; face: number } }>;
  /** Prop id → its home spot. */
  props: Record<string, { x: number; y: number; hidden?: boolean; [field: string]: unknown }>;
  anchors: Record<string, [number, number]>;
  /** Camera shots: centre and zoom. */
  cams: Record<string, { x: number; y: number; z: number }>;
}

/** The object a conversation file passes to PODRP.define(). */
export interface ScenarioDefinition {
  /** Lowercase letters, digits and '-', at most 40 characters: it is the saved-progress key. Never change it. */
  id: string;
  version: number;
  /** The length shown on the card. */
  minutes: number;
  kicker: LocalizedText;
  title: LocalizedText;
  desc(brand: ScenarioBrand): LocalizedText;
  /** `neutral` is the fallback. A concept name is not approved until DECISIONS.md records it. */
  branding: { concept: ScenarioBrand; neutral: ScenarioBrand };
  /** Contract only: a future map building could open this scene. Nothing reads it yet. */
  worldLink?: { buildingType: string; openWith: string; scenarioId: string; placed: boolean };
  cardArt(brandKey: 'concept' | 'neutral'): string;
  stepIcon(icon: string): string;
  env(options: { brand: string; avatar: unknown; lite: boolean }): SceneEnvironment;
  /** A fresh order state for one run. */
  order(): unknown;
  /** Rebuilds the canonical scene at once for a phase. Must not animate. */
  sync(D: Director, order: unknown, stepIndex: number, phase: 'intro' | 'ask' | 'done' | 'final'): void;
  intro(D: Director, options: { replay?: boolean; lang: 'hu' | 'ro' }): Promise<void>;
  finale(D: Director, order?: unknown): Promise<void>;
  learnerSays(D: Director, step: ScenarioStep, option: ScenarioOption, order?: unknown): Promise<void>;
  /** Per-frame decoration. Must be cheap and must never throw. */
  ambient?(t: number, dt: number, options: { calm: boolean; lite: boolean }): void;
  steps: ScenarioStep[];
  completion: { title: LocalizedText; phrases: Array<{ ro: string; hu: string }> };
  /** The interior soundscape id in audio.js (for example 'restaurant'). */
  ambience: string;
  /** Scene cue → sound id, or [sound id, options]. 'cue@rig' is a per-character variant. Must map correct, gentle and
   *  complete. */
  audio: Record<string, string | [string, PlayOptions]>;
  /** Recording id → same-origin file. Human recordings only; empty today (the scene runs text-only). */
  voiceFiles: Record<string, string>;
  /** The recording manifest: every Romanian line with a stable id. */
  recordings(): Array<{ id: string; speaker: string; ro: string }>;
  /** The scenario's spoken-line table (the recording manifest reads it). */
  lines?: Record<string, RoleplayLine>;
}

/** The links book.js passes to PODRP.connect(). */
export interface HostLinks {
  sfx?: (assetId: string, options?: PlayOptions) => void;
  audio?: PodAudio | null;
  /** The learner's avatar configuration (shared/avatar.js). */
  avatar?: () => unknown;
  name?: () => string;
  detail?: () => 'rich' | 'lite';
}

/** The members of the shared core handle (shared/core.js) the roleplay uses. */
export interface HostCore {
  S: { lang: string; [field: string]: unknown };
  reduced(): boolean;
  openOverlay(overlay: { type: string }, returnFocusId: string | null): void;
  closeOverlay(): void;
  toast(message: string): void;
}

/** PODRP.store (rp-store.js, published by rp-engine.js). */
export interface RoleplayStore {
  readonly key: 'pod.design-lab.book-dragon.roleplay.v1';
  load(): StoredRoleplayProgressV1;
  save(state: StoredRoleplayProgressV1): void;
  /** Removes only the roleplay key (Design Lab). */
  reset(): void;
}

/** PODRP.debug: test and review hooks (Design Lab only). */
export interface RoleplayDebug {
  state(): { state: string; view?: string; step: number; stepId?: string; order?: unknown; [field: string]: unknown };
  choose(optionId: string): Promise<void>;
  start(scenarioId: string, options?: { quick?: boolean }): Promise<void>;
  skip(): Promise<void>;
  /** Leave the scene, to the hub (default) or to the map. */
  exit(to?: 'hub' | 'map'): void;
  /** Scene clock speed for review (1 is normal). */
  speed(factor: number): void;
  jump(stepIndex: number): Promise<void>;
  rigs(): Record<string, unknown>;
  props(): Record<string, unknown>;
  SC: unknown;
  clock: unknown;
}

/** window.PODRP. Present only once the whole engine has loaded: book.js and the dock treat a missing PODRP as "no roleplay". */
export interface PodRoleplay {
  /* the kernel, rig and scene layers (used by the art and scenario files) */
  M: unknown;
  EASE: Record<EaseName, (k: number) => number>;
  Rig: new (svgElement: unknown, def: unknown, options?: unknown) => unknown;
  SC: unknown;
  measureView(): void;
  anchor(target: Target): [number, number];
  /* the director, the store, the registry */
  director(): Director;
  store: RoleplayStore;
  /** Registers a scenario (a second one with the same id is ignored). */
  define(def: ScenarioDefinition): void;
  scenarios(): ScenarioDefinition[];
  /** Compares stable option ids only: ok when accepted, known when the id is one of the step's options. */
  evaluate(step: ScenarioStep | null | undefined, optionId: string): { ok: boolean; known: boolean };
  /* the controller and the interface */
  CTL: unknown;
  UI: unknown;
  /** Interface text in the current language ({0}, {1} filled in order). */
  tx(key: string, ...args: unknown[]): string;
  /** Picks the current language from { hu, ro } (Hungarian fallback). */
  L(text: Partial<LocalizedText> | string | null | undefined): string;
  /** Interface text in a given language (the dock's label before the hub has opened). */
  txl(lang: string, key: string): string;
  brandKey(): 'concept' | 'neutral';
  /** An interface icon as SVG markup. */
  ic(name: string, cls?: string): string;
  /* host integration (book.js) */
  /** The core's overlay renderer: returns the mount markup; the persistent root is re-inserted. */
  overlay(core: HostCore, overlay: { type: string }): string;
  /** Opens the conversation hub as the core overlay 'rp' (the dock's Podi tab). */
  open(core: HostCore): void;
  /** After any overlay closes: when it was the roleplay, stops its clock, timers, tickers and sounds. */
  hostClosed(): void;
  connect(links: HostLinks): void;
  debug: RoleplayDebug;
  /** rp-art.js: placeholder art drawn in code. */
  art: {
    FLOOR: number;
    CT: number;
    PT: number;
    restaurant(options?: { brand?: string; avatar?: unknown; lite?: boolean }): SceneEnvironment;
    PROPS: Record<string, unknown>;
    /** The learner's rig, dressed from the avatar configuration. */
    learner(avatar?: unknown): { svg: string; def: unknown };
    podi(): { svg: string; def: unknown };
    card(brandKey: 'concept' | 'neutral'): string;
    stepIcon(icon: string): string;
  };
}
