import type { ContentLocale, Locale } from '../../../core/domain/locale';
import type { AvatarConfig } from '../art/avatar';
import type { Director } from './director';
import type { SceneEnv, SceneDef } from './scene';

/*
 * A roleplay scenario (the prototype's PODRP.define() contract, contracts/roleplay.d.ts): its text, its art, its steps
 * with their answers and reactions, and the choreography that plays them. The engine keeps the scenario's order state
 * opaque (`object`); the scenario's own functions read it with its own type.
 */

/** Authored text, in the two languages the scenes are written in (an English interface reads the Hungarian). */
export type LText = Readonly<Record<ContentLocale, string>>;

/** One answer of a step: its line, its explanation, and the reaction it plays (a wrong one returns its undo). */
export type ScenarioOption = Readonly<{
  id: string;
  ro: string;
  hu: string;
  /** Why a wrong answer is wrong (the tip). */
  explain?: LText;
  voice?: string;
  gesture?: string;
}> & {
  react(
    D: Director,
    order: object,
    o: Readonly<{ fast: boolean; calm?: boolean }>,
  ): Promise<unknown>;
};

/** One question Podi asks, with the answers offered and those accepted. */
export type ScenarioStep = Readonly<{
  id: string;
  icon: string;
  label: LText;
  options: readonly ScenarioOption[];
  accept: readonly string[];
  key?: Readonly<{ ro: string; hu?: string }>;
  hint: LText;
  words?: readonly (readonly [string, string])[];
}> & {
  ask(D: Director, order: object): Promise<void>;
  commit(order: object, optionId: string): void;
};

/** The concept brand or the neutral fallback (data, replaceable). */
export type Branding = Readonly<{
  name?: string | null;
  status?: string;
  /** Sponsor configuration: fields only, inactive; nothing is tracked or collected. */
  sponsor?: Readonly<Record<string, unknown>>;
  scene: LText;
  intro: LText;
  disclaimer?: LText | null;
}>;

/** A narrator caption: a Romanian line and/or interface text. */
export type Caption = Readonly<{ ro?: string; ui?: LText | string }>;

export type ScenarioDef = SceneDef &
  Readonly<{
    id: string;
    minutes: number;
    kicker: LText;
    title: LText;
    branding: Readonly<Record<'concept' | 'neutral', Branding>>;
    steps: readonly ScenarioStep[];
    completion: Readonly<{
      title: LText;
      phrases: readonly Readonly<{ ro: string; hu: string }>[];
    }>;
    /** The interior soundscape that replaces the map's (the audio engine's interiors). */
    ambience?: string;
    /** Scene cue → sound asset (with options); '<cue>@<rig>' is a per-actor variant. */
    audio?: Readonly<Record<string, string | readonly [string, Readonly<Record<string, unknown>>]>>;
    /** Recording id → same-origin file (none are recorded yet). */
    voiceFiles?: Readonly<Record<string, string>>;
  }> & {
    desc(brand: Branding): LText;
    cardArt(brandKey: string): string;
    stepIcon(key: string): string;
    env(o: Readonly<{ brand: string; avatar: AvatarConfig | null; lite: boolean }>): SceneEnv;
    order(): object;
    sync(D: Director, order: object, step: number, phase: string): void;
    intro(D: Director, o: Readonly<{ replay: boolean; lang: Locale }>): Promise<void>;
    learnerSays(D: Director, step: ScenarioStep, opt: ScenarioOption, order: object): Promise<void>;
    finale(D: Director, order: object): Promise<void>;
    ambient?(t: number, dt: number, o: Readonly<{ calm: boolean; lite: boolean }>): void;
  };
