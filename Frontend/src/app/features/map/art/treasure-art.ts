import type { TreasureKind } from '../../../core/domain/map/treasures';
import { gStops } from './draw-kit';
import type { IconKey } from './icons';

/*
 * The treasure chests on the map (the prototype's features/treasure.js chestArt()), verbatim: a small storybook chest,
 * closed while undiscovered (its kind stays a surprise), opening once on its first discovery with its emblem in the
 * light, and afterwards a quiet keepsake token. The river chest is half under water: below the waterline it is drawn
 * as a tinted, fading reflection, with ripples, glints and bubbles.
 */

/** The interface icon of each treasure kind. */
export const IC_KIND: Readonly<Record<TreasureKind, IconKey>> = {
  words: 'words',
  dialog: 'dialog',
  culture: 'culture',
  cosmetic: 'cosmetic',
};

const CHEST_EMBLEM: Readonly<Record<TreasureKind, string>> = {
  words:
    '<path d="M-4.6 -2.6q2.3-1 4.6 0 2.3-1 4.6 0v6.2q-2.3-1-4.6 0-2.3-1-4.6 0Z" fill="#FBF8F3"/><path d="M0 -2.6v6.2" stroke="#127370" stroke-width=".9"/>',
  dialog:
    '<path d="M-4.6 -3.4h9.2a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6h-4.8l-2.7 2.1v-2.1h-1.7a1.6 1.6 0 0 1-1.6-1.6v-3.2a1.6 1.6 0 0 1 1.6-1.6Z" fill="#FBF8F3"/>',
  culture:
    '<path d="M0 -4.6l1.6 3.3 3.6.5-2.6 2.5.6 3.6L0 3.6l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#FFE7A6"/>',
  cosmetic:
    '<path d="M-3.8 -1.4l2-2.4h3.6l2 2.4L0 3.4Z" fill="#A8E3D6"/><path d="M-3.8 -1.4h7.6M-1.8 -3.8 0 -1.4l1.8-2.4" stroke="#127370" stroke-width=".7" fill="none"/>',
};
const CHC = {
  line: '#7A5236',
  wood: '#B98559',
  woodLo: '#A0714A',
  woodHi: '#C99A70',
  lid: '#C2905F',
  lidLo: '#A87B52',
  lidHi: '#D3A87C',
  gold: '#D8B86E',
  goldLo: '#BC9A55',
  goldHi: '#E8D3A0',
  dark: '#4A2E18',
  grain: '#946642',
} as const;
const CH_DEFS = (id: string): string =>
  `<radialGradient id="${id}gl">${gStops([
    [0, '#FFF6CF', 0.95],
    [0.5, '#FFD45C', 0.45],
    [1, '#FFC83D', 0],
  ])}</radialGradient>` +
  `<clipPath id="${id}bc"><rect x="7.4" y="20.6" width="33.2" height="18" rx="3.6"/></clipPath>` +
  `<clipPath id="${id}lc"><path d="M6.6 21.6V15.4Q6.6 6.2 24 6.2t17.4 9.2v6.2Z"/></clipPath>`;
/** Chest body (planks, straps, rivets) in a 48 × 44 box; the lid sits on y = 21. */
const chestBody = (id: string): string =>
  `<rect x="7.4" y="20.6" width="33.2" height="18" rx="3.6" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.8" stroke-linejoin="round"/>` +
  `<g clip-path="url(#${id}bc)"><rect x="7" y="20" width="34" height="19" fill="${CHC.wood}"/><rect x="7" y="33" width="34" height="6" fill="${CHC.woodLo}"/>` +
  `<path d="M7 27h34M7 33h34" stroke="${CHC.grain}" stroke-width="1"/><path d="M7 28.1h34" stroke="${CHC.woodHi}" stroke-width=".9" opacity=".7"/>` +
  [10.6, 33.4]
    .map(
      (x) =>
        `<rect x="${String(x)}" y="19" width="4" height="21" fill="${CHC.gold}"/><rect x="${String(x)}" y="33" width="4" height="7" fill="${CHC.goldLo}"/>`,
    )
    .join('') +
  `</g>`;
const chestLock = (): string =>
  `<path d="M19.4 17.8h9.2v6.8q0 4.2-4.6 5.8-4.6-1.6-4.6-5.8Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.6" stroke-linejoin="round"/>` +
  `<path d="M19.4 17.8h9.2v6.8q0 4.2-4.6 5.8-4.6-1.6-4.6-5.8Z" fill="${CHC.gold}"/><path d="M19.4 25.4q.6 3.6 4.6 5 4-1.4 4.6-5v-.8q-.6 3.4-4.6 4.6-4-1.2-4.6-4.6Z" fill="${CHC.goldLo}"/>` +
  `<circle cx="24" cy="22.8" r="1.6" fill="${CHC.line}"/><path d="M24 23.4v3" stroke="${CHC.line}" stroke-width="1.5" stroke-linecap="round"/>`;
/** Domed lid (closed): outline, wood, lower band, a flat light on the upper-left, straps and the gold rim. */
const chestLid = (id: string): string =>
  `<path d="M6.6 21.6V15.4Q6.6 6.2 24 6.2t17.4 9.2v6.2Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.8" stroke-linejoin="round"/>` +
  `<g clip-path="url(#${id}lc)"><rect x="6" y="5" width="36" height="17" fill="${CHC.lid}"/><rect x="6" y="16.4" width="36" height="6" fill="${CHC.lidLo}"/>` +
  `<path d="M9.6 13Q11.2 9 18.6 8.2" fill="none" stroke="${CHC.lidHi}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>` +
  `<path d="M7 12.6Q24 7.6 41 12.6" fill="none" stroke="${CHC.grain}" stroke-width=".9" opacity=".6"/>` +
  [10.6, 33.4]
    .map(
      (x) =>
        `<rect x="${String(x)}" y="4" width="4" height="18" fill="${CHC.gold}"/><rect x="${String(x)}" y="16.4" width="4" height="6" fill="${CHC.goldLo}"/>`,
    )
    .join('') +
  `</g>` +
  `<rect x="5.8" y="19.2" width="36.4" height="3.8" rx="1.6" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.2"/><rect x="5.8" y="19.2" width="36.4" height="3.8" rx="1.6" fill="${CHC.gold}"/>` +
  `<rect x="5.8" y="21.2" width="36.4" height="1.8" rx=".9" fill="${CHC.goldLo}"/>`;
/** The water band of the river chest (or the ripple under its token). */
const chestWater = (id: string, token: boolean): string =>
  token
    ? '<ellipse class="w-chest-ripple" cx="0" cy="5.6" rx="9.5" ry="2.2" fill="none" stroke="#fff" stroke-width=".7" opacity=".75"/>'
    : `<ellipse cx="24" cy="34.6" rx="23.4" ry="7.4" fill="url(#${id}wt)"/>` +
      '<path d="M5 31.4q4.75-1.2 9.5 0t9.5 0 9.5 0 9.5 0" stroke="#F4FCFC" stroke-width="1" fill="none" opacity=".95"/>' +
      '<path d="M9 33.6h6M27 34.6h8" stroke="#E8FAFA" stroke-width=".6" stroke-linecap="round" opacity=".6"/>' +
      '<ellipse class="w-chest-ripple" cx="24" cy="32" rx="21" ry="3.4" fill="none" stroke="#fff" stroke-width=".75"/><ellipse class="w-chest-ripple is-b" cx="24" cy="32" rx="21" ry="3.4" fill="none" stroke="#fff" stroke-width=".6"/>' +
      '<path class="w-chest-glint" d="M14 36.4l.5 1 1 .5-1 .5-.5 1-.5-1-1-.5 1-.5Z" fill="#FFE7A6"/><path class="w-chest-glint is-b" d="M32 35.6l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4Z" fill="#FFE7A6"/>' +
      '<g class="w-chest-bubbles"><circle cx="16" cy="30" r="1"/><circle cx="31" cy="30" r=".8"/><circle cx="24" cy="30" r="1.25"/><circle cx="20" cy="30" r=".6"/></g>';

const n = (v: number): string => String(v);

/**
 * The chest: closed (kind null), opening (the first discovery) or the keepsake token (kind, not opening); dry, or
 * half-submerged (wet).
 */
export function chestArt(kind: TreasureKind | null, opening: boolean, wet: boolean): string {
  const id = 'ch' + (wet ? 'w' : 'd') + (kind ? (opening ? 'o' : 't') : 'c');
  const emb = `<g transform="translate(24 11.5)"><circle r="6.2" fill="#2A7F78" stroke="#E8D3A0" stroke-width="1"/><circle r="5" fill="none" stroke="#2A9A8F" stroke-width=".6"/>${CHEST_EMBLEM[kind ?? 'words']}</g>`;
  if (kind && !opening) {
    return (
      `<svg class="w-chest is-token" viewBox="-11 -11 22 22" aria-hidden="true" focusable="false"><defs>${CH_DEFS(id)}</defs>${wet ? chestWater(id, true) : ''}<circle cy="1.6" r="9.6" fill="#1E2A3B" opacity=".12"/>` +
      `<circle cy="1.4" r="9.4" fill="#A88848"/><circle r="9.4" fill="#D8B86E"/><path d="M-9.4 0a9.4 9.4 0 0 0 18.8 0 9.4 9.4 0 0 1-18.8 1.6Z" fill="#BC9A55"/><circle r="6.8" fill="#2A7F78"/>` +
      emb
        .replace('translate(24 11.5)', 'translate(0 0) scale(1.05)')
        .replace(/<circle r="6.2"[^>]*\/><circle r="5"[^>]*\/>/, '') +
      `<g transform="translate(6.6 6.4)"><circle cy=".7" r="3.8" fill="#4E8A3F"/><circle r="3.8" fill="#7DB862"/><path d="M-1.7 0-.4 1.3 1.8-1.1" stroke="#FFFBEA" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
    );
  }
  // Below the waterline the chest is seen through the water: a tinted copy that fades out with depth.
  const sink = wet
    ? `<clipPath id="${id}dry"><rect x="-4" y="-8" width="56" height="39.4"/></clipPath><clipPath id="${id}wet"><rect x="-4" y="31.4" width="56" height="14"/></clipPath>` +
      `<linearGradient id="${id}fg" x1="0" y1="31.4" x2="0" y2="40.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="${id}fade" maskUnits="userSpaceOnUse" x="-4" y="30" width="56" height="16"><rect x="-4" y="30" width="56" height="16" fill="url(#${id}fg)"/></mask>` +
      `<radialGradient id="${id}wt" cx=".5" cy=".42" r=".55"><stop offset="0" style="stop-color:var(--wtr, #56B2B8)" stop-opacity=".6"/><stop offset=".7" style="stop-color:var(--wtr, #56B2B8)" stop-opacity=".34"/><stop offset="1" style="stop-color:var(--wtr, #56B2B8)" stop-opacity="0"/></radialGradient>`
    : '';
  const shadow = wet
    ? ''
    : '<ellipse class="w-chest-shadow" cx="24.6" cy="39.2" rx="17.5" ry="2.8" fill="#1E2A3B" opacity=".13"/>';
  // a little tuft at the foot of the chest, so it sits in the ground (the colour follows the season in CSS)
  const tuft = wet
    ? ''
    : '<path class="w-chest-tuft" d="M3.6 40.6q.6-4.2 2.4-6.4-.1 2.8.6 4 .9-3.4 2.8-4.8-.9 3.6-.3 7.2Z"/><path class="w-chest-tuft" d="M44.6 40.6q-.5-3.6-2.2-5.6.1 2.4-.5 3.6-.8-2.6-2.4-3.8.6 3 .1 5.8Z"/>';
  const spk = (x: number, y: number, s: number, cls: string): string =>
    `<path class="${cls}" d="M${n(x)} ${n(y - 3 * s)}q${n(0.5 * s)} ${n(2.5 * s)} ${n(3 * s)} ${n(3 * s)}-${n(2.5 * s)} ${n(0.5 * s)}-${n(3 * s)} ${n(3 * s)}-${n(0.5 * s)}-${n(2.5 * s)}-${n(3 * s)}-${n(3 * s)} ${n(2.5 * s)}-${n(0.5 * s)} ${n(3 * s)}-${n(3 * s)}Z" fill="#FFF4D2"/>`;
  let art: string;
  if (!kind) {
    art =
      `<g class="w-chest-body">` +
      chestBody(id) +
      '<path class="w-chest-seam" d="M11.6 22.6h24.8" stroke="#F6E2A8" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".55"/>' +
      `<g class="w-chest-lid">${chestLid(id)}</g>` +
      chestLock() +
      '</g>' +
      tuft +
      spk(42.4, 7.4, 0.8, 'w-chest-spk');
  } else {
    art =
      `<g class="w-chest-body"><g class="w-chest-lid"><path d="M8 21.4 5.2 6.8Q24 1.4 42.8 6.8L40 21.4Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M9.6 20.4 7.4 8.4Q24 4 40.6 8.4L38.4 20.4Z" fill="#7E5434"/><path d="M9.6 20.4 8.6 14.6Q24 11 39.4 14.6L38.4 20.4Z" fill="#65432A"/>` +
      `<path d="M5.2 6.8Q24 1.4 42.8 6.8l-.5 2.6Q24 4.2 5.7 9.4Z" fill="${CHC.gold}"/><path d="M12 5.2l1 3.2M34.6 4.8l-1 3.2" stroke="${CHC.goldLo}" stroke-width="3"/></g>` +
      '<path class="w-chest-rays" d="M14.6 21 8.6 2.6h6.8L19.4 21ZM21.4 21l-1.2-20h7.6L26.6 21ZM28.6 21l4-18.4h6.8L33.4 21Z" fill="#FFEFC4" opacity=".4"/>' +
      `<ellipse class="w-chest-glow" cx="24" cy="21" rx="16" ry="4.6" fill="url(#${id}gl)"/><rect x="8.4" y="19.4" width="31.2" height="3.6" rx="1.2" fill="#3A220D"/>` +
      chestBody(id) +
      emb +
      '</g>' +
      '<g class="w-chest-burst">' +
      (
        [
          [8, 8],
          [40, 6],
          [4, 24],
          [44, 20],
        ] as const
      )
        .map(
          ([x, y]) =>
            `<path d="M${n(x)} ${n(y - 2.6)}q.4 2.2 2.6 2.6-2.2.4-2.6 2.6-.4-2.2-2.6-2.6 2.2-.4 2.6-2.6Z" fill="#FFEFC4"/>`,
        )
        .join('') +
      '</g>';
  }
  const body = wet
    ? `<g clip-path="url(#${id}dry)">${art}</g><g mask="url(#${id}fade)"><g clip-path="url(#${id}wet)" class="w-chest-under" opacity=".6" transform="translate(0 .8)">${art.replace(/class="w-chest-(aura|spk|rays|burst)[^"]*"/g, 'class="is-gone"')}</g></g>${chestWater(id, false)}`
    : art;
  return `<svg class="w-chest${kind ? ' is-open' : ''}${wet ? ' is-wet' : ''}" viewBox="0 0 48 44" aria-hidden="true" focusable="false"><defs>${CH_DEFS(id)}${sink}</defs>${shadow}${body}${kind ? tuft : ''}</svg>`;
}
