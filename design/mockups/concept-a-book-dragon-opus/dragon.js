/*
 * POD Design Lab · Living Picture-Book Dragon · Podi as a growing dragon companion.
 * Disposable design experiment, not production code. Used only by concept-a-book-dragon.
 *
 * PLACEHOLDER ART (unapproved): drawn in code by Claude as a prototype of the growth arc. Final
 * character identity must come from owner-supplied or commissioned original art (D-018).
 *
 * Six growth stages, one rig per stage, all in the same 120 × 120 box (ground at y ≈ 110) so they
 * share the Living Picture-Book two-tone system: a shade tone, a lit copy offset toward the
 * top-left light and clipped to the silhouette, no outlines, gradients or filters.
 *   0 egg · 1 cracked egg + head · 2 egg + head + legs · 3 hatchling · 4 young dragon · 5 winged dragon
 *
 * Shared podi.js is not modified: this file wraps window.PODI.render for variant 'dragon' only.
 * Part classes (d-*) are animation hooks for dragon.css; p-all / p-head keep the existing marker
 * hop and look-around animations working.
 */
(function () {
  'use strict';
  const K = {
    lit: '#2A9A92', shade: '#1D8079', deep: '#127370', belly: '#FFE7A6', bellyS: '#F4CF7C',
    muz: '#5CB8AE', muzS: '#45A398', plate: '#FFC83D', plateS: '#E8A923', ink: '#1E2A3B', blush: '#F0877C',
    shell: '#FBF3E2', shellS: '#E6D6B4', spot: '#7CC3BA', wing: '#3FB0A6', wingS: '#22857D', rib: '#FFD36B'
  };
  let uid = 0;
  const E = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  /** Two-tone volume: shade fill + lit copy shifted toward the light, clipped to the silhouette. */
  function two(d, lit, shade, dx, dy, cls = '') {
    const id = `dg${++uid}`;
    return `<g${cls ? ` class="${cls}"` : ''}><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${shade}"/>` +
      `<g clip-path="url(#${id})"><path transform="translate(${dx} ${dy})" d="${d}" fill="${lit}"/></g></g>`;
  }
  const ground = (rx = 26) => `<ellipse class="d-ground" cx="60" cy="110.5" rx="${rx}" ry="4.4" fill="${K.ink}" opacity=".13"/>`;

  /* ------------------------------------------------------------------ shared parts */
  function eyes(cx, cy, r, mood) {
    const ex = r * .34, ey = r * .02, w = r * .15, h = r * .2;
    if (mood === 'happy') {
      return `<g class="d-eyes" fill="none" stroke="${K.ink}" stroke-width="${r * .085}" stroke-linecap="round">` +
        `<path d="M${cx - ex - w} ${cy + ey}q${w} ${-h * 1.3} ${2 * w} 0"/><path d="M${cx + ex * .85 - w} ${cy + ey - r * .02}q${w} ${-h * 1.3} ${2 * w} 0"/></g>`;
    }
    const eye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${K.ink}"/><circle cx="${x - w * .35}" cy="${y - h * .4}" r="${w * .42}" fill="#fff"/>`;
    return `<g class="d-eyes">${eye(cx - ex, cy + ey)}${eye(cx + ex * .85, cy + ey - r * .02)}</g>`;
  }
  /** Round head, 3/4 view facing right: muzzle, nostrils, eyes, smile, blush and horns sized by stage. */
  function head(cx, cy, r, o = {}) {
    const mx = cx + r * .3, my = cy + r * .42, mrx = r * (o.snout || .62), mry = r * .4;
    const horn = (x, y, s, tilt) => `<path transform="rotate(${tilt} ${x} ${y})" d="M${x - s * .5} ${y}q${s * .2} ${-s * 1.5} ${s * .55} ${-s * 1.9}q${s * .45} ${s * .6} ${s * .45} ${s * 1.9}Z" fill="${K.plate}"/>` +
      `<path transform="rotate(${tilt} ${x} ${y})" d="M${x + s * .1} ${y}q${s * .1} ${-s * .9} -${s * .05} ${-s * 1.9}q${s * .45} ${s * .6} ${s * .45} ${s * 1.9}Z" fill="${K.plateS}"/>`;
    const hs = r * (o.horn || .28);
    return `<g class="p-head d-head">` +
      (o.horn ? horn(cx - r * .42, cy - r * .74, hs, -18) + horn(cx + r * .36, cy - r * .8, hs, 16) : '') +
      (o.frill ? `<path d="M${cx - r * .95} ${cy - r * .1}l${-r * .3} ${-r * .28}l${r * .12} ${r * .42}Z" fill="${K.plate}"/>` : '') +
      two(E(cx, cy, r, r * .96), K.lit, K.shade, -r * .2, -r * .2) +
      two(E(mx, my, mrx, mry), K.muz, K.muzS, -r * .08, -r * .1) +
      `<g fill="${K.deep}"><ellipse cx="${mx + mrx * .42}" cy="${my - mry * .28}" rx="${r * .05}" ry="${r * .04}"/><ellipse cx="${mx + mrx * .72}" cy="${my - mry * .32}" rx="${r * .045}" ry="${r * .035}"/></g>` +
      `<path d="M${mx - mrx * .15} ${my + mry * .25}q${mrx * .35} ${mry * .5} ${mrx * .72} ${-mry * .05}" fill="none" stroke="${K.ink}" stroke-width="${r * .06}" stroke-linecap="round"/>` +
      `<ellipse cx="${cx - r * .62}" cy="${cy + r * .32}" rx="${r * .17}" ry="${r * .11}" fill="${K.blush}" opacity=".45"/>` +
      eyes(cx - r * .02, cy - r * .1, r, o.mood) + `</g>`;
  }
  const EGG = 'M60 42C77 42 86 70 86 87C86 100 75 109 60 109C45 109 34 100 34 87C34 70 43 42 60 42Z';
  const LOW = 'M34.6 82L41 74L47 81L53 73L60 80L67 72L73 80L79 73L85.4 81C85.8 83 86 85 86 87C86 100 75 109 60 109C45 109 34 100 34 87C34 85 34.2 83.5 34.6 82Z';
  const CAP = 'M43.5 44C45 32 52 26.5 60.5 26.5S76 32 77.5 43L72 38.5L66.5 44.5L60.5 38.5L54.5 44.5L48.5 38.5Z';
  const spots = list => `<g fill="${K.spot}">${list.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .86}"/>`).join('')}</g>`;
  const band = (clip, y = 80) => `<g clip-path="url(#${clip})"><path d="M30 ${y}L36 ${y - 6}L42 ${y}L48 ${y - 6}L54 ${y}L60 ${y - 6}L66 ${y}L72 ${y - 6}L78 ${y}L84 ${y - 6}L90 ${y}" fill="none" stroke="${K.plate}" stroke-width="3.2" stroke-linejoin="round"/></g>`;
  function shellLow(withBand = true) {
    const id = `dg${++uid}`;
    return `<g class="d-shell"><clipPath id="${id}"><path d="${LOW}"/></clipPath>` + two(LOW, K.shell, K.shellS, -6, -4) +
      `<g clip-path="url(#${id})">${spots([[66, 99, 4.2], [46, 99, 3.2], [79, 92, 2.4]])}</g>` + (withBand ? band(id, 92) : '') + `</g>`;
  }
  const cap = (tf = 'rotate(-14 60 40)') => `<g class="d-cap"><g transform="${tf}">${two(CAP, K.shell, K.shellS, -4, -3)}${spots([[56, 34, 2.6], [67, 32, 2]])}</g></g>`;
  const grip = (x, y, flip) => `<g class="d-grip"><ellipse cx="${x}" cy="${y}" rx="4.6" ry="3.4" fill="${K.lit}"/><g fill="${K.belly}"><circle cx="${x + (flip ? -2.6 : 2.6)}" cy="${y + 2.6}" r="1.2"/><circle cx="${x}" cy="${y + 3.2}" r="1.2"/></g></g>`;
  function foot(x, y, cls, h = 10) {
    return `<g class="${cls}"><path d="M${x - 4.6} ${y - h}h9.2v${h - 2.4}c0 2-1.6 3.4-3.6 3.4h-7.2c-1.8 0-2.6-2-1.2-3.1l2.8-2.2Z" fill="${K.deep}"/>` +
      `<g fill="${K.belly}"><circle cx="${x - 5.4}" cy="${y + .2}" r="1.35"/><circle cx="${x - 2}" cy="${y + .8}" r="1.35"/><circle cx="${x + 1.4}" cy="${y + .8}" r="1.35"/></g></g>`;
  }
  function tail(d, tip, cls = 'd-tail') {
    return `<g class="${cls}">${two(d, K.lit, K.shade, -1, -2.5)}<path d="${tip}" fill="${K.plate}"/></g>`;
  }
  const spikes = list => `<g class="d-spikes">${list.map(([x, y, s, a]) => `<path transform="rotate(${a} ${x} ${y})" d="M${x - s} ${y + s * .4}L${x} ${y - s * 1.3}L${x + s} ${y + s * .4}Z" fill="${K.plate}"/>`).join('')}</g>`;
  /** Wing: membrane (two-tone) with ribs; class names let dragon.css fold, unfold and flap it. */
  function wing(d, ribs, cls, dark) {
    return `<g class="${cls}">${two(d, dark ? K.wingS : K.wing, dark ? '#1A6F69' : K.wingS, -2, -2)}` +
      `<path d="${ribs}" fill="none" stroke="${K.rib}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`;
  }

  /* ------------------------------------------------------------------ stages */
  const STAGES = [
    // 0 · egg: cream shell with teal spots and a yellow zig-zag band, rocking gently
    () => {
      const id = `dg${++uid}`;
      return ground(24) + `<g class="p-all d-all d-egg"><clipPath id="${id}"><path d="${EGG}"/></clipPath>` + two(EGG, K.shell, K.shellS, -6, -5) +
        `<g clip-path="url(#${id})">${spots([[49, 62, 4.4], [70, 56, 3.4], [68, 95, 4.8], [46, 96, 3.4], [80, 90, 2.6]])}</g>` + band(id) +
        `<ellipse cx="49" cy="58" rx="3.2" ry="7" transform="rotate(18 49 58)" fill="#fff" opacity=".6"/>` +
        `<g class="d-crackline" fill="none" stroke="${K.shellS}" stroke-width="1.4" stroke-linecap="round" opacity="0"><path d="M56 47l3 6-3 4 4 5"/></g></g>`;
    },
    // 1 · cracked egg, head out, the top of the shell worn as a cap, little hands on the rim
    o => ground(24) + `<g class="p-all d-all"><g class="d-body">` + head(60, 57, 18, { mood: o.mood }) + cap() + shellLow() + grip(42.5, 77, false) + grip(77.5, 77, true) + `</g></g>`,
    // 2 · the same, standing up on two stubby legs (a tail tip peeks out behind)
    o => ground(24) + `<g class="p-all d-all">` + foot(50, 109, 'd-leg-l', 13) + foot(70, 109, 'd-leg-r', 13) +
      `<g class="d-body" transform="translate(0 -9)">` + tail('M38 92C30 95 24 93 21 87c4 2 9 2 16-1Z', 'M21 87l-5-4.4 6.6-.2Z', 'd-tail') +
      head(60, 57, 18, { mood: o.mood }) + cap() + shellLow() + grip(42.5, 77, false) + grip(77.5, 77, true) + `</g></g>`,
    // 3 · hatchling: round, big head, wing nubs, a crumb of shell still on its head
    o => ground(22) + `<g class="p-all d-all">` +
      tail('M45 98C35 103 25 100 21 90c6 4 13 4 21-1Z', 'M21 90l-6-4.6 7.6-.4Z') +
      wing('M47 79C39 74 35 66 38 59c3 6 8 10 13 14Z', 'M47 77l-7-14', 'd-wing-l', true) +
      wing('M73 79C81 74 85 66 82 59c-3 6-8 10-13 14Z', 'M73 77l7-14', 'd-wing-r', true) +
      foot(51, 109, 'd-leg-l', 8) + foot(70, 109, 'd-leg-r', 8) +
      `<g class="p-breathe d-body">` + two(E(60, 91, 19, 17.5), K.lit, K.shade, -5, -4) + two(E(63, 94, 11, 12), K.belly, K.bellyS, -2, -3) +
      `<g fill="${K.lit}"><ellipse class="d-arm-l" cx="47.5" cy="90" rx="3.6" ry="5" transform="rotate(20 47.5 90)"/><ellipse class="d-arm-r" cx="75" cy="89" rx="3.6" ry="5" transform="rotate(-25 75 89)"/></g></g>` +
      head(60, 60, 20, { mood: o.mood, horn: .22 }) + cap('translate(1 9) scale(.78) rotate(-18 60 40)') + `</g>`,
    // 4 · young dragon: upright, longer snout, horns, back spikes, folded wings, sweeping tail
    o => ground(28) + `<g class="p-all d-all">` +
      tail('M45 97C31 104 17 102 9 90c10 5 22 4 34-3Z', 'M9 90l-7.5-6.4 10.4-.8Z') +
      wing('M48 72C37 64 32 53 35 44c4 8 10 15 19 20Z', 'M47 70l-10-22M51 67l-4-14', 'd-wing-l', true) +
      foot(51, 109, 'd-leg-l', 12) + foot(72, 109, 'd-leg-r', 12) +
      `<g class="p-breathe d-body">` + spikes([[41, 74, 3.4, -60], [38.5, 85, 3.2, -75], [39, 96, 2.8, -85]]) +
      two('M44 106C37 94 37 76 45 66C50 60 56 58 63 58C71 58 78 62 82 72C87 84 85 98 79 106Z', K.lit, K.shade, -6, -3) +
      two(E(64, 88, 12, 15), K.belly, K.bellyS, -2.4, -3) + `<g stroke="${K.bellyS}" stroke-width="1.4" stroke-linecap="round" opacity=".8"><path d="M57 82h14M56 89h16M57 96h14"/></g>` +
      `<g fill="${K.lit}"><path class="d-arm-l" d="M50 80c-4 3-5 8-3 10 2 1 5-3 7-7Z"/><path class="d-arm-r" d="M77 78c4 3 6 8 4 10-2 1-5-3-7-7Z"/></g></g>` +
      head(65, 41, 19, { mood: o.mood, horn: .32, snout: .7, frill: true }) + `</g>`,
    // 5 · winged dragon: the young dragon grown taller, wings fully spread
    o => ground(32) + `<g class="p-all d-all">` +
      wing('M76 70C85 52 101 42 116 41c-5 5-6 9-6 13-5 0-9 2-10 6-4-1-9 1-10 5-4-1-9 0-11 4Z', 'M78 68l30-24M79 69l21-8M80 71l10-3', 'd-wing-r', true) +
      tail('M45 97C31 104 15 103 6 90c10 5 23 4 36-3Z', 'M6 90l-6-7.6 10.8.4Z') +
      wing('M50 72C39 56 22 47 4 47c6 4 8 9 8 13 6-1 10 1 12 5 5-1 9 0 11 4 5-1 10 1 12 5Z', 'M48 70L11 50M47 71L24 61M47 72L35 68', 'd-wing-l', false) +
      foot(51, 109, 'd-leg-l', 13) + foot(72, 109, 'd-leg-r', 13) +
      `<g class="p-breathe d-body">` + spikes([[41, 72, 3.8, -55], [38, 84, 3.6, -72], [38.5, 96, 3.2, -85]]) +
      two('M43 106C35 93 35 73 44 62C49 56 56 54 63 54C72 54 80 58 84 69C89 82 87 97 80 106Z', K.lit, K.shade, -6, -3) +
      two(E(64, 86, 13, 17), K.belly, K.bellyS, -2.4, -3) + `<g stroke="${K.bellyS}" stroke-width="1.5" stroke-linecap="round" opacity=".8"><path d="M56 78h16M55 86h18M56 94h16"/></g>` +
      `<g fill="${K.lit}"><path class="d-arm-l" d="M49 77c-4 3-5 8-3 10 2 1 5-3 7-7Z"/><path class="d-arm-r" d="M79 75c4 3 6 8 4 10-2 1-5-3-7-7Z"/></g></g>` +
      head(66, 37, 19.5, { mood: o.mood, horn: .42, snout: .74, frill: true }) + `</g>`
  ];

  /** From behind (bridge cinematic): no face or belly, spine plates, wings and tail toward the viewer. */
  function back(stage) {
    if (stage < 3) return STAGES[stage]({});
    const big = stage >= 4, body = big ? 'M41 106C34 92 35 74 44 64C50 58 56 56 61 56S72 58 78 64C87 74 88 92 81 106Z' : E(60, 91, 19, 17.5);
    const hy = stage === 3 ? 62 : stage === 4 ? 42 : 38, hr = stage === 3 ? 20 : 19;
    return ground(big ? 30 : 22) + `<g class="p-all d-all">` +
      (stage === 5 ? wing('M50 70C39 54 22 45 4 45c6 4 8 9 8 13 6-1 10 1 12 5 5-1 9 0 11 4 5-1 10 1 12 5Z', 'M48 68L11 48M47 69L24 59', 'd-wing-l', false) +
        wing('M70 70C81 54 98 45 116 45c-6 4-8 9-8 13-6-1-10 1-12 5-5-1-9 0-11 4-5-1-10 1-12 5Z', 'M72 68l37-20M73 69l23-10', 'd-wing-r', false) : '') +
      (stage === 4 ? wing('M50 70C40 62 36 52 38 44c4 8 9 14 17 19Z', 'M49 68l-8-20', 'd-wing-l', true) + wing('M70 70C80 62 84 52 82 44c-4 8-9 14-17 19Z', 'M71 68l8-20', 'd-wing-r', true) : '') +
      foot(51, 109, 'd-leg-l', 10) + foot(70, 109, 'd-leg-r', 10) +
      `<g class="p-breathe d-body">` + two(body, K.lit, K.shade, -6, -2) +
      tail(big ? 'M54 98C44 107 27 112 10 108c13-3 26-9 36-17Z' : 'M52 100C44 106 32 108 24 104c8-2 16-6 22-11Z', big ? 'M10 108l-7-4 8-3Z' : 'M24 104l-6-2 6-4Z') +
      `<g fill="${K.plate}">${(big ? [[61, 66, 4.6], [61, 78, 4.2], [61, 90, 3.6]] : [[60, 80, 3.4], [60, 90, 3]]).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></g>` +
      `<g class="p-head d-head"><ellipse cx="${60 + hr * .95}" cy="${hy + hr * .38}" rx="${hr * .45}" ry="${hr * .34}" fill="${K.muzS}"/>` + two(E(60, hy, hr, hr * .96), K.lit, K.shade, -4.5, -4) +
      `<g fill="${K.plate}"><circle cx="60" cy="${hy - hr * .62}" r="${hr * .24}"/><circle cx="60" cy="${hy - hr * .05}" r="${hr * .2}"/></g>` +
      (big ? `<path d="M${60 - hr * .55} ${hy - hr * .7}l-3 ${-hr * .55}l7 ${hr * .4}ZM${60 + hr * .55} ${hy - hr * .7}l3 ${-hr * .55}l-7 ${hr * .4}Z" fill="${K.plate}"/>` : '') + `</g></g>`;
  }

  /**
   * Riding composition (marker only): side view in flight, the learner seated between the wings.
   * Returned as three layers so the rider sits *inside* the dragon: far wing + tail, rider, body + near wing.
   */
  function ride(riderSvg) {
    const vb = 'viewBox="0 0 140 90" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"';
    const far = wing('M72 44C66 28 71 12 85 5c-2 9 2 16 8 21-5 2-8 6-9 10-5 0-9 3-12 8Z', 'M74 42l10-34M76 42l14-14', 'd-wing-r', true);
    const near = wing('M64 46C54 30 54 14 64 4c1 10 7 17 15 21-5 3-7 7-7 11-4 1-7 5-8 10Z', 'M65 44l-1-38M67 43l10-17', 'd-wing-l', false);
    return `<span class="d-ride" aria-hidden="true"><svg class="dr-b" ${vb}>` +
      `<ellipse class="d-ground" cx="66" cy="86" rx="30" ry="3.6" fill="${K.ink}" opacity=".14"/>` + far +
      tail('M42 52C28 56 15 52 5 42c11 5 23 5 35 0Z', 'M5 42l-5-6.6 9 1.6Z') + `</svg>` +
      `<span class="dr-av">${riderSvg}</span>` +
      `<svg class="dr-f" ${vb}><g class="d-body">` +
      `<g fill="${K.deep}"><ellipse class="d-leg-l" cx="54" cy="63" rx="5" ry="3.6"/><ellipse class="d-leg-r" cx="74" cy="63" rx="5" ry="3.6"/></g>` +
      two(E(63, 50, 27, 13.5), K.lit, K.shade, -4, -4) + two(E(66, 57, 18, 6), K.belly, K.bellyS, -1.4, -2) +
      two('M81 45C88 38 92 30 95 22L106 26C103 35 97 46 88 54Z', K.lit, K.shade, -2, -2) +
      `<path d="M86 41l-3-4 5 1ZM91 33l-3-4 5 1Z" fill="${K.plate}"/></g>` +
      `<g class="d-rhead">${head(105, 21, 10.5, { mood: 'happy', horn: .42, snout: .8 })}</g>` + near + `</svg></span>`;
  }

  /**
   * render(o): o.stage (0-5, default DRAGON.current()), o.size, o.anim, o.mood, o.view ('back'),
   * o.tight (crop to the figure, for carrying in the learner's hands), o.label, o.cls.
   */
  function render(o = {}) {
    const stage = Math.max(0, Math.min(5, o.stage ?? api.current())), size = o.size || 96;
    const mood = o.mood === 'happy' || o.anim === 'celebrate' ? 'happy' : 'idle';
    const vbox = o.tight ? ['30 40 60 72', '30 24 60 88', '28 16 64 96'][stage] || '0 0 120 120' : '0 0 120 120';
    const [, , vw, vh] = vbox.split(' ').map(Number);
    const a11y = o.label ? `role="img" aria-label="${String(o.label).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}"` : 'aria-hidden="true"';
    const inner = o.view === 'back' ? back(stage) : STAGES[stage]({ mood });
    return `<svg class="podi dragon ds-${stage} podi-anim-${o.anim || 'idle'} d-anim-${o.anim || 'idle'}${o.view === 'back' ? ' podi-back' : ''} ${o.cls || ''}" viewBox="${vbox}" ` +
      `width="${o.tight ? Math.round(size * vw / vh) : size}" height="${size}" ${a11y} focusable="false" data-stage="${stage}">${inner}</svg>`;
  }

  /** The lower shell split in two halves (hatch animation); matches stage 2's raised shell. */
  function halves(size) {
    const l = `dg${++uid}`, r = `dg${++uid}`;
    return `<svg class="evo-shellsvg" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true" focusable="false"><clipPath id="${l}"><rect width="60" height="120"/></clipPath><clipPath id="${r}"><rect x="60" width="60" height="120"/></clipPath>` +
      `<g transform="translate(0 -9)"><g class="evo-hl"><g clip-path="url(#${l})">${shellLow()}</g></g><g class="evo-hr"><g clip-path="url(#${r})">${shellLow()}</g></g></g></svg>`;
  }

  const api = {
    STAGES: STAGES.length, render, ride, halves,
    /** Overridden by book.js with the stage the learner has seen (W.dstage). */
    current: () => 0
  };
  window.DRAGON = api;

  // Variant-local: route Podi renders with variant 'dragon' to the dragon rig; everything else unchanged.
  if (window.PODI && !window.PODI._dragon) {
    const base = window.PODI.render;
    window.PODI.render = o => (o && o.variant === 'dragon' ? render(o) : base(o));
    window.PODI._dragon = true;
  }
})();
