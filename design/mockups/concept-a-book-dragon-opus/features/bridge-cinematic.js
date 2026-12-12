/*
 * POD Design Lab · Opus prototype · the bridge cinematic ("The bridge", Living Picture-Book): when the learner finishes
 * the bridge, the map zooms onto the avatar and an illustrated, layered scene plays (keystone plank, the crossing, the
 * town revealed, the celebration). Skippable at any moment; reduced motion shows the final frame only. Its timeline
 * is described in the comment at the top of create().
 * Moved verbatim from book.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * `const P = core();` lines.
 *
 *   create({ core, W, WX, AUD, kit, poplar, tower, treeArt, FLOWER_C, timeNow, gearCond, reduced, refocus, updateScape })
 *     → { startCine, endCine, cineHTML }
 *     core          () => the shared core handle (null before the first render)
 *     W, WX         world state and the weather service (weather, season and time apply to the scene)
 *     AUD           the audio adapter (PODAUDIO) or null; all cinematic sound runs in its cine group
 *     kit           art/scene-kit.js instance (villagers, buildings, ducks); poplar, tower from art/landmarks.js
 *     treeArt, FLOWER_C, timeNow, gearCond, reduced   map tree art, flower colours, time of day, weather outfit, motion
 *     refocus, updateScape   focus restore after the end, ambience switch when the scene crosses into the town
 *   startCine(id) opens it (overlay type 'cine'), cineHTML() draws it, endCine() runs when the overlay closes.
 *
 * Module: PODBOOK.define('features/bridge-cinematic', { create })
 */
(function () {
  'use strict';

  const { K } = PODBOOK.require('config/art-palette');
  const { rd } = PODBOOK.require('art/draw-kit');
  const { icon } = PODBOOK.require('ui/icons');

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, WX, AUD, kit, poplar, tower, treeArt, FLOWER_C, timeNow, gearCond, reduced, refocus, updateScape }) {
    const { TOPS, bld, duck, folk } = kit;

    /* ================================================================== cinematic: "The bridge" (Living Picture-Book)
     * One continuous camera, layered 2D only (no fake 3D). Timeline (ms from the overlay opening):
     *   lead-in   map zooms onto the learner's avatar, then an iris opens into the illustrated scene
     *   0–2200    bridgehead, close and high: the golden keystone plank drops in, planks ripple, Podi hops
     *   2200–5400 the crossing: avatar and Podi (seen from behind) walk onto the bridge; the camera
     *             dollies with them, so each plane scales about the horizon by its depth
     *   5400–8600 over-the-shoulder reveal: fog flats slide apart, lights pop on in sequence, the flag
     *             unfurls, townsfolk come out and wave, storks lift off, Podi turns to the learner
     *   8600–     front-on celebration: confetti, achievement title, Continue
     * Skippable at any moment; reduced motion shows the final frame only. Weather, season and time apply. */
    const CINE = { bridge: { region: 'town' }, B: 8600, END: 10400 };

    function startCine(id) {
      const P = core();
      if (!P || P.S.overlay || W.screen !== 'world') return;
      const red = reduced(), map = document.querySelector('.w-mapcard .map'), mk = document.querySelector('.w-world .pod-marker');
      const go = () => { if (P.S.overlay) return; W.cine = { id, shot: red ? 'b' : 'a', end: red }; P.openOverlay({ type: 'cine', id }, null); runCine(); };
      if (!red && map && mk) {
        mk.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setTimeout(() => {
          map.style.setProperty('--zx', mk.style.left); map.style.setProperty('--zy', mk.style.top);
          map.classList.add('is-zoomed');
          setTimeout(go, 900);
        }, 420);
      } else go();
    }
    function runCine() {
      const tok = ++W.cineTok, el = () => document.querySelector('.w-cine');
      cineAudio(tok);
      if (!W.cine || W.cine.end) return;
      setTimeout(() => { if (tok !== W.cineTok || !W.cine) return; W.cine.shot = 'b'; const e = el(); if (e) e.dataset.shot = 'b'; }, CINE.B);
      setTimeout(() => {
        if (tok !== W.cineTok || !W.cine) return; W.cine.end = true;
        const e = el(); if (e) { e.classList.add('is-end'); const b = e.querySelector('.w-cine-continue'); if (b) b.focus({ preventScroll: true }); }
      }, CINE.END);
    }
    /** Cinematic sound: everything goes through one cine group so Skip/Escape silences it within ~30 ms. */
    function cineAudio(tok) {
      if (!AUD || !AUD.active || !W.cine) return;
      AUD.cineStart();
      const C = { cine: true }, at = s => Object.assign({ at: s }, C);
      if (W.cine.end) { AUD.play('effects', 'cine.reveal', C); return; }                 // reduced motion: final frame, one chord
      AUD.play('music', 'cine.swell', C);                                              // musical build-up under the bridgehead shot
      AUD.play('effects', 'sfx.plank', at(.35)); AUD.play('effects', 'sfx.plank', at(.62));       // keystone drops, planks ripple
      for (let s = 2.3; s < 5.3; s += .46) AUD.play('effects', 'sfx.step', Object.assign({ wood: true }, at(s)));   // the crossing
      AUD.play('effects', 'cine.air', at(5.0));                                         // fog flats part
      AUD.play('effects', 'cine.reveal', at(5.6)); AUD.play('effects', 'sfx.achievement', at(8.7));
      setTimeout(() => { if (tok === W.cineTok && W.cine) { W.cineRegion = 'town'; updateScape(); } }, 5400);   // ambience crosses into the town
    }
    function endCine() {
      if (AUD) AUD.cineStop(W.cine && W.cine.end ? 'finished' : 'skipped');
      W.cineRegion = null; updateScape();
      W.cine = null; W.cineTok++;
      const map = document.querySelector('.w-mapcard .map');
      if (map && map.classList.contains('is-zoomed')) { map.classList.add('is-returning'); map.classList.remove('is-zoomed'); setTimeout(() => map.classList.remove('is-returning'), 1400); }
      setTimeout(() => refocus('.cp-current'), 60);
    }

    /** Number the windows of a scene so they light up one after another. */
    const seqWindows = (svg, start = 0) => { let i = start; return svg.replace(/class="w-win"/g, () => `class="c-win" style="--i:${i++}"`); };
    const layer = (cls, k, inner, extra = '') => `<svg class="cl ${cls}" style="--k:${k}" viewBox="0 0 900 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;

    function cineScene(wx) {
      const snow = wx.condition === 'snow', winter = wx.season === 'winter' || snow;
      const hill = (x0, x1, top, lit, sh) => { const xc = (x0 + x1) / 2; return `<path d="M${x0} 344Q${xc} ${top} ${x1} 344Z" fill="${sh}"/><path d="M${x0} 344Q${xc - (x1 - x0) * .08} ${top + 6} ${xc + (x1 - x0) * .12} ${rd((top + 344) / 2 - 6)}Q${xc - (x1 - x0) * .04} 300 ${xc + (x1 - x0) * .02} 344Z" fill="${lit}"/>`; };
      const far = layer('cl-far', .1, `<g class="k-hills">${hill(-120, 360, 150, 'var(--h1)', 'var(--h1s)')}${hill(520, 1020, 140, 'var(--h1)', 'var(--h1s)')}${hill(200, 700, 196, 'var(--h2)', 'var(--h2s)')}</g>` +
        [[96, 318], [130, 322], [770, 320], [812, 316]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(1.6)">${poplar([0, 0], i)}</g>`).join(''));
      // Town on the far bank, drawn with the same map rig at 2.4× so the map and the film are one world.
      const bunting = `<g class="c-bunting"><path d="M-62 -26Q-30 -16 0 -24T58 -26" fill="none" stroke="${K.ink}" stroke-width=".5"/>` +
        Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = -60 + t * 116, y = -25 + Math.sin(t * Math.PI) * 4.6; return `<path style="--i:${i}" d="M${rd(x - 2.4)} ${rd(y)}h4.8l-2.4 4.4Z" fill="${[K.yel, K.coral, K.teal, K.cream][i % 4]}"/>`; }).join('') + `</g>`;
      const welcome = [[-46, 3, { skin: 0, top: TOPS[4], hat: 'chef', apron: '#fff' }], [-28, 5, { skin: 3, top: TOPS[2], kid: true, act: 'hop' }], [34, 4, { skin: 2, top: TOPS[5], hat: 'kerchief', hatC: K.yel, dress: true, flip: true }],
        [50, 2, { skin: 4, top: TOPS[0], hat: 'cap', hatC: K.yel, flip: true }], [64, 5, { skin: 1, top: TOPS[1], kid: true, flip: true, bun: true, dress: true }]]
        .map(([x, y, o], i) => `<g class="c-welcome" style="--i:${i}">${folk(x, y, Object.assign({ act: o.act || 'wave', d: -i * .3 }, o))}</g>`).join('');
      let town = bld(-86, -4, { w: 24, h: 12, roof: [K.terra, K.terraS], chimney: true, smoke: false }) + bld(-60, -6, { w: 22, h: 17, roof: [K.yel, K.yelS] }) +
        bld(48, -6, { w: 24, h: 15, roof: [K.tealL, K.tealS], chimney: true, smoke: false, extra: winter ? '' : `<g class="c-nest"><path d="M50 -38h10l-1.4 2.6h-7.2Z" fill="${K.wood}"/></g>` }) +
        bld(78, -3, { w: 26, h: 12, roof: [K.coral, K.terraS] }) + tower(true, [-4, 0]) +
        bld(-34, 0, { w: 26, h: 13, roof: [K.ochre, K.ochreS], boxes: true, extra: `<path d="M-46 -8h24l-1.4 4h-21.2Z" fill="${K.cream}"/>` + [0, 1, 2].map(i => `<path d="M${-46 + i * 8} -8h4l-.4 4h-4Z" fill="${K.coral}"/>`).join('') }) +
        bld(24, 1, { w: 24, h: 15, roof: [K.terra, K.terraS], boxes: true }) + bunting + welcome;
      town = seqWindows(town);
      const lampsT = [[-58, 4], [10, 5], [72, 4]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><path d="M0 0v-12" stroke="${K.ink}" stroke-width="1"/><rect class="c-lamp" style="--i:${i + 3}" x="-1.6" y="-14.6" width="3.2" height="3" rx=".8"/></g>`).join('');
      const townL = layer('cl-town', .3, `<path d="M180 334Q450 312 720 334V352H180Z" fill="var(--bank)"/><path d="M180 344Q450 330 720 344V352H180Z" fill="var(--banks)"/>` +
        [[214, 330, 1.7], [252, 334, 1.3], [662, 332, 1.6], [700, 334, 1.2]].map(([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})">${treeArt({ x: 0, y: 0, s: .7 + i % 2 * .2 }, i, W.R).replace(/class="w-tree[^"]*"/, 'class="c-tree"')}</g>`).join('') +
        `<g transform="translate(450 334) scale(2.4)">${town}${lampsT}</g>`);
      // Glow for windows and lamps: same plane and motion as the town, above the night tint.
      const glowT = layer('cl-town cl-glow', .3, `<g transform="translate(450 334) scale(2.4)">` + (town.match(/<rect class="c-win" style="--i:\d+" x="[-\d.]+" y="[-\d.]+"/g) || []).map(m => {
        const [, i, x, y] = m.match(/--i:(\d+)" x="([-\d.]+)" y="([-\d.]+)"/); return `<circle class="c-glow" style="--i:${i}" cx="${rd(+x + 2.1)}" cy="${rd(+y + 2.1)}" r="7" fill="url(#c-glow)"/>`;
      }).join('') + `</g><defs><radialGradient id="c-glow"><stop offset="0" stop-color="#FFD873" stop-opacity=".8"/><stop offset="1" stop-color="#FFD873" stop-opacity="0"/></radialGradient></defs>`);
      // Fog flats: picture-book clouds that slide apart.
      const cloud = (x, y, s, dir) => `<g class="c-fogflat" style="--dir:${dir}"><g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 20a22 22 0 0 1 14-34 30 30 0 0 1 54-10 24 24 0 0 1 42 12 18 18 0 0 1 10 32Z" fill="#E6E2D8"/>` +
        `<path d="M-60 14a22 22 0 0 1 14-34 30 30 0 0 1 54-10 24 24 0 0 1 42 12 18 18 0 0 1 10 32Z" fill="${K.cream}"/></g></g>`;
      const fogL = layer('cl-fog', .32, cloud(330, 270, 1.9, -1) + cloud(560, 250, 1.7, 1) + cloud(450, 300, 2.2, -1) + cloud(250, 300, 1.4, -1) + cloud(660, 300, 1.5, 1) + cloud(450, 200, 1.4, 1));
      // River and the bridge in perspective; plank 0 is the far (keystone) end.
      let planks = '';
      for (let k = 0; k <= 12; k++) {
        const f0 = Math.pow(k / 13, 1.5), f1 = Math.pow((k + .78) / 13, 1.5), y0 = 338 + f0 * 262, y1 = 338 + f1 * 262, xl0 = 428 - f0 * 150, xr0 = 472 + f0 * 150, xl1 = 428 - f1 * 150, xr1 = 472 + f1 * 150;
        const key = k === 0, lit = key ? K.yel : k % 2 ? '#CCA26A' : K.wood, sh = key ? K.yelS : K.woodS, th = rd(1.2 + f1 * 7);
        planks += `<g class="c-plank${key ? ' c-key' : ''}" style="--i:${k}"><path d="M${rd(xl0)} ${rd(y0)}H${rd(xr0)}L${rd(xr1)} ${rd(y1)}H${rd(xl1)}Z" fill="${lit}"/><path d="M${rd(xl1)} ${rd(y1)}H${rd(xr1)}v${th}H${rd(xl1)}Z" fill="${sh}"/></g>`;
      }
      const posts = [0, 3, 6, 9, 12].map(k => { const f = Math.pow(k / 13, 1.5), y = 338 + f * 262, xl = 428 - f * 150, xr = 472 + f * 150, h = 8 + f * 46, w = rd(2 + f * 7);
        return `<rect x="${rd(xl - w)}" y="${rd(y - h)}" width="${w}" height="${rd(h)}" rx="${w / 2}" fill="${K.tealS}"/><rect x="${rd(xr)}" y="${rd(y - h)}" width="${w}" height="${rd(h)}" rx="${w / 2}" fill="${K.teal}"/>`; }).join('');
      const rails = `<path d="M427 ${338 - 8}Q350 420 270 ${600 - 52}" stroke="${K.tealS}" stroke-width="3" fill="none"/><path d="M473 ${338 - 8}Q550 420 630 ${600 - 52}" stroke="${K.teal}" stroke-width="3" fill="none"/>`;
      const river = layer('cl-river', .55, `<path d="M0 334Q450 322 900 334V600H0Z" fill="var(--water)"/><path d="M0 334Q450 322 900 334V350Q450 338 0 350Z" fill="var(--waterl)"/>` +
        [[372, 9], [420, 11], [480, 7.5], [540, 10]].map(([y, sp], i) => `<path class="w-flow c-shine" d="M-20 ${y}q60-6 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0" style="--sp:${sp}s;--d:${-i * 2}s"/>`).join('') +
        `<path d="M424 338L268 600H632L476 338Z" fill="${K.ink}" opacity=".14" transform="translate(14 6)"/>${planks}${posts}${rails}` +
        `<g class="c-dust">${[[-1, 0], [1, 0], [-1.6, -1], [1.6, -1]].map(([dx, dy], i) => `<circle style="--dx:${dx};--dy:${dy}" cx="${450 + dx * 18}" cy="${344 + dy * 4}" r="${5 - i % 2}" fill="${K.cream}"/>`).join('')}</g>` +
        `<g class="c-ducks">${duck(220, 470, 0)}${duck(204, 480, -1, K.yelS)}</g>`);
      // Near bank: the bridgehead with grass, flowers and two lamp posts; it passes below camera as we cross.
      const near = layer('cl-near', .85, `<path d="M0 640V500Q180 466 300 476H600Q720 466 900 500V640Z" fill="var(--grass)"/><path d="M0 640V520Q180 492 300 500H600Q720 492 900 520V640Z" fill="var(--grasss)"/>` +
        `<path d="M300 476H600L700 640H200Z" fill="#EADBB4"/><path d="M308 478H592L680 640H220Z" fill="#F4EBD0"/>` +
        (winter ? '' : [[120, 540], [170, 580], [70, 600], [760, 556], [820, 590], [700, 600]].map(([x, y], i) => `<g class="c-flower" style="--d:${-i * .4}s"><path d="M${x} ${y + 12}v-10" stroke="${K.leafS}" stroke-width="2"/>${[[-5, 0], [5, 0], [0, -5]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="4.6" fill="${FLOWER_C[i % 4]}"/>`).join('')}<circle cx="${x}" cy="${y - 1}" r="2.4" fill="${K.yelS}"/></g>`).join('')) +
        [[40, 512], [860, 516]].map(([x, y], i) => `<g class="w-sway" style="--d:${-i}s">${[-8, 0, 8].map(dx => `<path d="M${x} ${y}q${dx} -22 ${dx * 1.8} -44" stroke="var(--reed)" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}</g>`).join('') +
        [[292, 480], [608, 480]].map(([x, y], i) => `<g><path d="M${x} ${y}v-60" stroke="${K.ink}" stroke-width="5" stroke-linecap="round"/><path d="M${x - 9} ${y - 60}h18l-4-10h-10Z" fill="${K.ink}"/><rect class="c-lamp" style="--i:${i}" x="${x - 6}" y="${y - 58}" width="12" height="9" rx="2"/></g>`).join(''));
      // Storks and a flock lift off from the town once the fog parts.
      const flock = `<div class="c-flock" aria-hidden="true">${[0, 1].map(i => `<svg class="c-flystork" style="--i:${i}" viewBox="-14 -12 28 20"><path class="c-wing" d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-12 -6.4l-1.6 1.6 3 .2Z" fill="${K.ink}"/>` +
        `<path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/><path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="${K.coral}" stroke-width="1" fill="none"/><path d="M-6 .4l-5 2M-6 .6l-5 2.6" stroke="${K.coral}" stroke-width=".8"/>` +
        `<path class="c-wing" d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="${K.ink}"/></svg>`).join('')}` +
        [0, 1, 2, 3].map(i => `<svg class="c-flybird" style="--i:${i}" viewBox="0 0 20 8"><path d="M1 6q4-6 9 0 5-6 9 0" stroke="${K.ink}" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`).join('') + `</div>`;
      return [far + townL + fogL + river + near, glowT + flock];
    }
    /** Out-of-focus framing in the very front: two-tone leaves in the lower corners (no blur filters). */
    const cineFg = () => `<div class="cl cl-fg" style="--k:1.3" aria-hidden="true">` +
      `<svg class="fg-l" viewBox="0 0 200 200"><path d="M-20 210Q10 90 90 40Q60 120 70 210Z" fill="var(--fg)"/><path d="M-20 210Q40 120 150 96Q90 150 100 210Z" fill="var(--fgs)"/><path d="M-20 210Q0 150 40 110Q30 160 40 210Z" fill="var(--fg)"/></svg>` +
      `<svg class="fg-r" viewBox="0 0 200 200"><path d="M220 210Q190 90 110 40Q140 120 130 210Z" fill="var(--fgs)"/><path d="M220 210Q160 120 50 96Q110 150 100 210Z" fill="var(--fg)"/></svg></div>`;

    function cineHTML() {
      const P = core();
      const c = W.cine || { shot: 'b', end: true }, wx = W.wx || WX.current(), tm = timeNow(), g = gearCond();
      const tier = P.S.tier ? P.t('tier' + P.S.tier[0].toUpperCase() + P.S.tier.slice(1)) : null;
      const wxLayer = (wx.condition === 'rain' || wx.condition === 'storm' ? `<div class="w-rain"><i></i><i></i></div>` : '') + (wx.condition === 'snow' ? `<div class="w-snow"><i></i><i></i></div>` : '') +
        (wx.condition === 'fog' ? `<div class="w-fogbands"><i></i><i></i><i></i></div>` : '') + (wx.condition === 'storm' ? `<div class="w-stormglow"></div>` : '');
      const clouds = [[8, 60, -10], [18, 80, -40], [4, 70, -25]].slice(0, wx.condition === 'sunny' ? 1 : 3).map(([top, dur, d]) => `<span class="w-cloud-track" style="top:${top}%;--dur:${dur}s;--d:${d}s"><span class="c-cloud"></span></span>`).join('');
      const confetti = Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100}%;--d:${(i * .17).toFixed(2)}s;--r:${(i * 47) % 360}deg;--c:${[K.yel, K.coral, K.teal, K.cream, K.lilac][i % 5]}"></i>`).join('');
      const motes = Array.from({ length: 10 }, (_, i) => `<i style="--x:${(i * 29 + 7) % 96}%;--y:${38 + (i * 17) % 44}%;--d:${(-i * .9).toFixed(1)}s;--s:${(.7 + (i % 3) * .3).toFixed(1)}"></i>`).join('');
      const pv = { medal: P.S.tier }, [scene, glow] = cineScene(wx);
      return `<section class="w-cine is-book${c.end ? ' is-end' : ''}${reduced() ? ' is-static' : ''}" data-shot="${c.shot}" data-time="${tm}" data-wx="${wx.condition}" data-season="${wx.season}" role="dialog" aria-modal="true" aria-labelledby="cine-title" aria-describedby="cine-desc">` +
        `<div class="c-sky" aria-hidden="true"><span class="c-sun"></span>${tm === 'night' ? '<span class="c-stars"></span>' : ''}${clouds}</div>` +
        `<div class="c-world"><div class="c-cam">${scene}` +
        `<div class="cl cl-chars" style="--k:1" aria-hidden="true"><span class="c-av">${AVATAR.render(W.avatar, { style: 'book', view: 'back', weather: g, size: 120, anim: 'idle' })}</span>` +
        `<span class="c-podi c-podi-back">${P.podi({ view: 'back', size: 140 })}</span><span class="c-podi c-podi-turn">${P.podi({ anim: 'point', mood: 'happy', size: 140 })}</span></div>` +
        `<div class="cl cl-hero" aria-hidden="true"><span class="c-av">${AVATAR.render(W.avatar, { style: 'book', weather: g, size: 130, anim: 'wave' })}</span><span class="c-podi">${P.podi(Object.assign({ anim: 'celebrate', mood: 'happy', size: 160 }, pv))}</span></div>` +
        cineFg() + `<div class="c-tint" aria-hidden="true"></div>${glow}</div></div>` +
        `<div class="c-wx" aria-hidden="true">${wxLayer}</div><div class="c-shade" aria-hidden="true"></div><div class="c-confetti" aria-hidden="true">${confetti}</div><div class="c-motes" aria-hidden="true">${motes}</div>` +
        `<div class="c-bars" aria-hidden="true"><i></i><i></i></div>` +
        `<div class="w-cine-title"><p class="w-cine-kicker">${P.t('cineChapter')}</p><h2 id="cine-title" tabindex="-1">${P.t('r_' + CINE.bridge.region)}</h2><p class="w-cine-sub">${P.t('cineSub')}</p>` +
        `<ul class="w-cine-chips"><li>${icon('check')}${P.t('achBridge')}</li>${tier ? `<li>${icon('sparkle')}${P.esc(P.t('achTest', tier))}</li>` : ''}<li>${icon('pin')}${P.t('achRegion', P.t('r_town'))}</li></ul>` +
        `<button type="button" class="btn btn-primary w-cine-continue" data-action="close">${P.t('cineContinue')}${P.icon('arrow')}</button></div>` +
        `<p id="cine-desc" class="sr-only">${P.esc(P.t('cineDesc'))}</p>` +
        `<button type="button" class="w-cine-skip" data-action="cineskip">${P.t('skip')}${icon('arrow')}</button></section>`;
    }

    return { startCine, endCine, cineHTML };
  }

  PODBOOK.define('features/bridge-cinematic', { create });
})();
