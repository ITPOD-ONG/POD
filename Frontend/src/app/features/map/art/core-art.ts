import { rd } from './draw-kit';
import { esc } from './escape';

/*
 * The shared core's figures (the prototype's shared/core.js): the stylised people, the goal ring and the streak
 * bridge. Pure string builders.
 */

export type PersonLook = Readonly<{
  skin: string;
  hair: string;
  hairStyle?: 'short' | 'bun' | 'bob';
  top: string;
  shade: string;
  bottom: string;
  accent?: string;
  shoe?: string;
}>;

/** The three people of the world (book.js register({ people })). */
export const PEOPLE = {
  ana: {
    skin: '#B27A55',
    hair: '#2A211C',
    hairStyle: 'bun',
    top: '#127370',
    shade: '#0E5755',
    bottom: '#1E2A3B',
    accent: '#FFC83D',
  },
  bence: {
    skin: '#E0B08A',
    hair: '#5C4330',
    hairStyle: 'short',
    top: '#FFC83D',
    shade: '#F0B52C',
    bottom: '#33405A',
    accent: '#FFC83D',
  },
  ilona: {
    skin: '#C98F6B',
    hair: '#A8A69A',
    hairStyle: 'bob',
    top: '#FFC83D',
    shade: '#E0A82A',
    bottom: '#127370',
    accent: '#FBF8F3',
  },
} as const satisfies Readonly<Record<string, PersonLook>>;

export type PersonOptions = {
  pose?: 'wave';
  bust?: boolean;
  face?: boolean;
  label?: string;
  cls?: string;
};

/** Mature, stylised, faceless-by-default geometric figure. */
export function person(p: PersonLook, o: PersonOptions = {}): string {
  const { skin, hair, hairStyle = 'short', top, shade, bottom, accent, shoe = '#1E2A3B' } = p;
  const wave = o.pose === 'wave';
  const vb = o.bust ? '12 4 56 64' : '0 0 80 170';
  const hairBack =
    hairStyle === 'bob'
      ? `<path d="M27.5 30Q27.5 15.5 40 15.5T52.5 30V45Q52.5 48 49.5 48H30.5Q27.5 48 27.5 45Z" fill="${hair}"/>`
      : '';
  const hairFront = {
    short: `<path d="M28.6 31Q27.6 16.4 40 16Q52.6 16.4 51.6 31Q48 23.6 40 23.6T28.6 31Z" fill="${hair}"/>`,
    bun: `<circle cx="40" cy="14.5" r="6.4" fill="${hair}"/><path d="M28.6 31.5Q28.2 18 40 18T51.4 31.5Q46.5 24.5 40 24.5T28.6 31.5Z" fill="${hair}"/>`,
    bob: `<path d="M28.4 32Q29 18.4 40 18.4T51.6 32Q44 25.6 33.6 27.6Z" fill="${hair}"/>`,
  }[hairStyle];
  const face = o.face
    ? `<circle cx="35.8" cy="33.5" r="1.25" fill="${shoe}"/><circle cx="44.2" cy="33.5" r="1.25" fill="${shoe}"/>`
    : '';
  const arm = (x: number, rot: number, cls = '') =>
    `<g class="${cls}"><g transform="rotate(${rot} ${x + 4.5} 60)"><rect x="${x}" y="57" width="9" height="46" rx="4.5" fill="${shade}"/><circle cx="${x + 4.5}" cy="104.5" r="4.4" fill="${skin}"/></g></g>`;
  const legs = o.bust
    ? ''
    : `<rect x="27" y="116" width="11" height="44" rx="5" fill="${bottom}"/><rect x="42" y="116" width="11" height="44" rx="5" fill="${bottom}"/><rect x="25" y="157" width="14" height="7" rx="3.5" fill="${shoe}"/><rect x="41" y="157" width="14" height="7" rx="3.5" fill="${shoe}"/>`;
  const label = o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"';
  return (
    `<svg class="person ${o.cls || ''}" viewBox="${vb}" ${label} focusable="false">${hairBack}${legs}` +
    arm(15.5, 7) +
    arm(55.5, wave ? -150 : -7, wave ? 'pp-wave' : '') +
    `<path d="M23 70Q23 56 36 54H44Q57 56 57 70V118Q57 121 54 121H26Q23 121 23 118Z" fill="${top}"/>` +
    `<rect x="36" y="42" width="8" height="13" rx="3" fill="${skin}"/>` +
    (accent ? `<path d="M34.5 54 40 63.5 45.5 54Z" fill="${accent}"/>` : '') +
    `<ellipse cx="40" cy="32" rx="11.5" ry="13" fill="${skin}"/>${hairFront}${face}</svg>`
  );
}

/** The daily goal ring. `label` is the accessible name ("Goal: 0/30 XP"). */
export function ring(today: number, goal: number, label: string, size = 64): string {
  const pct = Math.min(1, today / goal),
    c = 2 * Math.PI * 26;
  return (
    `<svg class="ring" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${esc(label)}">` +
    `<circle class="ring-track" cx="32" cy="32" r="26" fill="none"/>` +
    `<circle class="ring-val" cx="32" cy="32" r="26" fill="none" stroke-dasharray="${rd(c)}" stroke-dashoffset="${rd(c * (1 - pct))}" transform="rotate(-90 32 32)"/>` +
    `<text class="ring-txt" x="32" y="36.5" text-anchor="middle">${Math.round(pct * 100)}%</text></svg>`
  );
}

export type StreakWeek = Readonly<{ week: readonly number[]; todayIdx: number }>;

/**
 * The streak bridge: one plank per day of the week. `days` is the localised "Mon,Tue,…" list and `label` the
 * accessible name ("4 days in a row").
 */
export function streakBridge(
  w: StreakWeek,
  days: readonly string[],
  label: string,
  variant: 'flat' | 'iso' | 'line' = 'flat',
  animate = false,
): string {
  const width = 30,
    gap = 4,
    x0 = 27;
  const planks = w.week
    .map((on, i) => {
      const x = x0 + i * (width + gap),
        today = i === w.todayIdx;
      return (
        `<g class="plank${on ? ' on' : ''}${today ? ' today' : ''}${animate && today ? ' plank-new' : ''}" style="--i:${i}">` +
        (variant === 'iso'
          ? `<path class="plank-side" d="M${x} 47h${width}l-3 5h-${width - 6}z"/>`
          : '') +
        `<rect class="plank-top" x="${x}" y="34" width="${width}" height="13" rx="${variant === 'line' ? 1.5 : 3.5}"/>` +
        `<text class="plank-day" x="${x + width / 2}" y="70" text-anchor="middle">${days[i] ?? 'undefined'}</text></g>`
      );
    })
    .join('');
  return (
    `<svg class="bridge bridge-${variant}" viewBox="0 0 292 76" role="img" aria-label="${esc(label)}">` +
    `<path class="bridge-arch" d="M20 30Q146 -6 272 30" fill="none"/>` +
    `<path class="bridge-hangers" d="${w.week
      .map((_, i) => {
        const x = x0 + i * (width + gap) + width / 2;
        return `M${rd(x)} ${rd(Math.max(8, 30 - (1 - Math.pow((x - 146) / 126, 2)) * 18))}V34`;
      })
      .join('')}" fill="none"/>` +
    `<path class="bridge-water" d="M4 74q18-4 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0" fill="none"/>` +
    `<rect class="bridge-tower" x="12" y="20" width="11" height="38" rx="3"/><rect class="bridge-tower" x="269" y="20" width="11" height="38" rx="3"/>` +
    planks +
    `</svg>`
  );
}
