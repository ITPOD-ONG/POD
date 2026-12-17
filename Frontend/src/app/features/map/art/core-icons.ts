import { gameIcon } from './game-icons';

/*
 * The shared core's outline icons (the prototype's shared/core.js, 24 px grid, 2 px stroke).
 *
 * On the world screens the prototype swapped every one of them, after each render, for the illustrated library icon
 * (book.js gameIcons(), matched by markup): gameCoreIcon() draws that final form directly. The world-selection
 * screen was never swapped and keeps the outline form (coreIcon()).
 */
const I = {
  learn:
    '<path d="M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 18h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16"/>',
  practice:
    '<path d="M4.5 12a7.5 7.5 0 0 1 13.2-4.9L20 9.5M20 4.5v5h-5M19.5 12a7.5 7.5 0 0 1-13.2 4.9L4 14.5M4 19.5v-5h5"/>',
  opps: '<path d="M3 20h18M12 4 4.5 20M12 4l7.5 16M9.5 20 12 14l2.5 6"/>',
  profile: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0"/>',
  talk: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
  bridge: '<path d="M2 10h20M4.5 10v9M19.5 10v9M8 19a4 4 0 0 1 8 0M4.5 10a7.5 5 0 0 1 15 0"/>',
  xp: '<path d="M12 3.5 14 9l5.5.4-4.2 3.6 1.3 5.5L12 15.6l-4.6 2.9 1.3-5.5L4.5 9.4 10 9Z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13Z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2"/>',
  target: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
} as const;
export type CoreIconKey = keyof typeof I;

/** The outline icon. */
export const coreIcon = (k: CoreIconKey, cls = ''): string =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;

/** Core icon -> illustrated library name (book.js CORE_GI). */
const CORE_GI: Readonly<Record<CoreIconKey, string>> = {
  learn: 'map',
  practice: 'book',
  opps: 'signpost',
  profile: 'profile',
  talk: 'voice',
  bridge: 'bridge',
  xp: 'star',
  x: 'close',
  lock: 'lockMuted',
  check: 'check',
  clock: 'clock',
  target: 'goal',
  arrow: 'next',
  down: 'arrow',
};

/** The icon as the world screens show it: the library icon, keeping the outline icon's class list. */
export const gameCoreIcon = (k: CoreIconKey, cls = ''): string => gameIcon(CORE_GI[k], `ic ${cls}`);
