/*
 * The accessibility options of the settings (D-073), kept on the device: larger text, high contrast, a sound-free
 * mode that shows what would be heard, and a one-handed mode for the left or the right hand. Pure rules: what is
 * stored and how it is read back, and which sounds have a caption.
 */

export const HANDS = ['both', 'left', 'right'] as const;
export type Hand = (typeof HANDS)[number];

export type AccessSettings = Readonly<{
  /** The pages' and sheets' text and controls are drawn a fifth larger. */
  largeText: boolean;
  /** Stronger text colours and outlines on the interface (not on the map's picture). */
  highContrast: boolean;
  /** No sound is played, and what would be heard is shown as a caption. */
  soundFree: boolean;
  /** 'left' or 'right': the controls come within reach of that hand's thumb. */
  hand: Hand;
}>;

/** The three options that are on or off. */
export const ACCESS_SWITCHES = ['largeText', 'highContrast', 'soundFree'] as const;
export type AccessSwitch = (typeof ACCESS_SWITCHES)[number];

export const DEFAULT_ACCESS: AccessSettings = {
  largeText: false,
  highContrast: false,
  soundFree: false,
  hand: 'both',
};

/**
 * The saved options, read back. Anything that is not what serializeAccess() writes counts as the default, option by
 * option: storage can be empty, or hold what a later version wrote.
 */
export function parseAccess(saved: string | null): AccessSettings {
  if (!saved) return DEFAULT_ACCESS;
  let value: unknown;
  try {
    value = JSON.parse(saved);
  } catch {
    return DEFAULT_ACCESS;
  }
  if (typeof value !== 'object' || value === null) return DEFAULT_ACCESS;
  const v = value as Record<string, unknown>;
  return {
    largeText: v['largeText'] === true,
    highContrast: v['highContrast'] === true,
    soundFree: v['soundFree'] === true,
    hand: HANDS.find((h) => h === v['hand']) ?? 'both',
  };
}

export const serializeAccess = (access: AccessSettings): string =>
  JSON.stringify({
    largeText: access.largeText,
    highContrast: access.highContrast,
    soundFree: access.soundFree,
    hand: access.hand,
  });

/** Whether any option differs from the default. */
export const hasAccess = (access: AccessSettings): boolean =>
  access.largeText || access.highContrast || access.soundFree || access.hand !== 'both';

/**
 * What a sound says, for the sound-free mode's captions. A sound has a caption when it tells the learner something
 * (an answer was right, a plank was laid, a door opened in the scene). The sounds of a movement that is seen on the
 * screen as it happens (a tap, a step, an object picked up or put down) have none: the movement is their picture.
 */
export const SOUND_CAPTIONS = [
  'correct',
  'retry',
  'reveal',
  'xp',
  'reward',
  'discovery',
  'plank',
  'region',
  'bridge',
  'doorOpen',
  'doorClose',
  'sizzle',
  'till',
  'paid',
  'cheer',
] as const;
export type SoundCaption = (typeof SOUND_CAPTIONS)[number];

const CAPTION_OF: Readonly<Record<string, SoundCaption>> = {
  'sfx.answer.correct': 'correct',
  'sfx.rp.correct': 'correct',
  'sfx.answer.retry': 'retry',
  'sfx.rp.boing': 'retry',
  'sfx.rp.droop': 'retry',
  'sfx.rp.whoa': 'retry',
  'sfx.rp.hmm': 'retry',
  'sfx.answer.reveal': 'reveal',
  'sfx.xp': 'xp',
  'sfx.achievement': 'reward',
  'sfx.discovery': 'discovery',
  'sfx.plank': 'plank',
  'sfx.region.unlock': 'region',
  'sfx.bridge.complete': 'bridge',
  'sfx.rp.door.open': 'doorOpen',
  'sfx.rp.door.close': 'doorClose',
  'sfx.rp.sizzle': 'sizzle',
  'sfx.rp.key': 'till',
  'sfx.rp.terminal': 'till',
  'sfx.rp.paid': 'paid',
  'sfx.rp.cheer': 'cheer',
};

/** The caption of a sound effect, or null when it has none. */
export const soundCaption = (id: string): SoundCaption | null =>
  Object.hasOwn(CAPTION_OF, id) ? (CAPTION_OF[id] ?? null) : null;
