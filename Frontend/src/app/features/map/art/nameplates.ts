import type { LessonStatus } from '../../../core/domain/map/map-progress';
import { rd, STAR_D } from './draw-kit';

/*
 * Lesson nameplates (the pure parts of the prototype's features/nameplates.js), verbatim. Each lesson name sits on a
 * warm cream plaque with an organic outline and a flat lower shade band; the badge nearest the checkpoint carries the
 * number: a green rosette when done, a big honey star for the current lesson, a stone disc when locked (the level test
 * shows a star). State is also carried by the label text and its icon, never by colour alone. The placement solver
 * (where each plaque goes) reads the page: NameplatesDirective.
 */

/** Plaque side: right, left, below or above the checkpoint. */
export type PlateSide = 'r' | 'l' | 'b' | 't';
export type PlateAt = readonly [PlateSide, number, number];

/** The authored first guess [side, dx, dy] per lesson; the solver uses it as a tie-breaker. */
export const PLATE_AT: Readonly<Record<string, PlateAt>> = {
  l1: ['r', 0, 0],
  l2: ['l', 0, 0],
  l3: ['l', 0, 0],
  l4: ['r', 0, 0],
  l5: ['r', 0, 0],
  l6: ['l', 0, 8],
  p1: ['b', 32, -4],
  l7: ['l', 0, 0],
  l8: ['r', 4, 0],
};
export const plateAt = (key: string): PlateAt => PLATE_AT[key] ?? ['r', 0, 0];

type BadgeKind = 'rosette' | 'star' | 'disc';
type PlateLook = Readonly<{
  body: string;
  shade: string;
  edge: string;
  hi: string;
  badge: BadgeKind;
  /** Badge colours: face, inner face, lower edge, light. */
  b: readonly [string, string, string, string];
}>;

/** Plaque colours per state; the journey card's region medals reuse the badges. */
export const PL: Readonly<Record<LessonStatus, PlateLook>> = {
  done: {
    body: '#FFF8E9',
    shade: '#F5E6C8',
    edge: '#E3C894',
    hi: '#FFFFFF',
    badge: 'rosette',
    b: ['#7DCB58', '#62B245', '#3F8A30', '#B4E68F'],
  },
  current: {
    body: '#FFF4D2',
    shade: '#FFE6A6',
    edge: '#EDB24A',
    hi: '#FFFDF2',
    badge: 'star',
    b: ['#FFC83D', '#F3A22C', '#C77C14', '#FFE9A0'],
  },
  locked: {
    body: '#F6F3ED',
    shade: '#E8E2D7',
    edge: '#CEC6B7',
    hi: '#FFFFFF',
    badge: 'disc',
    b: ['#E4DFD5', '#D6D0C4', '#B0A99C', '#F2EFE9'],
  },
};

/** The label keeps its top room (padding), so the plate body starts a little below the box top. */
export const PL_TOP = 5;

/** The badge's centre x and radius in label-box coordinates. */
export const plNumX = (w: number, st: LessonStatus, side: string): readonly [number, number] => {
  const rN = st === 'current' ? 14 : 12.5;
  return [side === 'l' ? w - 6 - rN : 6 + rN, rN];
};

const s = (n: number): string => String(rd(n));

/** The organic plaque outline in label-box coordinates. */
function plaqueD(w: number, y0: number, y1: number, seed: number): string {
  const r = rd((y1 - y0) / 2),
    mid = s(w / 2 + (((seed * 7) % 5) - 2) * 4),
    up = 2.6,
    down = 1.4;
  const R = String(r);
  return `M${R} ${String(y0)}Q${mid} ${s(y0 - up * 2)} ${s(w - r)} ${String(y0)}A${R} ${R} 0 0 1 ${s(w - r)} ${String(y1)}Q${mid} ${s(y1 + down * 2)} ${R} ${String(y1)}A${R} ${R} 0 0 1 ${R} ${String(y0)}Z`;
}

/** Badge shapes centred on 0,0: a 12-lobed rosette, a plump rounded star, a disc. */
export function badgeD(kind: BadgeKind, R: number): string {
  if (kind === 'disc')
    return `M0 ${String(-R)}a${String(R)} ${String(R)} 0 1 1 0 ${String(2 * R)}a${String(R)} ${String(R)} 0 1 1 0 ${String(-2 * R)}Z`;
  const pts: string[] = [],
    n = kind === 'star' ? 10 : 48;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r =
      kind === 'star'
        ? i % 2
          ? R * 0.56
          : R * 1.08
        : R * (1 + 0.085 * Math.cos(12 * (t + Math.PI / 2)));
    pts.push(`${s(r * Math.cos(t))} ${s(r * Math.sin(t))}`);
  }
  return 'M' + pts.join('L') + 'Z';
}

/** One plaque with its badge, sized to the measured label box (w × h). */
export function plateSVG(
  key: string,
  w: number,
  h: number,
  st: LessonStatus,
  side: string,
  pod: boolean,
): string {
  const p = PL[st],
    id = 'pl' + key,
    y0 = PL_TOP - 1,
    y1 = h - 2,
    bh = y1 - y0,
    pad = 16,
    my = s((y0 + y1) / 2);
  const [nx, rN] = plNumX(w, st, side);
  let seed = 0; // the sum of the key's character codes (lesson keys are ASCII)
  for (let i = 0; i < key.length; i++) seed += key.charCodeAt(i);
  const d = plaqueD(w, y0, y1, seed),
    kind: BadgeKind = pod ? (st === 'current' ? 'star' : 'rosette') : p.badge,
    b = p.b;
  const R = kind === 'star' ? rN + 3.2 : rN + 1;
  const lw = kind === 'star' ? 3.2 : 0; // rounded star corners
  const sh = (dd: string, f: string, extra = ''): string =>
    `<path d="${dd}" fill="${f}"${lw ? ` stroke="${f}" stroke-width="${String(lw)}" stroke-linejoin="round"` : ''}${extra}/>`;
  const bd = badgeD(kind, R),
    inner =
      kind === 'rosette'
        ? `<circle r="${s(R - 4.2)}" fill="${b[1]}"/><path d="M${s(-(R - 4.2) * 0.72)} ${s(-(R - 4.2) * 0.36)}a${s(R - 4.2)} ${s(R - 4.2)} 0 0 1 ${s((R - 4.2) * 0.9)} ${s(-(R - 4.2) * 0.62)}" fill="none" stroke="${b[3]}" stroke-width="1.6" stroke-linecap="round"/>`
        : kind === 'disc'
          ? `<circle r="${s(R - 3)}" fill="${b[1]}"/>`
          : '';
  const podStar = pod
    ? `<path d="${STAR_D}" transform="scale(.7)" fill="${st === 'current' ? '#FFFBEA' : '#FFF3C4'}" stroke="${st === 'current' ? '#FFFBEA' : '#FFF3C4'}" stroke-width="2.6" stroke-linejoin="round"/>`
    : '';
  const W = String(w);
  return (
    `<svg class="cp-plate" viewBox="${String(-pad)} ${String(-pad)} ${String(w + pad * 2)} ${String(h + pad * 2)}" style="left:${String(-pad)}px;top:${String(-pad)}px;width:${String(w + pad * 2)}px;height:${String(h + pad * 2)}px" aria-hidden="true" focusable="false">` +
    `<defs><clipPath id="${id}c"><path d="${d}"/></clipPath></defs>` +
    // contact shadow · lower edge · cream body · flat lower shade band · soft top light
    `<path d="${d}" fill="#3B2A14" opacity=".14" transform="translate(1.5 7)"/>` +
    `<path d="${d}" fill="${p.edge}" transform="translate(0 3.6)"/>` +
    `<path d="${d}" fill="${p.body}"/>` +
    `<g clip-path="url(#${id}c)"><rect x="0" y="${s(y1 - bh * 0.3)}" width="${W}" height="${s(bh * 0.3 + 4)}" fill="${p.shade}"/>` +
    `<path d="M${s(bh * 0.5 + 2)} ${s(y0 + 3.2)}Q${s(w / 2)} ${s(y0 - 1.6)} ${s(w - bh * 0.5 - 2)} ${s(y0 + 3.2)}" fill="none" stroke="${p.hi}" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>` +
    // the badge: lower edge, body, lower-right shade (flat), inner face, a small light
    `<g transform="translate(${s(nx)} ${my})">` +
    sh(bd, b[2], ' transform="translate(0 2)"') +
    sh(bd, b[0]) +
    (kind === 'star'
      ? `<path d="${badgeD('star', R * 0.78)}" fill="${b[3]}" opacity=".55" transform="translate(-1 -1.6)"/>`
      : '') +
    inner +
    podStar +
    `</g>` +
    (st === 'current'
      ? `<path d="M${s(side === 'l' ? 8 : w - 8)} ${s(y0 - 3)}q.5 2.4 2.8 2.8-2.3.4-2.8 2.8-.5-2.4-2.8-2.8 2.3-.4 2.8-2.8Z" fill="#FFC83D"/>`
      : '') +
    `</svg>`
  );
}
