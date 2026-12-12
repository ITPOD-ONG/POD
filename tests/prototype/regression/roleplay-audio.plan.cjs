// Recovered from the Phase 5 audio session (scratchpad pol/plan-audio.cjs, 2026-12-09). Checks unchanged; Phase 7 only
// replaced the hard-coded file URL with the app under test (tests/prototype/harness/env.cjs).
// Roleplay audio isolation + animation-synced cues, in the real Opus variant (headless Chromium, real Web Audio graph).
const B = app => app + '?world=ro0';
const SIL = -80, ON = -70;   // dBFS (pre channel volume): below SIL = silent, above ON = clearly playing

async function setup(page, h) {
  await h.wait(1200);
  await page.click('.w-soundbtn'); await h.wait(400);
  await page.click('#audio-on'); await h.wait(300);          // activate() inside a trusted click
  await page.keyboard.press('Escape'); await h.wait(3500);
  await h.ev(() => {
    PODAUDIO.levels();
    window.__sample = (ms, every = 20) => new Promise(res => { const out = [], t0 = performance.now(); const id = setInterval(() => { const L = PODAUDIO.levels(); out.push([Math.round(performance.now() - t0), L.world, L.scene, L.music, L.worldFx, L.sceneFx]); if (performance.now() - t0 >= ms) { clearInterval(id); res(out); } }, every); });
    // Frame observer: runs after the rigs' own ticker in every frame (re-added whenever a scene clears the tickers), so it
    // knows each rig's walk phase as drawn in the previous frame, and counts the foot plants crossed while walking.
    const C = PODRP.debug.clock; window.__prev = {}; window.__cross = {};
    const obs = () => { const Rs = PODRP.debug.rigs(); Object.keys(Rs).forEach(k => { const P = Rs[k].proc, p0 = __prev[k];
      if (p0 != null && Rs[k].onStep && Math.floor(P.walkPh / Math.PI - .5) !== Math.floor(p0 / Math.PI - .5)) __cross[k] = (__cross[k] || 0) + 1;
      __prev[k] = P.walkPh; }); };
    setInterval(() => { if (!C.tickers.has(obs)) C.tickers.add(obs); }, 4);
    window.__log = []; const orig = PODAUDIO.play.bind(PODAUDIO);
    PODAUDIO.play = (ch, id, o = {}) => {
      const ok = orig(ch, id, o); let snap = null;
      try {
        const SC = PODRP.debug.SC, R = o.who && SC.rigs[o.who];
        const part = (p, n) => { const e = SC.props[p] && SC.props[p].el.querySelector(`[data-part="${n}"]`); return e ? e.style.display !== 'none' : null; };
        const held = r => r && r.held.near && r.held.near.id;
        // a footstep is in sync when it fires in the frame whose phase advance crosses the foot plant (|sin| = 1)
        const plant = R ? (() => { const ph = R.proc.walkPh, sp = R.proc.walkSpeed || 1, p0 = __prev[o.who], cross = (Math.floor(ph / Math.PI - .5) + .5) * Math.PI;
          const cs = PODRP.debug.clock.speed || 1;   // the scene clock runs at 3.2x while restoring after a wrong answer, 2.6x on a hurry tap
          return { on: p0 == null ? null : p0 < cross && ph >= cross, late: +((ph - cross) / (.0105 * sp * cs)).toFixed(1), frame: p0 == null ? null : +((ph - p0) / (.0105 * sp * cs)).toFixed(1), cs }; })() : null;
        snap = { st: PODRP.debug.state().state, door: +(SC.vals.door || 0).toFixed(3), stream: +(SC.vals.stream || 0).toFixed(3), walk: R ? +Math.abs(Math.sin(R.proc.walkPh)).toFixed(3) : null, plant,
          tok: part('terminal', 'tok'), tprice: part('terminal', 'tprice'), rprice: part('register', 'rprice'), rolled: part('wrap', 'rolled'), heldL: held(SC.rigs.learner), heldP: held(SC.rigs.podi) };
      } catch (e) { snap = { err: e.message }; }
      __log.push({ t: Math.round(performance.now()), id, scene: !!o.scene, who: o.who || null, ok, env: PODAUDIO.env, snap });
      return ok;
    };
  });
}
const openHub = h => h.ev(() => { const b = [...document.querySelectorAll('.nav-talk')].find(x => x.getClientRects().length); b && b.click(); });
const base = h => h.ev(() => ({ settings: PODAUDIO.getSettings(), stored: localStorage.getItem(PODAUDIO.SETTINGS_KEY), s: PODAUDIO.stats(), L: PODAUDIO.levels(), scape: PODAUDIO.scape }));
/** Entry / exit trace: when each path falls silent / comes up, and whether both environments ever played at once. */
function analyse(tr, leaving, entering) {
  const ix = { world: 1, scene: 2, music: 3, worldFx: 4, sceneFx: 5 };
  const firstSilent = k => { for (let i = 0; i < tr.length; i++) if (tr.slice(i).every(r => r[ix[k]] < SIL)) return tr[i][0]; return null; };
  const firstOn = k => { const r = tr.find(r => r[ix[k]] > ON); return r ? r[0] : null; };
  const both = tr.filter(r => r[1] > ON && r[2] > ON).map(r => r[0]);
  return { [leaving + 'SilentAt']: firstSilent(leaving), [entering + 'OnAt']: firstOn(entering), musicSilentAt: leaving === 'world' ? firstSilent('music') : undefined, musicOnAt: entering === 'world' ? firstOn('music') : undefined, overlapSamples: both.length, overlapAt: both.slice(0, 4) };
}
const results = [];
const check = (h, name, ok, info = '') => { results.push([name, ok]); h.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };

async function answer(h, id, until = ['awaiting', 'retry', 'completed']) { await h.ev(i => PODRP.debug.choose(i), id); await h.wait(60); return h.waitState(until, 40000); }

module.exports = [{
  name: 'flow', url: B, w: 390, h: 844,
  async run(page, h) {
    await setup(page, h);
    // Precondition, not a timing test: wait (up to 6 s more) until the outdoor bed and music have come up after activation.
    // One final run read the music at -120 here 3.8 s after the click while the outdoor bed was still 7 dB below its
    // settled level (audio start-up in that headless session was late); it is not reproducible (see the evidence log).
    const settle = await h.ev(() => new Promise(res => { const t0 = performance.now(); const id = setInterval(() => { const L = PODAUDIO.levels();
      if ((L.world > -70 && L.music > -70) || performance.now() - t0 > 6000) { clearInterval(id); res(Math.round(performance.now() - t0)); } }, 100); }));
    const b0 = await base(h);
    h.log('baseline', JSON.stringify({ profile: b0.s.profile, beds: b0.s.beds, gains: b0.s.gains, L: b0.L, settledAfterExtraMs: settle }));
    check(h, 'outdoor ambience + music play before entry', b0.L.world > ON && b0.L.music > ON, `world ${b0.L.world} music ${b0.L.music} (extra settle ${settle} ms)`);
    await openHub(h); await h.wait(900);
    // ---- entry
    const trIn = await h.ev(() => { const p = __sample(2200); document.querySelector('[data-rp="start"][data-id="mama-manu"]').click(); return p; });
    const aIn = analyse(trIn, 'world', 'scene'); h.log('entry trace', JSON.stringify(aIn));
    check(h, 'entry: map ambience and music were playing when the scene started', trIn[0][1] > ON && trIn[0][3] > ON, `first sample @${trIn[0][0]} ms: world ${trIn[0][1]} music ${trIn[0][3]}`);
    check(h, 'entry: map ambience silent within 0.6 s', aIn.worldSilentAt != null && aIn.worldSilentAt <= 600, 'at ' + aIn.worldSilentAt + ' ms');
    check(h, 'entry: map music silent within 0.6 s', aIn.musicSilentAt != null && aIn.musicSilentAt <= 600, 'at ' + aIn.musicSilentAt + ' ms');
    check(h, 'entry: restaurant ambience starts after the map is silent', aIn.sceneOnAt != null && aIn.sceneOnAt >= aIn.worldSilentAt - 60 && aIn.sceneOnAt <= 1300, 'at ' + aIn.sceneOnAt + ' ms');
    check(h, 'entry: never both environments at once', aIn.overlapSamples === 0, aIn.overlapAt.join(','));
    await h.waitState('awaiting', 30000);
    const s1 = await base(h);
    check(h, 'inside: env + profile', s1.s.env === 'rp:mama-manu' && s1.s.profile === 'restaurant', s1.s.env + ' / ' + s1.s.profile);
    check(h, 'inside: only restaurant beds', JSON.stringify(s1.s.beds.sort()) === '["room","sizzle","vent"]', s1.s.beds.join(','));
    check(h, 'inside: world + music faders at 0, no music sources', s1.s.faders.world === 0 && s1.s.faders.music === 0 && s1.s.musicSources === 0, JSON.stringify(s1.s.faders) + ' music srcs ' + s1.s.musicSources);
    check(h, 'inside: channel volumes / mute unchanged (no global mute)', JSON.stringify(s1.s.gains) === JSON.stringify(b0.s.gains) && s1.s.muted === false, JSON.stringify(s1.s.gains));
    check(h, 'inside: restaurant ambience playing, map silent', s1.L.scene > ON && s1.L.world < SIL && s1.L.music < SIL, JSON.stringify(s1.L));
    const iso = await h.ev(() => ({ plank: PODAUDIO.play('effects', 'sfx.plank'), unlock: PODAUDIO.play('effects', 'sfx.region.unlock'), mapStep: PODAUDIO.play('effects', 'sfx.step'), tap: PODAUDIO.play('effects', 'sfx.ui.tap') }));
    check(h, 'inside: map one-shots blocked, UI tap allowed', !iso.plank && !iso.unlock && !iso.mapStep && iso.tap, JSON.stringify(iso));
    // ---- the whole scenario, with humorous wrong answers on the way
    const path = [['c', 'b'], ['a', 'b'], ['b', 'a'], ['c', 'b'], ['a', 'c'], ['a']];
    for (const [i, ids] of path.entries()) {
      for (const [k, id] of ids.entries()) {
        const st = await answer(h, id);
        if (k < ids.length - 1) { if (st !== 'retry') throw new Error('expected retry at step ' + i + ' got ' + st); await h.wait(3600); }
      }
    }
    await h.waitState('completed', 40000); await h.wait(900);
    const log = await h.ev(() => __log);
    const sceneLog = log.filter(e => e.scene);
    const played = new Set(sceneLog.filter(e => e.ok).map(e => e.id));
    const expect = ['sfx.rp.door.open', 'sfx.rp.door.close', 'sfx.rp.step', 'sfx.rp.pad', 'sfx.rp.pick', 'sfx.rp.place', 'sfx.rp.veg', 'sfx.rp.squeeze', 'sfx.rp.pfft', 'sfx.rp.wrap',
      'sfx.rp.plate', 'sfx.rp.bag', 'sfx.rp.tray', 'sfx.rp.slide', 'sfx.rp.key', 'sfx.rp.terminal', 'sfx.rp.card', 'sfx.rp.paid', 'sfx.rp.dock', 'sfx.rp.handover', 'sfx.rp.cheer',
      'sfx.rp.correct', 'sfx.answer.retry', 'sfx.achievement', 'sfx.rp.droop', 'sfx.rp.boing', 'sfx.rp.hmm', 'sfx.rp.whoa'];
    const missing = expect.filter(x => !played.has(x));
    check(h, 'all scene cues fired during the run', missing.length === 0, missing.length ? 'missing ' + missing : played.size + ' distinct ids');
    const notScene = log.filter(e => !e.scene && e.ok && e.env !== 'world' && e.id !== 'sfx.ui.tap');
    check(h, 'no map one-shot played inside the scene', notScene.length === 0, notScene.map(e => e.id).join(','));
    const counts = {}; sceneLog.forEach(e => { counts[e.id] = (counts[e.id] || 0) + 1; }); h.log('cue counts', JSON.stringify(counts));
    // ---- sync with the animations (state snapshot taken at the moment each cue fired)
    const by = id => sceneLog.filter(e => e.id === id && e.ok);
    const all = (id, f) => by(id).length > 0 && by(id).every(e => f(e.snap));
    check(h, 'door opens with the cue (door still closed at cue)', all('sfx.rp.door.open', s => s.door < .1), JSON.stringify(by('sfx.rp.door.open').map(e => e.snap.door)));
    check(h, 'door-close cue when the door is shut', all('sfx.rp.door.close', s => s.door < .02), JSON.stringify(by('sfx.rp.door.close').map(e => e.snap.door)));
    // Footsteps: each cue must fire in the frame that draws the foot plant, exactly one cue per plant. (The earlier
    // criterion, |sin phase| > .9 for 90 %, measured the headless frame rate: ~30 fps with 50-64 ms hitches here.)
    // Requests are what the sync logic produces; play() may thin them (100 ms footstep spacing), which only bites while the
    // scene clock runs fast (3.2x restore after a wrong answer: plants ~93 ms apart).
    const steps = sceneLog.filter(e => e.id === 'sfx.rp.step' || e.id === 'sfx.rp.pad'), onBeat = steps.filter(e => e.snap.walk > .9).length;
    const thinned = steps.filter(e => !e.ok);
    const cross = await h.ev(() => __cross), per = w => steps.filter(e => e.who === w).length;
    const onFrame = steps.filter(e => e.snap.plant && e.snap.plant.on === true).length, lates = steps.map(e => e.snap.plant ? e.snap.plant.late : NaN).sort((a, b) => a - b);
    check(h, 'footsteps fire in the frame that draws the foot plant', steps.length > 6 && onFrame === steps.length, onFrame + '/' + steps.length + ' (learner ' + per('learner') + ', podi ' + per('podi') + ')');
    check(h, 'footsteps: one cue per foot plant (none missed or doubled)', per('learner') === (cross.learner || 0) && per('podi') === (cross.podi || 0), 'cues learner ' + per('learner') + ' / plants ' + (cross.learner || 0) + ', podi ' + per('podi') + ' / plants ' + (cross.podi || 0));
    check(h, 'footsteps: spacing only thins steps while the scene runs fast', thinned.every(e => e.snap.plant && e.snap.plant.cs > 1), thinned.length + ' thinned' + (thinned.length ? ' at clock ' + JSON.stringify(thinned.map(e => e.snap.plant && e.snap.plant.cs)) : ''));
    h.log('footstep timing (info)', `after the plant, wall-clock: median ${lates[Math.floor(lates.length / 2)]} ms, max ${lates[lates.length - 1]} ms; |sin phase| > .9 in ${onBeat}/${steps.length}; frames of the misses: ${JSON.stringify(steps.filter(e => e.snap.walk <= .9).map(e => e.snap.plant && e.snap.plant.frame))} ms; clock speeds at the cues: ${JSON.stringify([...new Set(steps.map(e => e.snap.plant && e.snap.plant.cs))])}`);
    check(h, 'squeeze starts the sauce stream', all('sfx.rp.squeeze', s => s.stream < .3), JSON.stringify(by('sfx.rp.squeeze').map(e => e.snap.stream)));
    check(h, 'pfft when the stream has stopped', all('sfx.rp.pfft', s => s.stream === 0));
    check(h, 'register key beep when the price shows', all('sfx.rp.key', s => s.rprice === true));
    check(h, 'terminal beeps when the amount shows', all('sfx.rp.terminal', s => s.tprice === true));
    check(h, 'payment chime when the terminal shows OK', all('sfx.rp.paid', s => s.tok === true));
    check(h, 'wrap crinkle while rolling (before the rolled wrap appears)', all('sfx.rp.wrap', s => s.rolled === false));
    check(h, 'card cue as the card appears in the hand', all('sfx.rp.card', s => s.heldL === 'card'));
    check(h, 'handover cue when the learner holds the tray', all('sfx.rp.handover', s => s.heldL === 'tray'));
    check(h, 'tray-down cue as Podi releases the tray', all('sfx.rp.tray', s => s.heldP !== 'tray'));
    check(h, 'feedback cues at evaluation (reacting)', all('sfx.rp.correct', s => s.st === 'reacting') && all('sfx.answer.retry', s => s.st === 'reacting'));
    check(h, 'completion cue once, in completed', by('sfx.achievement').length === 1 && all('sfx.achievement', s => s.st === 'completed'));
    // ---- completion keeps the room alive under the card; replay does not re-fade or duplicate
    const s2 = await base(h);
    check(h, 'completed: still inside, ambience continues', s2.s.env === 'rp:mama-manu' && s2.L.scene > ON && s2.L.world < SIL, JSON.stringify(s2.L));
    const trAgain = await h.ev(() => { const p = __sample(1600); document.querySelector('[data-rp="again"]').click(); return p; });
    const minScene = Math.min(...trAgain.map(r => r[2])), maxWorld = Math.max(...trAgain.map(r => r[1]));
    check(h, 'replay: ambience keeps running (no dip, no switch), map stays silent', minScene > ON && maxWorld < SIL, 'min scene ' + minScene + ' max world ' + maxWorld);
    const s3 = await base(h);
    check(h, 'replay: same beds, no extra bed sources', JSON.stringify(s3.s.beds.sort()) === '["room","sizzle","vent"]' && !s3.s.switching, s3.s.beds.join(','));
    await h.waitState('awaiting', 30000);
    // ---- exit mid-conversation (back → confirm → exit), with a new outdoor scape set meanwhile (rain)
    const orig = b0.scape;
    await h.ev(o => PODAUDIO.setScape(PODAUDIO.soundscape({ phase: 'day', season: o.season, condition: 'rain', region: 'village' })), orig);
    const s4 = await base(h);
    check(h, 'outdoor updates inside are only remembered', s4.s.profile === 'restaurant' && s4.s.worldProfile === 'rain' && !s4.s.beds.includes('rain'), s4.s.profile + ' / ' + s4.s.worldProfile + ' / ' + s4.s.beds);
    await page.click('[data-rp="back"]'); await h.wait(350);
    const trOut = await h.ev(() => { const p = __sample(2600); document.querySelector('[data-rp="exit"]').click(); return p; });
    const aOut = analyse(trOut, 'scene', 'world'); h.log('exit trace', JSON.stringify(aOut));
    check(h, 'exit: restaurant silent within 0.6 s', aOut.sceneSilentAt != null && aOut.sceneSilentAt <= 600, 'at ' + aOut.sceneSilentAt + ' ms');
    check(h, 'exit: outdoor ambience back after the restaurant is silent', aOut.worldOnAt != null && aOut.worldOnAt >= aOut.sceneSilentAt - 60 && aOut.worldOnAt <= 1300, 'at ' + aOut.worldOnAt + ' ms');
    check(h, 'exit: never both environments at once', aOut.overlapSamples === 0, aOut.overlapAt.join(','));
    check(h, 'exit: music returns', aOut.musicOnAt != null && aOut.musicOnAt <= 2600, 'at ' + aOut.musicOnAt + ' ms');
    const s5 = await base(h);
    check(h, 'exit: latest outdoor scape restored (rain), no interior beds', s5.s.env === 'world' && s5.s.profile === 'rain' && s5.s.beds.includes('rain') && !s5.s.beds.some(b => ['vent', 'sizzle', 'room'].includes(b)), s5.s.profile + ' / ' + s5.s.beds);
    check(h, 'exit: scene one-shots + voices cleared', s5.s.sceneSources === 0 && s5.s.voices === 0);
    const late = await h.ev(() => ({ cue: PODAUDIO.play('effects', 'sfx.rp.pick', { scene: true }), plank: PODAUDIO.play('effects', 'sfx.plank') }));
    check(h, 'after exit: stale scene cue blocked, map sounds allowed again', !late.cue && late.plank, JSON.stringify(late));
    await h.ev(o => PODAUDIO.setScape(o), orig); await h.wait(300);
    const s6 = await base(h);
    check(h, 'settings untouched end to end (memory + storage)', JSON.stringify(s6.settings) === JSON.stringify(b0.settings) && s6.stored === b0.stored && JSON.stringify(s6.s.gains) === JSON.stringify(b0.s.gains), s6.stored);
    h.log('SUMMARY', results.filter(r => r[1]).length + '/' + results.length + ' passed');
  }
}, {
  name: 'edge', url: B, w: 390, h: 844,
  async run(page, h) {
    await setup(page, h);
    const b0 = await base(h);
    await h.wait(1500); const L0 = await h.ev(() => PODAUDIO.levels());
    await openHub(h); await h.wait(900);
    await page.click('[data-rp="start"][data-id="mama-manu"]'); await h.waitState('awaiting', 30000); await h.wait(1500);
    const sceneRef = (await h.ev(() => __sample(1500, 50))).map(r => r[2]).sort((a, b) => a - b)[15];
    // UI-level: three exits + re-entries
    for (let i = 0; i < 3; i++) {
      await page.click('[data-rp="back"]'); await h.wait(300); await page.click('[data-rp="exit"]'); await h.wait(900);
      await page.click('[data-rp="start"][data-id="mama-manu"]'); await h.wait(900);
    }
    // engine-level stress: rapid toggles, many inside the 0.45 s fade window
    await h.ev(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); for (const ms of [60, 120, 200, 30, 300, 90, 500, 10, 250, 150]) { PODAUDIO.exitScene('rp:mama-manu'); await w(ms); PODAUDIO.enterScene('rp:mama-manu', 'restaurant'); await w(ms / 2); } });
    await h.waitState(['awaiting', 'retry'], 30000); await h.wait(6000);   // retired beds of every switch have stopped by now
    const s1 = await base(h);
    const sceneNow = (await h.ev(() => __sample(1500, 50))).map(r => r[2]).sort((a, b) => a - b)[15];
    check(h, 'repeated entry: same 3 beds, no duplicate loops', JSON.stringify(s1.s.beds.sort()) === '["room","sizzle","vent"]', s1.s.beds.join(','));
    check(h, 'repeated entry: restaurant level unchanged (no doubling)', Math.abs(sceneNow - sceneRef) < 2.5, 'median ' + sceneRef + ' → ' + sceneNow + ' dB');
    check(h, 'repeated entry: map still silent', s1.L.world < SIL && s1.L.music < SIL, JSON.stringify(s1.L));
    // hidden tab while inside
    await h.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await h.wait(600);
    const hid = await h.ev(() => ({ s: PODAUDIO.stats(), clock: PODRP.debug.state().clock.running }));
    check(h, 'hidden tab: audio suspended, scene clock stopped, still inside', hid.s.context === 'suspended' && !hid.s.running && !hid.clock && hid.s.env === 'rp:mama-manu', JSON.stringify({ ctx: hid.s.context, clock: hid.clock }));
    await h.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await h.wait(800);
    const vis = await base(h);
    check(h, 'visible again: restaurant resumes, map silent', vis.s.context === 'running' && vis.L.scene > ON && vis.L.world < SIL, JSON.stringify(vis.L));
    // mute + volume inside the scene are respected and restored
    await h.ev(() => PODAUDIO.setMuted(true)); await h.wait(500);
    const mu = await h.ev(() => PODAUDIO.stats());
    check(h, 'mute inside: silent (context suspended), still inside', mu.muted && !mu.running && mu.context === 'suspended' && mu.env === 'rp:mama-manu', JSON.stringify({ muted: mu.muted, running: mu.running, ctx: mu.context, env: mu.env }));
    await h.ev(() => PODAUDIO.setMuted(false)); await h.ev(() => PODAUDIO.setVolume('ambience', .3)); await h.wait(900);
    const vo = await base(h);
    check(h, 'volume inside: channel volume applies to the restaurant', vo.s.gains.ambience === .3 && vo.L.scene > ON);
    await h.ev(() => PODAUDIO.setVolume('ambience', .55));
    // the host closes the overlay mid-conversation (book.js afterClose → PODRP.hostClosed)
    await h.ev(() => { const o = document.querySelector('#pod-overlay'); o.innerHTML = ''; PODRP.hostClosed(); });
    await h.wait(2200);
    const hc = await base(h);
    check(h, 'host close mid-scene: back in the world, outdoor ambience restored', hc.s.env === 'world' && hc.s.profile === b0.s.profile && hc.L.world > ON && hc.L.scene < SIL, hc.s.profile + ' ' + JSON.stringify(hc.L));
    check(h, 'world level after all switches ≈ before (no duplicate outdoor beds)', Math.abs(hc.L.world - L0.world) < 4 && JSON.stringify(hc.s.beds.sort()) === JSON.stringify(b0.s.beds.slice().sort()), L0.world + ' → ' + hc.L.world + ' / ' + hc.s.beds);
    const st = await base(h);
    check(h, 'settings back to the learner values after the mute/volume test (stored = memory)', JSON.stringify(st.settings) === JSON.stringify(b0.settings) && JSON.stringify(JSON.parse(st.stored)) === JSON.stringify({ version: 1, muted: st.settings.muted, volumes: st.settings.volumes }), st.stored);
    h.log('SUMMARY', results.filter(r => r[1]).length + '/' + results.length + ' passed');
  }
}, {
  name: 'calm', url: B, w: 360, h: 640, reduced: true,
  async run(page, h) {
    await setup(page, h);
    await openHub(h); await h.wait(900);
    await page.click('[data-rp="start"][data-id="mama-manu"]'); await h.waitState('awaiting', 30000);
    await answer(h, 'a'); await h.wait(300); await answer(h, 'b'); await h.wait(300);
    const log = await h.ev(() => __log.filter(e => e.scene && e.ok).map(e => e.id));
    const s = await h.ev(() => PODAUDIO.stats());
    check(h, 'calm: only answer feedback sounds (no burst of animation cues)', log.every(id => ['sfx.rp.correct', 'sfx.answer.retry', 'sfx.achievement'].includes(id)) && log.length === 2, log.join(','));
    check(h, 'calm: environment still switches', s.env === 'rp:mama-manu' && s.profile === 'restaurant');
    h.log('SUMMARY', results.filter(r => r[1]).length + '/' + results.length + ' passed');
  }
}];
