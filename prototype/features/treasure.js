/*
 * POD Design Lab · Opus prototype · treasures: the discoverable chests on the world map.
 * Moved from book.js in Phase 7 (Batch C); the markup is unchanged.
 *
 *   chestArt(kind, opening, wet)  the chest illustration: closed (kind null), opening (first discovery) or the quiet
 *                                 keepsake token; dry, or half-submerged for the river chest (wet)
 *   visibleSpots(regions, found)  the discovery rule (below), pure
 *   create(deps) → { buttonsHTML, cardHTML, sheetHTML }   markup that needs the core handle and the world state
 *
 * Discovery rule: chests appear only in open regions (current or done). In each region every found chest stays as a
 * keepsake and only the NEXT unfound chest (in config/treasures.js order) is offered, so the map is never noisy.
 * Sizes: the chest is drawn at 30 px (token 20 px) inside a 44 × 44 px button (styles: .w-spot, .w-chest in
 * book.css and opus.css).
 *
 * Stays in book.js: the tap flow (anticipation wobble, discovery sound, camera peek, Podi's reaction) and the reward
 * hand-over (W.owned, the "wear it" action), because they drive shared map animation and state.
 * Data (positions, kinds, content, rewards): config/treasures.js.
 *
 * Module: PODBOOK.define('features/treasure', { IC_KIND, chestArt, visibleSpots, create })
 */
(function () {
  'use strict';

  const { SPOTS } = PODBOOK.require('config/treasures');
  const { MW, MH, regionAt } = PODBOOK.require('config/world-map');
  const { rd, gStops } = PODBOOK.require('art/draw-kit');

  /** Interface icon per treasure kind (book.js icon() names). */
  const IC_KIND = { words: 'words', dialog: 'dialog', culture: 'culture', cosmetic: 'cosmetic' };
  /** Discovery chests (Opus). A small illustrated storybook chest: domed lid with curved planks, gold strapping that
   *  follows the curve, riveted corner guards, a shield lock plate with a keyhole, and warm light seeping from the
   *  seam. Closed while undiscovered (the kind stays a surprise); opening (first discovery only) swings the lid back
   *  and lets the light out around the discovery's emblem; afterwards a quiet keepsake token stays on the spot.
   *  The river chest is genuinely half-submerged: everything below the waterline is masked into a water-tinted,
   *  slightly wavering reflection band, with a bright waterline, ripples and (when opened) rising bubbles. */
  const CHEST_EMBLEM = {
    words: '<path d="M-4.6 -2.6q2.3-1 4.6 0 2.3-1 4.6 0v6.2q-2.3-1-4.6 0-2.3-1-4.6 0Z" fill="#FBF8F3"/><path d="M0 -2.6v6.2" stroke="#127370" stroke-width=".9"/>',
    dialog: '<path d="M-4.6 -3.4h9.2a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6h-4.8l-2.7 2.1v-2.1h-1.7a1.6 1.6 0 0 1-1.6-1.6v-3.2a1.6 1.6 0 0 1 1.6-1.6Z" fill="#FBF8F3"/>',
    culture: '<path d="M0 -4.6l1.6 3.3 3.6.5-2.6 2.5.6 3.6L0 3.6l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#FFE7A6"/>',
    cosmetic: '<path d="M-3.8 -1.4l2-2.4h3.6l2 2.4L0 3.4Z" fill="#A8E3D6"/><path d="M-3.8 -1.4h7.6M-1.8 -3.8 0 -1.4l1.8-2.4" stroke="#127370" stroke-width=".7" fill="none"/>'
  };
  /* Chest (Phase 6.1 shape, quieter 10 Dec polish, proposed): a small collectible tucked into the scenery, not a UI marker.
   * Muted wood and antique gold, a thin soft-brown line, no glow aura, one small sparkle, a soft contact shadow and a
   * tuft of grass (snow in winter) at its foot. Drawn at 30 px (token 20 px) inside the unchanged 44 px button. The
   * anchors are unchanged (lid hinge y = 21, base y ≈ 38.6, waterline y = 31.4), so every state and the river chest
   * still work. Ids stay unique per state (wet / dry · closed / opening / token). */
  const CHC = { line: '#7A5236', wood: '#B98559', woodLo: '#A0714A', woodHi: '#C99A70', lid: '#C2905F', lidLo: '#A87B52', lidHi: '#D3A87C',
    gold: '#D8B86E', goldLo: '#BC9A55', goldHi: '#E8D3A0', dark: '#4A2E18', grain: '#946642' };
  const CH_DEFS = id => `<radialGradient id="${id}gl">${gStops([[0, '#FFF6CF', .95], [.5, '#FFD45C', .45], [1, '#FFC83D', 0]])}</radialGradient>` +
    `<clipPath id="${id}bc"><rect x="7.4" y="20.6" width="33.2" height="18" rx="3.6"/></clipPath>` +
    `<clipPath id="${id}lc"><path d="M6.6 21.6V15.4Q6.6 6.2 24 6.2t17.4 9.2v6.2Z"/></clipPath>`;
  /** Chest body (planks, straps, rivets) in a 48 × 44 box; the lid sits on y = 21. */
  const chestBody = id => `<rect x="7.4" y="20.6" width="33.2" height="18" rx="3.6" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<g clip-path="url(#${id}bc)"><rect x="7" y="20" width="34" height="19" fill="${CHC.wood}"/><rect x="7" y="33" width="34" height="6" fill="${CHC.woodLo}"/>` +
    `<path d="M7 27h34M7 33h34" stroke="${CHC.grain}" stroke-width="1"/><path d="M7 28.1h34" stroke="${CHC.woodHi}" stroke-width=".9" opacity=".7"/>` +
    [10.6, 33.4].map(x => `<rect x="${x}" y="19" width="4" height="21" fill="${CHC.gold}"/><rect x="${x}" y="33" width="4" height="7" fill="${CHC.goldLo}"/>`).join('') + `</g>`;
  const chestLock = id => `<path d="M19.4 17.8h9.2v6.8q0 4.2-4.6 5.8-4.6-1.6-4.6-5.8Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M19.4 17.8h9.2v6.8q0 4.2-4.6 5.8-4.6-1.6-4.6-5.8Z" fill="${CHC.gold}"/><path d="M19.4 25.4q.6 3.6 4.6 5 4-1.4 4.6-5v-.8q-.6 3.4-4.6 4.6-4-1.2-4.6-4.6Z" fill="${CHC.goldLo}"/>` +
    `<circle cx="24" cy="22.8" r="1.6" fill="${CHC.line}"/><path d="M24 23.4v3" stroke="${CHC.line}" stroke-width="1.5" stroke-linecap="round"/>`;
  /** Domed lid (closed): outline, wood, lower band, a flat light on the upper-left, straps and the gold rim. */
  const chestLid = id => `<path d="M6.6 21.6V15.4Q6.6 6.2 24 6.2t17.4 9.2v6.2Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<g clip-path="url(#${id}lc)"><rect x="6" y="5" width="36" height="17" fill="${CHC.lid}"/><rect x="6" y="16.4" width="36" height="6" fill="${CHC.lidLo}"/>` +
    `<path d="M9.6 13Q11.2 9 18.6 8.2" fill="none" stroke="${CHC.lidHi}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>` +
    `<path d="M7 12.6Q24 7.6 41 12.6" fill="none" stroke="${CHC.grain}" stroke-width=".9" opacity=".6"/>` +
    [10.6, 33.4].map(x => `<rect x="${x}" y="4" width="4" height="18" fill="${CHC.gold}"/><rect x="${x}" y="16.4" width="4" height="6" fill="${CHC.goldLo}"/>`).join('') + `</g>` +
    `<rect x="5.8" y="19.2" width="36.4" height="3.8" rx="1.6" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.2"/><rect x="5.8" y="19.2" width="36.4" height="3.8" rx="1.6" fill="${CHC.gold}"/>` +
    `<rect x="5.8" y="21.2" width="36.4" height="1.8" rx=".9" fill="${CHC.goldLo}"/>`;
  /** Water band for the river chest: what lies below y = 31 is masked out of the chest and redrawn as a tinted,
   *  softened under-water copy; then the waterline, its highlight, ripples, glints and bubbles. */
  const chestWater = (id, token) => token
    ? '<ellipse class="w-chest-ripple" cx="0" cy="5.6" rx="9.5" ry="2.2" fill="none" stroke="#fff" stroke-width=".7" opacity=".75"/>'
    // Opus: the water around the sunken half is a soft oval of river colour that fades out at its rim (no rectangle),
    // under a rippled waterline that tapers at both ends.
    : `<ellipse cx="24" cy="34.6" rx="23.4" ry="7.4" fill="url(#${id}wt)"/>` +
      '<path d="M5 31.4q4.75-1.2 9.5 0t9.5 0 9.5 0 9.5 0" stroke="#F4FCFC" stroke-width="1" fill="none" opacity=".95"/>' +
      '<path d="M9 33.6h6M27 34.6h8" stroke="#E8FAFA" stroke-width=".6" stroke-linecap="round" opacity=".6"/>' +
      '<ellipse class="w-chest-ripple" cx="24" cy="32" rx="21" ry="3.4" fill="none" stroke="#fff" stroke-width=".75"/><ellipse class="w-chest-ripple is-b" cx="24" cy="32" rx="21" ry="3.4" fill="none" stroke="#fff" stroke-width=".6"/>' +
      '<path class="w-chest-glint" d="M14 36.4l.5 1 1 .5-1 .5-.5 1-.5-1-1-.5 1-.5Z" fill="#FFE7A6"/><path class="w-chest-glint is-b" d="M32 35.6l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4Z" fill="#FFE7A6"/>' +
      '<g class="w-chest-bubbles"><circle cx="16" cy="30" r="1"/><circle cx="31" cy="30" r=".8"/><circle cx="24" cy="30" r="1.25"/><circle cx="20" cy="30" r=".6"/></g>';
  function chestArt(kind, opening, wet) {
    const id = 'ch' + (wet ? 'w' : 'd') + (kind ? (opening ? 'o' : 't') : 'c');
    const emb = `<g transform="translate(24 11.5)"><circle r="6.2" fill="#2A7F78" stroke="#E8D3A0" stroke-width="1"/><circle r="5" fill="none" stroke="#2A9A8F" stroke-width=".6"/>${CHEST_EMBLEM[kind] || CHEST_EMBLEM.words}</g>`;
    if (kind && !opening) {
      return `<svg class="w-chest is-token" viewBox="-11 -11 22 22" aria-hidden="true" focusable="false"><defs>${CH_DEFS(id)}</defs>${wet ? chestWater(id, true) : ''}<circle cy="1.6" r="9.6" fill="#1E2A3B" opacity=".12"/>` +
        `<circle cy="1.4" r="9.4" fill="#A88848"/><circle r="9.4" fill="#D8B86E"/><path d="M-9.4 0a9.4 9.4 0 0 0 18.8 0 9.4 9.4 0 0 1-18.8 1.6Z" fill="#BC9A55"/><circle r="6.8" fill="#2A7F78"/>` +
        emb.replace('translate(24 11.5)', 'translate(0 0) scale(1.05)').replace(/<circle r="6.2"[^>]*\/><circle r="5"[^>]*\/>/, '') +
        `<g transform="translate(6.6 6.4)"><circle cy=".7" r="3.8" fill="#4E8A3F"/><circle r="3.8" fill="#7DB862"/><path d="M-1.7 0-.4 1.3 1.8-1.1" stroke="#FFFBEA" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
    }
    // Below the waterline the chest is seen through the water: a tinted copy that fades out with depth.
    const sink = wet ? `<clipPath id="${id}dry"><rect x="-4" y="-8" width="56" height="39.4"/></clipPath><clipPath id="${id}wet"><rect x="-4" y="31.4" width="56" height="14"/></clipPath>` +
      `<linearGradient id="${id}fg" x1="0" y1="31.4" x2="0" y2="40.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="${id}fade" maskUnits="userSpaceOnUse" x="-4" y="30" width="56" height="16"><rect x="-4" y="30" width="56" height="16" fill="url(#${id}fg)"/></mask>` +
      `<radialGradient id="${id}wt" cx=".5" cy=".42" r=".55"><stop offset="0" style="stop-color:var(--wtr, #56B2B8)" stop-opacity=".6"/><stop offset=".7" style="stop-color:var(--wtr, #56B2B8)" stop-opacity=".34"/><stop offset="1" style="stop-color:var(--wtr, #56B2B8)" stop-opacity="0"/></radialGradient>` : '';
    const shadow = wet ? '' : '<ellipse class="w-chest-shadow" cx="24.6" cy="39.2" rx="17.5" ry="2.8" fill="#1E2A3B" opacity=".13"/>';
    // a little tuft at the foot of the chest, so it sits in the ground (the colour follows the season in CSS)
    const tuft = wet ? '' : '<path class="w-chest-tuft" d="M3.6 40.6q.6-4.2 2.4-6.4-.1 2.8.6 4 .9-3.4 2.8-4.8-.9 3.6-.3 7.2Z"/><path class="w-chest-tuft" d="M44.6 40.6q-.5-3.6-2.2-5.6.1 2.4-.5 3.6-.8-2.6-2.4-3.8.6 3 .1 5.8Z"/>';
    const spk = (x, y, s, cls) => `<path class="${cls}" d="M${x} ${y - 3 * s}q${.5 * s} ${2.5 * s} ${3 * s} ${3 * s}-${2.5 * s} ${.5 * s}-${3 * s} ${3 * s}-${.5 * s}-${2.5 * s}-${3 * s}-${3 * s} ${2.5 * s}-${.5 * s} ${3 * s}-${3 * s}Z" fill="#FFF4D2"/>`;
    let art;
    if (!kind) {
      art = `<g class="w-chest-body">` + chestBody(id) +
        '<path class="w-chest-seam" d="M11.6 22.6h24.8" stroke="#F6E2A8" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".55"/>' +
        `<g class="w-chest-lid">${chestLid(id)}</g>` + chestLock(id) + '</g>' + tuft + spk(42.4, 7.4, .8, 'w-chest-spk');
    } else {
      art = `<g class="w-chest-body"><g class="w-chest-lid"><path d="M8 21.4 5.2 6.8Q24 1.4 42.8 6.8L40 21.4Z" fill="${CHC.line}" stroke="${CHC.line}" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M9.6 20.4 7.4 8.4Q24 4 40.6 8.4L38.4 20.4Z" fill="#7E5434"/><path d="M9.6 20.4 8.6 14.6Q24 11 39.4 14.6L38.4 20.4Z" fill="#65432A"/>` +
        `<path d="M5.2 6.8Q24 1.4 42.8 6.8l-.5 2.6Q24 4.2 5.7 9.4Z" fill="${CHC.gold}"/><path d="M12 5.2l1 3.2M34.6 4.8l-1 3.2" stroke="${CHC.goldLo}" stroke-width="3"/></g>` +
        '<path class="w-chest-rays" d="M14.6 21 8.6 2.6h6.8L19.4 21ZM21.4 21l-1.2-20h7.6L26.6 21ZM28.6 21l4-18.4h6.8L33.4 21Z" fill="#FFEFC4" opacity=".4"/>' +
        `<ellipse class="w-chest-glow" cx="24" cy="21" rx="16" ry="4.6" fill="url(#${id}gl)"/><rect x="8.4" y="19.4" width="31.2" height="3.6" rx="1.2" fill="#3A220D"/>` + chestBody(id) + emb + '</g>' +
        '<g class="w-chest-burst">' + [[8, 8], [40, 6], [4, 24], [44, 20]].map(([x, y]) => `<path d="M${x} ${y - 2.6}q.4 2.2 2.6 2.6-2.2.4-2.6 2.6-.4-2.2-2.6-2.6 2.2-.4 2.6-2.6Z" fill="#FFEFC4"/>`).join('') + '</g>';
    }
    const body = wet ? `<g clip-path="url(#${id}dry)">${art}</g><g mask="url(#${id}fade)"><g clip-path="url(#${id}wet)" class="w-chest-under" opacity=".6" transform="translate(0 .8)">${art.replace(/class="w-chest-(aura|spk|rays|burst)[^"]*"/g, 'class="is-gone"')}</g></g>${chestWater(id, false)}` : art;
    return `<svg class="w-chest${kind ? ' is-open' : ''}${wet ? ' is-wet' : ''}" viewBox="0 0 48 44" aria-hidden="true" focusable="false"><defs>${CH_DEFS(id)}${sink}</defs>${shadow}${body}${kind ? tuft : ''}</svg>`;
  }

  /**
   * The discovery rule: which chests the map shows for the given region states and discovered ids.
   * @param {Record<string, {st: string}>} regions  region states by id (st: 'locked' | 'now' | 'done' | 'future')
   * @param {Set<string>} found                     ids of discovered treasures
   * @returns {object[]} the visible entries of SPOTS, in config order
   */
  function visibleSpots(regions, found) {
    const R = regions;
    // Rare, not noisy: each open region shows only its NEXT undiscovered chest; found ones remain as quiet keepsakes.
    const next = new Set();
    return SPOTS.filter(s => {
      const r = regionAt(s.at[1]); if (R[r.id].st !== 'now' && R[r.id].st !== 'done') return false;
      if (found.has(s.id)) return true;
      if (next.has(r.id)) return false; next.add(r.id); return true;
    });
  }

  /**
   * Markup that depends on the core and the world state.
   * @param {object} deps
   * @param {() => object} deps.core   returns the core handle P (t, esc, icon, S); it exists from the first render on
   * @param {object} deps.W            the world state (R, found, avatar, openedNow)
   * @param {(name: string, cls?: string) => string} deps.icon   interface icon (Game UI library)
   * @param {(patch: object) => string} deps.tryOn               avatar bust wearing the given item
   */
  function create({ core, W, icon, tryOn }) {
    /** Map buttons for the visible chests (book.js mapExtras puts them first in .w-spots). */
    function buttonsHTML() {
      const P = core();
      return visibleSpots(W.R, W.found).map(s => {
        const f = W.found.has(s.id);
        // The button sits in a quiet spot beside its landmark (s.btn): clear of buildings, people, plaques, checkpoints and
        // the tappable map reactions, so it reads as a hidden find, not a marker.
        const [bx, by] = s.btn || s.at;
        const opening = f && W.openedNow === s.id && !P.S.overlay; if (opening) W.openedNow = null;
        return `<button type="button" class="w-spot${f ? ' is-found' : ''}${opening ? ' is-opening' : ''}${s.wet ? ' is-wet' : ''}" id="spot-${s.id}" style="--d:${-((s.id.length * 1.9) % 7).toFixed(1)}s;left:${rd(bx / MW * 100)}%;top:${rd(by / MH * 100)}%" data-action="spot" data-id="${s.id}" aria-label="${P.esc(f ? P.t('foundLbl', s.title[P.S.lang]) : P.t('hidden'))}">` +
          `<span class="w-spot-core">${chestArt(f ? s.kind : null, opening, s.wet)}</span></button>`;
      }).join('');
    }

    /** The "Surprises" card: every treasure, found ones by title, the rest by region. */
    function cardHTML() {
      const P = core();
      const n = W.found.size;
      return `<section class="a-card w-surprises"><div class="w-cardhead"><div><p class="a-kicker">${P.t('surprisesTitle')}</p><h2 class="w-h2">${P.t('found', n, SPOTS.length)}</h2></div><span class="w-spark-ic">${icon('sparkle')}</span></div>` +
        `<ul class="w-found">${SPOTS.map(s => {
          const f = W.found.has(s.id);
          return `<li class="${f ? 'is-found' : ''}">${icon(f ? IC_KIND[s.kind] : 'lock')}<span>${f ? P.esc(s.title[P.S.lang]) : P.t('r_' + regionAt(s.at[1]).id)}</span></li>`;
        }).join('')}</ul><p class="a-sub">${P.t('surpHint')}</p></section>`;
    }

    /** The sheet that opens on discovery: words, dialogue, culture fact or cosmetic reward (with "wear it"). */
    function sheetHTML(o) {
      const P = core();
      const s = SPOTS.find(x => x.id === o.id), L = P.S.lang, other = L === 'hu' ? 'ro' : 'hu';
      let body = '';
      if (s.kind === 'words') body = `<ul class="word-list">${s.words.map(w => `<li><span class="w-ro" lang="ro">${w[0]}</span><span class="w-hu" lang="hu">${w[1]}</span></li>`).join('')}</ul>`;
      else if (s.kind === 'dialog') body = `<ol class="w-dialog">${s.lines.map((l, i) => `<li class="${i % 2 ? 'is-them' : 'is-you'}"><span lang="ro">${P.esc(l[0])}</span><small lang="hu">${P.esc(l[1])}</small></li>`).join('')}</ol>`;
      else body = `<p class="sheet-text">${P.esc(s.body[L])}</p>`;
      const item = s.item ? s.item[1] : null;
      if (item) body = `<div class="w-reward">${tryOn({ [s.item[0]]: item })}<span><b>${P.t('unlocked', P.t('v_' + item))}</b></span></div>` + body;
      const wearing = item && W.avatar[s.item[0]] === item;
      return `<div class="pod-backdrop" data-action="close"></div><section class="pod-sheet w-spotsheet w-k-${s.kind}" role="dialog" aria-modal="true" aria-labelledby="spot-title"><div class="sheet-grip" aria-hidden="true"></div>` +
        `<header class="sheet-head"><div class="w-spot-badge" aria-hidden="true">${icon(IC_KIND[s.kind])}</div><div class="sheet-titles"><p class="sheet-kicker">${P.t('k_' + s.kind)} · ${P.t('r_' + regionAt(s.at[1]).id)}</p>` +
        `<h2 id="spot-title" tabindex="-1">${P.esc(s.title[L])}</h2><p class="sheet-other" lang="${other}">${P.esc(s.title[other])}</p></div>` +
        `<button type="button" class="icon-btn" data-action="close" aria-label="${P.t('close')}">${P.icon('x')}</button></header>` +
        `<div class="sheet-body">${body}</div><footer class="sheet-foot">` +
        (item && !wearing ? `<button type="button" class="btn btn-primary btn-block" data-action="wear" data-id="${s.id}">${icon('shirt')}${P.t('wearIt')}</button>` : `<button type="button" class="btn btn-primary btn-block" data-action="close">${P.t('gotIt')}</button>`) +
        `</footer></section>`;
    }

    return { buttonsHTML, cardHTML, sheetHTML };
  }

  PODBOOK.define('features/treasure', { IC_KIND, chestArt, visibleSpots, create });
})();
