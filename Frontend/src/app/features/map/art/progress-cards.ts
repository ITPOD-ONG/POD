import { PLANKS, type RegionState } from '../../../core/domain/map/map-progress';
import { rd, STAR_D } from './draw-kit';
import { badgeD, PL } from './nameplates';

/*
 * The art of the progress cards (the prototype's ui/progress-cards.js), verbatim: the illustrated bridge of the bridge
 * card and the region medals of the journey card. Neither card is shown any more (D-050, D-055: the bridge's planks
 * are a meter in the header); their art is kept with its tests.
 */

/**
 * A region medal in the nameplate language: a green rosette with ribbon tails (explored), a honey star (you are here),
 * a stone disc with a lock (not yet). The state is also written beside it, never colour alone.
 */
export function regionMedal(st: RegionState): string {
  const k = st === 'done' ? 'rosette' : st === 'now' ? 'star' : 'disc',
    R = k === 'star' ? 13.6 : 14;
  const b = (st === 'done' ? PL.done : st === 'now' ? PL.current : PL.locked).b,
    d = badgeD(k, R);
  const lw = k === 'star' ? ` stroke-width="3.6" stroke-linejoin="round"` : '';
  const sh = (f: string, x = ''): string =>
    `<path d="${d}" fill="${f}"${lw ? ` stroke="${f}"${lw}` : ''}${x}/>`;
  const tails =
    st === 'done'
      ? `<path d="M-8.6 6.4-12 21l4.6-2.4 3 4 3-13.4Z" fill="#0F6B63"/><path d="M8.6 6.4 12 21l-4.6-2.4-3 4-3-13.4Z" fill="#F26B4F"/>`
      : '';
  const glyph =
    st === 'done'
      ? `<circle r="9.6" fill="${b[1]}"/><path d="M-5 .6l3.4 3.4 6.8-7" fill="none" stroke="${b[2]}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.4)"/><path d="M-5 .6l3.4 3.4 6.8-7" fill="none" stroke="#FFFBEA" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
      : st === 'now'
        ? `<path d="${badgeD('star', R * 0.62)}" fill="${b[3]}" stroke="${b[3]}" stroke-width="2" stroke-linejoin="round" transform="translate(0 .6)"/><circle cy="1" r="2.6" fill="#C77A16"/>`
        : `<circle r="10.6" fill="${b[1]}"/><path d="M-3.4-1.2v-2.6a3.4 3.4 0 0 1 6.8 0v2.6" fill="none" stroke="#8D8577" stroke-width="2.4"/><rect x="-5.4" y="-1.8" width="10.8" height="8.4" rx="2.4" fill="#8D8577"/><circle cy="2.2" r="1.3" fill="#E4DFD5"/>`;
  return `<svg class="w-medal" viewBox="-20 -18 40 42" aria-hidden="true" focusable="false">${tails}${sh(b[2], ' transform="translate(0 2.2)"')}${sh(b[0])}${glyph}</svg>`;
}

const s = (n: number): string => String(rd(n));

/**
 * The bridge card's picture (the content of svg.w-bridgesvg): flat-shaded wooden planks with a darker lower edge,
 * recessed empty slots, teal posts with honey caps, a rope rail with hangers and a soft water band. Planks laid this
 * visit (`fresh`, in the order they were laid) animate in.
 */
export function bridgeArt(built: number, fresh: readonly number[]): string {
  let planks = '';
  for (let i = 0; i < PLANKS; i++) {
    const x = 34 + i * 19.4,
      on = i < built,
      last = i === PLANKS - 1,
      X = String(x);
    const [f, lo, hi] = last
      ? ['#FFC83D', '#DB9A2C', '#FFE7A0']
      : i % 2
        ? ['#CF8A4A', '#A9652E', '#E6AC70']
        : ['#D99A58', '#B06F35', '#EDBB80'];
    planks += on
      ? `<g class="w-bplank${fresh.includes(i) ? ' is-new' : ''}" style="--d:${String(fresh.indexOf(i) * 0.14)}s">` +
        `<rect x="${X}" y="48.6" width="17.4" height="11.4" rx="2.6" fill="${lo}"/><rect x="${X}" y="47" width="17.4" height="10" rx="2.6" fill="${f}"/>` +
        `<path d="M${s(x + 3)} ${String(50)}H${s(x + 11)}" stroke="${hi}" stroke-width="1.6" stroke-linecap="round"/>` +
        (last
          ? `<path d="${STAR_D}" transform="translate(${s(x + 8.7)} 52.4) scale(.26)" fill="#FFFBEA"/>`
          : `<circle cx="${s(x + 3.4)}" cy="54.4" r="1.1" fill="${lo}"/><circle cx="${s(x + 14)}" cy="54.4" r="1.1" fill="${lo}"/>`) +
        `</g>`
      : `<rect x="${String(x + 0.6)}" y="49" width="16.2" height="9" rx="2.4" fill="#EADFC8"/><rect x="${String(x + 0.6)}" y="49" width="16.2" height="2.6" rx="1.3" fill="#D9CAAB"/>`;
  }
  const nx = 34 + built * 19.4 + 8.7,
    done = built >= PLANKS,
    NX = String(nx);
  const post = (x: number): string =>
    `<rect x="${String(x)}" y="20" width="14" height="52" rx="4" fill="#0F6B63"/><rect x="${String(x)}" y="18" width="14" height="50" rx="4" fill="#23A091"/>` +
    `<rect x="${String(x + 9)}" y="22" width="3.4" height="44" rx="1.7" fill="#1A897D"/><rect x="${String(x + 2.6)}" y="22" width="2.2" height="30" rx="1.1" fill="#5FC8B9"/>` +
    `<circle cx="${String(x + 7)}" cy="17" r="7" fill="#DB9A2C"/><circle cx="${String(x + 7)}" cy="15.6" r="6.4" fill="#FFC83D"/><circle cx="${String(x + 5)}" cy="13.8" r="1.8" fill="#FFE7A0"/>`;
  const rope = done ? 'M27 24Q160 -2 293 24' : 'M27 24Q160 18 293 24';
  const hangers = [70, 115, 160, 205, 250]
    .map((x) => {
      const t = (x - 27) / 266,
        y = rd((1 - t) * (1 - t) * 24 + 2 * t * (1 - t) * (done ? -2 : 18) + t * t * 24);
      return `M${String(x)} ${String(y)}V47`;
    })
    .join('');
  const crane = done
    ? `<path d="M22 4l15 5.6-15 5.6Z" fill="#F26B4F" class="w-pennant"/><path d="M285 4l15 5.6-15 5.6Z" fill="#FFC83D" class="w-pennant"/><path d="M22 4v12M285 4v12" stroke="#5A3214" stroke-width="1.6" stroke-linecap="round"/>`
    : `<path d="M${NX} 6V14" stroke="#5A3214" stroke-width="1.8"/><rect x="${String(nx - 26)}" y="2" width="44" height="6" rx="3" fill="#DB9A2C"/><rect x="${String(nx - 26)}" y="1.4" width="44" height="4.6" rx="2.3" fill="#FFC83D"/>` +
      `<g class="w-hook" style="transform-origin:${NX}px 7px"><path d="M${NX} 7V30" stroke="#5A3214" stroke-width="1.4"/><rect x="${String(nx - 8.7)}" y="31.2" width="17.4" height="9" rx="2.4" fill="#B06F35"/><rect x="${String(nx - 8.7)}" y="30" width="17.4" height="8" rx="2.4" fill="#D99A58"/></g>`;
  return (
    `<path d="M0 68q20-5 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V84H0Z" fill="#BFE6EC"/><path d="M0 74q20-4 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V84H0Z" fill="#A6DAE3"/>` +
    `<path class="w-water" d="M6 76q14-4 28 0M92 79q14-4 28 0M182 76q14-4 28 0M262 79q14-4 28 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>` +
    `<path d="M30 58.4H290" stroke="#8A5A2B" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="${hangers}" stroke="#A97A4A" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="${rope}" fill="none" stroke="#8A5A2B" stroke-width="3.2" stroke-linecap="round"/><path d="${rope}" fill="none" stroke="#C99A62" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="3 3"/>` +
    planks +
    post(20) +
    post(286) +
    crane
  );
}
