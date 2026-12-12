/*
 * POD Design Lab · Opus prototype · progress cards: the illustrated bridge card (planks built of the twelve) and the
 * journey card (each region's state, with its medal and stage bar). They appear below the map on mobile and in the
 * desktop rail. Moved from book.js in Phase 7 (Batch C); markup is unchanged.
 *
 *   regionMedal(state)          'done' (green rosette with ribbon tails), 'now' (honey star), anything else (stone disc
 *                               with a lock); drawn in the nameplate plate language (PL, badgeD)
 *   create({ core, W, icon }) → { bridgeCard, journeyCard }
 *     bridgeCard()              W.bridge.built of PLANKS; planks laid this visit (W.fresh.planks) animate in
 *     journeyCard(cls)          one row per region from W.R (state, progress, stage bar)
 *
 * Styles: .w-bridgecard, .w-journey, .w-region, .w-medal in book.css, opus.css and game-ui.css.
 *
 * Module: PODBOOK.define('ui/progress-cards', { regionMedal, create })
 */
(function () {
  'use strict';

  const { PLANKS, REGIONS } = PODBOOK.require('config/world-map');
  const { rd, STAR_D } = PODBOOK.require('art/draw-kit');
  const { PL, badgeD } = PODBOOK.require('features/nameplates');

  /** Phase 6.1: region medals in the plate language — a green rosette medal with ribbon tails (explored), a honey star
   * (you are here), a stone disc with a lock (not yet). The state is also written beside it, never colour alone. */
  function regionMedal(st) {
    const k = st === 'done' ? 'rosette' : st === 'now' ? 'star' : 'disc', R = k === 'star' ? 13.6 : 14;
    const b = (st === 'done' ? PL.done : st === 'now' ? PL.current : PL.locked).b, d = badgeD(k, R);
    const lw = k === 'star' ? ` stroke-width="3.6" stroke-linejoin="round"` : '';
    const sh = (f, x = '') => `<path d="${d}" fill="${f}"${lw ? ` stroke="${f}"${lw}` : ''}${x}/>`;
    const tails = st === 'done' ? `<path d="M-8.6 6.4-12 21l4.6-2.4 3 4 3-13.4Z" fill="#0F6B63"/><path d="M8.6 6.4 12 21l-4.6-2.4-3 4-3-13.4Z" fill="#F26B4F"/>` : '';
    const glyph = st === 'done'
      ? `<circle r="9.6" fill="${b[1]}"/><path d="M-5 .6l3.4 3.4 6.8-7" fill="none" stroke="${b[2]}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.4)"/><path d="M-5 .6l3.4 3.4 6.8-7" fill="none" stroke="#FFFBEA" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
      : st === 'now'
        ? `<path d="${badgeD('star', R * .62)}" fill="${b[3]}" stroke="${b[3]}" stroke-width="2" stroke-linejoin="round" transform="translate(0 .6)"/><circle cy="1" r="2.6" fill="#C77A16"/>`
        : `<circle r="10.6" fill="${b[1]}"/><path d="M-3.4-1.2v-2.6a3.4 3.4 0 0 1 6.8 0v2.6" fill="none" stroke="#8D8577" stroke-width="2.4"/><rect x="-5.4" y="-1.8" width="10.8" height="8.4" rx="2.4" fill="#8D8577"/><circle cy="2.2" r="1.3" fill="#E4DFD5"/>`;
    return `<svg class="w-medal" viewBox="-20 -18 40 42" aria-hidden="true" focusable="false">${tails}${sh(b[2], ' transform="translate(0 2.2)"')}${sh(b[0])}${glyph}</svg>`;
  }

  /**
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P (copy, escaping, streak)
   * @param {object} deps.W           the prototype's world state (bridge, fresh planks, region info W.R)
   * @param {(key: string, cls?: string) => string} deps.icon  book.js interface icon
   */
  function create({ core, W, icon }) {
    function bridgeCard() {
      const P = core();
      const b = W.bridge, fresh = W.fresh.planks;
      // Phase 6.1: an illustrated bridge — flat-shaded wooden planks with a darker lower edge, recessed empty slots,
      // teal posts with honey caps, a rope rail with hangers and a soft water band. Same anchors and classes as before.
      let planks = '';
      for (let i = 0; i < PLANKS; i++) {
        const x = 34 + i * 19.4, on = i < b.built, last = i === PLANKS - 1;
        const [f, lo, hi] = last ? ['#FFC83D', '#DB9A2C', '#FFE7A0'] : i % 2 ? ['#CF8A4A', '#A9652E', '#E6AC70'] : ['#D99A58', '#B06F35', '#EDBB80'];
        planks += on ? `<g class="w-bplank${fresh.includes(i) ? ' is-new' : ''}" style="--d:${fresh.indexOf(i) * .14}s">` +
            `<rect x="${x}" y="48.6" width="17.4" height="11.4" rx="2.6" fill="${lo}"/><rect x="${x}" y="47" width="17.4" height="10" rx="2.6" fill="${f}"/>` +
            `<path d="M${rd(x + 3)} ${50}H${rd(x + 11)}" stroke="${hi}" stroke-width="1.6" stroke-linecap="round"/>` +
            (last ? `<path d="${STAR_D}" transform="translate(${rd(x + 8.7)} 52.4) scale(.26)" fill="#FFFBEA"/>` : `<circle cx="${rd(x + 3.4)}" cy="54.4" r="1.1" fill="${lo}"/><circle cx="${rd(x + 14)}" cy="54.4" r="1.1" fill="${lo}"/>`) + `</g>`
          : `<rect x="${x + .6}" y="49" width="16.2" height="9" rx="2.4" fill="#EADFC8"/><rect x="${x + .6}" y="49" width="16.2" height="2.6" rx="1.3" fill="#D9CAAB"/>`;
      }
      const nx = 34 + b.built * 19.4 + 8.7, done = b.built >= PLANKS;
      const post = x => `<rect x="${x}" y="20" width="14" height="52" rx="4" fill="#0F6B63"/><rect x="${x}" y="18" width="14" height="50" rx="4" fill="#23A091"/>` +
        `<rect x="${x + 9}" y="22" width="3.4" height="44" rx="1.7" fill="#1A897D"/><rect x="${x + 2.6}" y="22" width="2.2" height="30" rx="1.1" fill="#5FC8B9"/>` +
        `<circle cx="${x + 7}" cy="17" r="7" fill="#DB9A2C"/><circle cx="${x + 7}" cy="15.6" r="6.4" fill="#FFC83D"/><circle cx="${x + 5}" cy="13.8" r="1.8" fill="#FFE7A0"/>`;
      const rope = done ? 'M27 24Q160 -2 293 24' : 'M27 24Q160 18 293 24';
      const hangers = [70, 115, 160, 205, 250].map(x => { const t = (x - 27) / 266, y = rd((1 - t) * (1 - t) * 24 + 2 * t * (1 - t) * (done ? -2 : 18) + t * t * 24); return `M${x} ${y}V47`; }).join('');
      const crane = done ? `<path d="M22 4l15 5.6-15 5.6Z" fill="#F26B4F" class="w-pennant"/><path d="M285 4l15 5.6-15 5.6Z" fill="#FFC83D" class="w-pennant"/><path d="M22 4v12M285 4v12" stroke="#5A3214" stroke-width="1.6" stroke-linecap="round"/>` :
        `<path d="M${nx} 6V14" stroke="#5A3214" stroke-width="1.8"/><rect x="${nx - 26}" y="2" width="44" height="6" rx="3" fill="#DB9A2C"/><rect x="${nx - 26}" y="1.4" width="44" height="4.6" rx="2.3" fill="#FFC83D"/>` +
        `<g class="w-hook" style="transform-origin:${nx}px 7px"><path d="M${nx} 7V30" stroke="#5A3214" stroke-width="1.4"/><rect x="${nx - 8.7}" y="31.2" width="17.4" height="9" rx="2.4" fill="#B06F35"/><rect x="${nx - 8.7}" y="30" width="17.4" height="8" rx="2.4" fill="#D99A58"/></g>`;
      return `<section class="a-card w-bridgecard"><div class="w-cardhead"><div><p class="a-kicker">${P.t('bridgeTitle')}</p><h2 class="w-h2">${P.t('planks', b.built, PLANKS)}</h2></div><span class="w-pill">${icon('sparkle')}${P.t('streakDays', P.S.streak)}</span></div>` +
        `<svg class="w-bridgesvg" viewBox="0 0 320 84" role="img" aria-label="${P.esc(P.t('planks', b.built, PLANKS))}">` +
        `<path d="M0 68q20-5 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V84H0Z" fill="#BFE6EC"/><path d="M0 74q20-4 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V84H0Z" fill="#A6DAE3"/>` +
        `<path class="w-water" d="M6 76q14-4 28 0M92 79q14-4 28 0M182 76q14-4 28 0M262 79q14-4 28 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>` +
        `<path d="M30 58.4H290" stroke="#8A5A2B" stroke-width="3.4" stroke-linecap="round"/>` +
        `<path d="${hangers}" stroke="#A97A4A" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="${rope}" fill="none" stroke="#8A5A2B" stroke-width="3.2" stroke-linecap="round"/><path d="${rope}" fill="none" stroke="#C99A62" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="3 3"/>` +
        planks + post(20) + post(286) + crane + `</svg>` +
        `<p class="a-sub">${done ? P.t('bridgeDone') : P.t('bridgeHow', b.daily, b.lessons)}</p></section>`;
    }

    function journeyCard(cls = '') {
      const P = core();
      return `<section class="a-card w-journey ${cls}"><p class="a-kicker">${P.t('journeyKicker')}</p><h2 class="w-h2">${P.t('journeyTitle')}</h2><ol class="w-regions">` +
        REGIONS.map(r => {
          const i = W.R[r.id];
          const state = i.st === 'done' ? P.t('rs_done') : i.st === 'now' ? P.t('rs_now', i.done, i.total) : i.st === 'future' ? P.t('rs_future') : P.t('rs_locked');
          const what = i.st === 'locked' || i.st === 'future' ? P.t('ru_' + r.id) : P.t('rc_' + r.id);
          return `<li class="w-region is-${i.st}"><span class="w-region-dot" aria-hidden="true">${regionMedal(i.st)}</span>` +
            `<span class="w-region-txt"><b>${P.t('r_' + r.id)}</b><small class="w-region-state">${state}</small><small>${what}</small></span>` +
            `<span class="w-stagebar" aria-hidden="true">${[1, 2, 3].map(k => `<i class="${i.stage >= k ? 'on' : ''}"></i>`).join('')}</span></li>`;
        }).join('') + `</ol></section>`;
    }

    return { bridgeCard, journeyCard };
  }

  PODBOOK.define('ui/progress-cards', { regionMedal, create });
})();
