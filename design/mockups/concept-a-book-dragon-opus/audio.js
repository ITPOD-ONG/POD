/*
 * POD Design Lab · Living Picture-Book · prototype audio adapter (procedural placeholders).
 * Disposable design experiment, not production code. Isolated module used only by concept-a-book.
 *
 * Every sound is synthesised in the browser with the Web Audio API from oscillators and generated noise.
 * There are no audio files, downloads or network requests, and no third-party or copyrighted material.
 * There is no speech synthesis: the "voice" channel is reserved for human recordings (see playVoice);
 * its Design Lab test plays a non-speech placeholder tone only.
 *
 * Compatibility with the production engine (src/media/audio-engine.ts, read-only reference):
 *   channels      music · ambience · effects · voice           (same names)
 *   settings      { muted, volumes: { music .45, ambience .55, effects .65, voice 1 } }
 *   persistence   localStorage "pod.audio-settings.v1" = { version: 1, muted, volumes } (same schema)
 *   ducking       other channels × 0.25 while the voice channel plays (same constant)
 *   gain ramps    setTargetAtTime(…, 0.08) (same transition)
 *   activation    activate() must be called synchronously inside a click / tap handler
 *   visibility    hidden page → everything pauses (context suspended, scheduler stopped)
 *   play()        play(channel, assetId) with asset ids such as "sfx.answer.correct"
 *   ambience      soundscape(ctx).profile reports the production ambientProfile id
 *                 (day_<season> | night | rain | snow | shelter)
 * The production engine streams one cleared asset per channel; this prototype layers procedural
 * beds and sparse one-shots instead. Mapping notes live in ART_BIBLE.md §10.
 *
 * Environments (Phase 5 roleplay): the engine is either in the outdoor world or inside one interior
 * scene, never both. enterScene(id, interior) fades the outdoor ambience, the music and any map
 * one-shots to silence (ENV_OUT), stops them, and only then fades the interior's own ambience in
 * (ENV_IN). exitScene(id) does the reverse and restores the latest outdoor scape. Map one-shots are
 * blocked inside a scene, scene cues ({ scene: true }) outside it. Mute and channel volumes are never
 * touched by a switch: only the environment faders move.
 */
(function () {
  'use strict';

  const CHANNELS = ['music', 'ambience', 'effects', 'voice'];
  const DEFAULT_SETTINGS = Object.freeze({ muted: false, volumes: Object.freeze({ music: 0.45, ambience: 0.55, effects: 0.65, voice: 1 }) });
  const SETTINGS_KEY = 'pod.audio-settings.v1';
  const OPTIN_KEY = 'pod.design-lab.audio-optin.v1';      // prototype only: remembers "I turned sound on"
  const DUCK_GAIN = 0.25, RAMP = 0.08, TICK = 0.25;
  const isVol = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
  const storage = () => { try { return window.localStorage; } catch (e) { return null; } };

  function loadSettings() {
    try {
      const raw = storage() && storage().getItem(SETTINGS_KEY);
      if (!raw) return clone(DEFAULT_SETTINGS);
      const d = JSON.parse(raw);
      if (!d || d.version !== 1) return clone(DEFAULT_SETTINGS);
      const volumes = Object.assign({}, DEFAULT_SETTINGS.volumes);
      CHANNELS.forEach(c => { if (d.volumes && isVol(d.volumes[c])) volumes[c] = d.volumes[c]; });
      return { muted: d.muted === true, volumes };
    } catch (e) { return clone(DEFAULT_SETTINGS); }
  }
  function clone(s) { return { muted: s.muted, volumes: Object.assign({}, s.volumes) }; }

  /* ================================================================ soundscape resolver (pure)
   * Context → which ambience beds play (0..1 intensity), which sparse events occur (events per second),
   * a fog muffle and the music mood. Same inputs, same answer. Only contextually appropriate sounds. */
  function soundscape(c) {
    const phase = c.phase || 'day', season = c.season || 'summer', wx = c.condition || 'sunny', region = c.region || 'village';
    const L = { wind: 0, cold: 0, rain: 0, water: 0, murmur: 0, fire: 0 };
    const E = { birds: 0, rooster: 0, crickets: 0, owl: 0, bells: 0, thunder: 0, leaves: 0, drips: 0, taps: 0, crackle: 0 };
    if (phase === 'dawn') Object.assign(E, { birds: .55, rooster: .035 }), Object.assign(L, { water: .5, murmur: .25 });
    if (phase === 'day') Object.assign(E, { birds: .35, taps: .05, bells: .006 }), Object.assign(L, { water: .6, murmur: .55 });
    if (phase === 'dusk') Object.assign(E, { birds: .06, crickets: .5, bells: .02 }), Object.assign(L, { wind: .3, water: .4, murmur: .2 });
    if (phase === 'night') Object.assign(E, { owl: .025, crickets: .7 }), Object.assign(L, { wind: .25, water: .3 });
    // Season.
    if (season === 'spring') E.birds *= 1.3;
    if (season === 'autumn') { E.leaves = .12; E.crickets *= .25; }
    if (season === 'winter') { E.birds *= .25; E.crickets = 0; E.rooster *= .5; L.murmur *= .5; L.cold = Math.max(L.wind, .45); L.wind = 0; }
    if (season === 'summer' && phase === 'night') E.crickets = 1.1;
    if (season === 'spring' && phase === 'night') E.crickets *= .4;
    // Region.
    if (region === 'river') { L.water = Math.min(1, L.water * 1.8 + .2); L.murmur *= .4; }
    if (region === 'fields') { E.birds *= 1.25; L.murmur *= .45; E.taps = 0; }
    if (region === 'town') { L.murmur = Math.min(1, L.murmur * 1.4); E.bells *= 2.5; }
    if (region === 'camp') { L.fire = .7; E.crackle = .9; L.murmur = 0; }
    else if (phase === 'night' || phase === 'dusk') L.fire = region === 'town' ? .12 : 0;   // the camp above the town
    // Weather overrides (applied last).
    let muffle = false, profile = phase === 'night' ? 'night' : `day_${season}`;
    if (wx === 'rain') { L.rain = .7; E.drips = .8; E.birds *= .1; E.crickets = 0; E.rooster = 0; E.owl = 0; E.taps = 0; L.murmur *= .35; profile = 'rain'; }
    if (wx === 'storm') {
      L.rain = .9; L.wind = .7; L.cold = 0; E.thunder = .035; E.drips = .6;
      Object.assign(E, { birds: 0, rooster: 0, crickets: 0, owl: 0, bells: 0, leaves: 0, taps: 0 }); L.murmur = 0; L.fire = 0; profile = 'shelter';
    }
    if (wx === 'snow') { L.cold = Math.max(L.cold, .35); L.wind = 0; Object.keys(E).forEach(k => { E[k] *= .3; }); E.crickets = 0; L.murmur *= .4; L.water *= .5; muffle = true; profile = 'snow'; }
    if (wx === 'wind') { L.wind = Math.max(L.wind, season === 'winter' ? 0 : .7); L.cold = season === 'winter' ? .75 : L.cold; E.leaves = (E.leaves || .05) * 2.5; E.birds *= .5; }
    if (wx === 'fog') { muffle = true; E.birds *= .4; L.murmur *= .5; E.taps *= .3; }
    return { profile, phase, season, condition: wx, region, layers: L, events: E, muffle, mood: phase === 'night' || phase === 'dusk' ? 'night' : 'day' };
  }

  /* ================================================================ interiors (Phase 5 roleplay scenes)
   * Same shape as soundscape(): looping beds (0..1) and sparse events (per second). An interior has no music and is
   * never muffled by the outdoor weather. The restaurant stays quieter than the outdoor day ambience: a soft extractor
   * hood, the grill's fine crackle, a warm room tone, and now and then a plate, cutlery, the back kitchen. */
  const INTERIORS = {
    restaurant: { profile: 'restaurant', region: 'interior', muffle: false, mood: null,
      layers: { vent: 1, sizzle: 1, room: 1 },
      events: { clink: .05, cutlery: .03, kitchen: .035, chop: .016, pop: .28 } }
  };

  /* ================================================================ engine */
  function createEngine() {
    let ctx = null, master = null, ambIn = null, muffleF = null, noise = null, brown = null, dust = null, timer = null;
    let settings = loadSettings(), activated = false, visible = !document.hidden, voiceN = 0, scape = null, chord = 0, chordAt = 0;
    const bus = {}, layers = new Map(), listeners = new Set(), lastPlay = {};
    let live = 0, cine = null;
    // environments: 'world' or the id of the active interior scene. worldScape is the latest outdoor scape (kept up to
    // date while inside), scape the one that is playing. Nothing new starts before quietUntil (ctx time) after a switch.
    let envId = 'world', worldScape = null, quietUntil = 0, group = null, meters = null;
    let sceneIn = null, musicIn = null, worldFx = null, sceneFx = null;
    const musicSrcs = new Set(), voices = new Set();

    /* ---- low-level helpers: every source decrements the live count and disconnects its chain when it ends ---- */
    function own(chain, bag) {
      const src = chain[0];
      live++;
      src.onended = () => { live--; if (bag) bag.delete(src); chain.forEach(n => { try { n.disconnect(); } catch (e) { /* already gone */ } }); };
      if (bag) bag.add(src);
      return src;
    }
    function out(dest, pan) {
      if (pan == null || !ctx.createStereoPanner) return [dest, []];
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(dest); return [p, [p]];
    }
    function env(g, t, a, peak, d) {
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    }
    /** Oscillator voice with an attack/decay envelope, an optional pitch glide and an optional low-pass filter. */
    function tone(dest, o, bag) {
      const t = o.t != null ? o.t : ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain(), [d0, extra] = out(dest, o.pan);
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.detune) osc.detune.value = o.detune;
      if (o.glide) o.glide.forEach(([f, at]) => osc.frequency.exponentialRampToValueAtTime(f, t + at));
      else if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a || .005) + (o.d || .3) * .8);
      if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + (o.a || .005) + (o.d || .3) + .1); own([l, lg]); }
      let last = osc; const chain = [osc, g, ...extra];
      if (o.lp || o.bp) { const f = ctx.createBiquadFilter(); f.type = o.bp ? 'bandpass' : 'lowpass'; f.frequency.value = o.bp || o.lp; f.Q.value = o.q || (o.bp ? 4 : .7); osc.connect(f); last = f; chain.push(f); }
      last.connect(g); g.connect(d0); env(g, t, o.a || .005, o.peak || .1, o.d || .3);
      osc.start(t); osc.stop(t + (o.a || .005) + (o.d || .3) + .05);
      return own(chain, bag);
    }
    /** Filtered noise burst (knocks, steps, rustles, rain drops, thunder); f2 sweeps the filter over the burst. */
    function hit(dest, o, bag) {
      const t = o.t != null ? o.t : ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), [d0, extra] = out(dest, o.pan);
      s.buffer = o.brown ? brown : noise; s.playbackRate.value = o.rate || 1;
      f.type = o.ft || 'bandpass'; f.frequency.value = o.f || 1000; f.Q.value = o.q || 1;
      if (o.f2) { f.frequency.setValueAtTime(o.f || 1000, t); f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a || .002) + (o.d || .08)); }
      s.connect(f); f.connect(g); g.connect(d0); env(g, t, o.a || .002, o.peak || .1, o.d || .08);
      s.start(t, Math.random() * (s.buffer.duration - 1.5)); s.stop(t + (o.a || .002) + (o.d || .08) + .05);
      return own([s, f, g, ...extra], bag);
    }
    function makeNoise(seconds, kind) {
      const n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
        else if (kind === 'dust') d[i] = Math.random() < .03 ? w * Math.random() * Math.random() : 0;   // sparse crackle impulses (frying)
        else d[i] = w * .5;
      }
      // Cross-fade the loop point so looping beds never click.
      const x = Math.floor(ctx.sampleRate * .05);
      for (let i = 0; i < x; i++) { const k = i / x; d[n - x + i] = d[n - x + i] * (1 - k) + d[i] * k; }
      return b;
    }

    /* ---- graph: source → channel gain → master (gentle compressor as a safety limiter) → speakers ---- */
    function build() {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3;
      master = ctx.createGain(); master.gain.value = 1; master.connect(comp); comp.connect(ctx.destination);
      CHANNELS.forEach(c => { const g = ctx.createGain(); g.gain.value = 0; g.connect(master); bus[c] = g; });
      muffleF = ctx.createBiquadFilter(); muffleF.type = 'lowpass'; muffleF.frequency.value = 18000; muffleF.connect(bus.ambience);
      ambIn = ctx.createGain(); ambIn.connect(muffleF);                 // outdoor ambience in; its gain is the world's environment fader
      sceneIn = ctx.createGain(); sceneIn.connect(bus.ambience);        // interior ambience in (never weather-muffled)
      musicIn = ctx.createGain(); musicIn.connect(bus.music);           // outdoor music fader (interiors have no music)
      worldFx = ctx.createGain(); worldFx.connect(bus.effects);         // map / world one-shots
      sceneFx = ctx.createGain(); sceneFx.connect(bus.effects);         // interior one-shots (each run's cancellable group feeds in here)
      noise = makeNoise(4, 'white'); brown = makeNoise(6, 'brown');
    }

    /* ---- mixing (same rule as production: mute → 0; voice playing → others × 0.25) ---- */
    function mix() {
      if (!ctx) return;
      const duck = voiceN > 0 && settings.volumes.voice > 0, now = ctx.currentTime;
      CHANNELS.forEach(c => {
        const v = settings.muted ? 0 : settings.volumes[c] * (duck && c !== 'voice' ? DUCK_GAIN : 1), p = bus[c].gain;
        if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now); else p.cancelScheduledValues(now);
        p.setTargetAtTime(v, now, RAMP);
      });
      syncRunning();
    }
    const running = () => !!ctx && activated && visible && !settings.muted;
    let suspendT = 0;
    function syncRunning() {
      clearTimeout(suspendT);
      if (running()) {
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
        if (!timer) timer = setInterval(tick, TICK * 1000);
      } else {
        clearInterval(timer); timer = null;
        // Let the mute ramp finish, then suspend so nothing keeps processing in the background.
        if (ctx && ctx.state === 'running') suspendT = setTimeout(() => { if (!running() && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 250);
      }
    }
    function emit() { listeners.forEach(l => { try { l(); } catch (e) { /* listener errors never break audio */ } }); }
    function save() {
      try { const s = storage(); if (s) s.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, muted: settings.muted, volumes: settings.volumes })); } catch (e) { /* private mode */ }
      mix(); emit();
    }

    /* ---- ambience beds (looping, cross-faded) ---- */
    const BED_LEVEL = { wind: .5, cold: .32, rain: .42, water: .2, murmur: .16, fire: .28, vent: .08, sizzle: .185, room: .053 };
    const INTERIOR_BEDS = new Set(['vent', 'sizzle', 'room']);
    /** A looping bed, silent until its gain is ramped; `at` (ctx time) delays its start (environment switches). */
    function bed(kind, at = 0) {
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(INTERIOR_BEDS.has(kind) ? sceneIn : ambIn);
      const s = ctx.createBufferSource(); s.loop = true; const srcs = [s], parts = [g];
      const filt = (type, f, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q || .7; parts.push(n); return n; };
      const lfo = (rate, depth, param) => { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(param); srcs.push(l); parts.push(lg); };
      let chainEnd;
      if (kind === 'wind' || kind === 'cold') {
        s.buffer = kind === 'wind' ? brown : noise;
        const f = kind === 'wind' ? filt('lowpass', 520, .8) : filt('bandpass', 1300, 1.1);
        lfo(kind === 'wind' ? .07 : .09, kind === 'wind' ? 320 : 520, f.frequency);
        const amp = ctx.createGain(); amp.gain.value = .75; parts.push(amp); lfo(.045, .25, amp.gain);
        s.connect(f); f.connect(amp); chainEnd = amp;
      } else if (kind === 'rain') {
        s.buffer = noise; const hp = filt('highpass', 1100), lp = filt('lowpass', 7000); s.connect(hp); hp.connect(lp); chainEnd = lp;
      } else if (kind === 'water') {
        s.buffer = noise; const a = filt('bandpass', 480, 1.4), b = filt('bandpass', 1250, 2.2), sum = ctx.createGain(); parts.push(sum);
        lfo(.31, 160, a.frequency); lfo(.23, 300, b.frequency); s.connect(a); s.connect(b); a.connect(sum); b.connect(sum); sum.gain.value = .8; chainEnd = sum;
      } else if (kind === 'murmur') {
        s.buffer = brown; const f = filt('bandpass', 380, .9); lfo(.17, 90, f.frequency); s.connect(f); chainEnd = f;
      } else if (kind === 'fire') { // a low, soft roar under the crackles
        s.buffer = brown; const f = filt('lowpass', 190, .7); s.connect(f); chainEnd = f;
      } else if (kind === 'vent') { // restaurant: the extractor hood, a soft, steady, airy whoosh
        s.buffer = noise; const hp = filt('highpass', 110), lp = filt('lowpass', 760, .4); lfo(.05, 90, lp.frequency);
        s.connect(hp); hp.connect(lp); chainEnd = lp;
      } else if (kind === 'sizzle') { // restaurant: the grill, a dense fine crackle with a little frying hiss, slowly breathing
        s.buffer = dust || (dust = makeNoise(3, 'dust'));
        const hp = filt('highpass', 2400, .6), lp = filt('lowpass', 9000, .5), amp = ctx.createGain(); amp.gain.value = .8; parts.push(amp);
        const h = ctx.createBufferSource(); h.buffer = noise; h.loop = true; srcs.push(h);
        const hh = filt('highpass', 4800, .5), hg = ctx.createGain(); hg.gain.value = .05; parts.push(hg);
        lfo(.13, .22, amp.gain); lfo(.31, .1, amp.gain);
        s.connect(hp); hp.connect(lp); lp.connect(amp); h.connect(hh); hh.connect(hg); hg.connect(amp); chainEnd = amp;
      } else { // room: restaurant, a warm, barely-there room tone with a slow life in it
        s.buffer = brown; const f = filt('bandpass', 320, .6), amp = ctx.createGain(); amp.gain.value = .8; parts.push(amp);
        lfo(.09, 70, f.frequency); lfo(.06, .2, amp.gain);
        s.connect(f); f.connect(amp); chainEnd = amp;
      }
      chainEnd.connect(g);
      srcs.forEach(x => { x.start(at, x.buffer ? Math.random() * 2.5 : 0); live++; x.onended = () => { live--; }; });
      return { g, srcs, parts, level: 0 };
    }
    /** Fade a bed out and stop it: slowly for profile changes, or by stopAt (ctx time) during an environment switch. */
    function retire(kind, L, stopAt) {
      const t = ctx.currentTime;
      hold(L.g.gain, t); L.g.gain.setTargetAtTime(0.0001, t, stopAt == null ? .9 : .1);
      const end = stopAt == null ? t + 4.5 : Math.max(t, stopAt);
      L.srcs.forEach(x => { try { x.stop(end); } catch (e) { /* stopped */ } });
      setTimeout(() => L.parts.forEach(n => { try { n.disconnect(); } catch (e) { /* gone */ } }), (end - t) * 1000 + 300);
      layers.delete(kind);
    }
    function hold(p, t) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); } }
    /** sw: an environment switch is in progress: every running bed stops as the old environment falls silent and the
     *  new beds start at quietUntil with a short fade-in. Otherwise beds cross-fade slowly (weather, time of day). */
    function applyScape(next, sw) {
      scape = next;
      if (!ctx) return;
      const now = ctx.currentTime, t = Math.max(now, quietUntil), lv = (next && next.layers) || {};
      if (sw) layers.forEach((L, k) => retire(k, L, t - .01));
      Object.keys(BED_LEVEL).forEach(kind => {
        const target = (lv[kind] || 0) * BED_LEVEL[kind], L = layers.get(kind);
        if (target > 0.001) {
          const l = L || bed(kind, t); layers.set(kind, l); l.level = target;
          l.g.gain.cancelScheduledValues(t);
          if (sw) { l.g.gain.setValueAtTime(0.0001, t); l.g.gain.linearRampToValueAtTime(target, t + ENV_IN); }
          else l.g.gain.setTargetAtTime(target, t, L ? 1.2 : 1.6);   // smooth profile transitions
        } else if (L) retire(kind, L);
      });
      const mf = next && next.muffle ? 1500 : 18000;
      if (sw) { muffleF.frequency.cancelScheduledValues(now); muffleF.frequency.setValueAtTime(mf, t); }
      else muffleF.frequency.setTargetAtTime(mf, t, 1);
    }

    /* ---- environments: the outdoor world or one interior scene, never both ----
     * The environment being left (beds, sparse events already scheduled, music, one-shots in flight) fades to silence
     * within ENV_OUT and stops; only then does the next one fade in over ENV_IN. Channel volumes and mute stay as set. */
    const ENV_OUT = .45, ENV_IN = .6;
    function switchEnv(next, fromWorld, toWorld) {
      const t = ctx.currentTime, t1 = t + ENV_OUT;
      quietUntil = t1;
      const leave = fromWorld ? ambIn : sceneIn, enter = toWorld ? ambIn : sceneIn;
      hold(leave.gain, t); leave.gain.setTargetAtTime(0, t, ENV_OUT / 4.5); leave.gain.setValueAtTime(0, t1);
      enter.gain.cancelScheduledValues(t1); enter.gain.setValueAtTime(1, t1);   // a fade-out still running on it completes first
      if (fromWorld && !toWorld) {
        hold(musicIn.gain, t); musicIn.gain.setTargetAtTime(0, t, ENV_OUT / 4.5); musicIn.gain.setValueAtTime(0, t1);
        musicSrcs.forEach(s => { try { s.stop(t1); } catch (e) { /* ended */ } });
        hold(worldFx.gain, t); worldFx.gain.setTargetAtTime(0, t, .06);   // map one-shots still ringing
      } else if (!fromWorld && toWorld) {
        musicIn.gain.cancelScheduledValues(t1); musicIn.gain.setValueAtTime(0, t1); musicIn.gain.linearRampToValueAtTime(1, t1 + ENV_IN);
        chordAt = 0;   // one fresh chord when the music returns (the old pads were stopped on the way in)
        hold(worldFx.gain, t); worldFx.gain.setTargetAtTime(1, t, .03);
      }
      applyScape(next, true);
    }
    /** Each scene run gets its own one-shot group, so a replay or an exit cancels everything still pending. */
    function newGroup() { cutGroup(); group = { fx: ctx.createGain(), srcs: new Set() }; group.fx.connect(sceneFx); }
    function cutGroup() {
      voices.forEach(v => { if (v.scene) v.stop(); });   // a scene's recorded lines never outlive it
      if (!group) return;
      const g = group, t = ctx.currentTime; group = null;
      hold(g.fx.gain, t); g.fx.gain.linearRampToValueAtTime(0, t + .06);
      g.srcs.forEach(s => { try { s.stop(t + .07); } catch (e) { /* ended */ } });   // scheduled but not yet started: never plays
      setTimeout(() => { try { g.fx.disconnect(); } catch (e) { /* gone */ } }, 250);
    }

    /* ---- sparse procedural events ---- */
    const A = () => ambIn, rnd = (a, b) => a + Math.random() * (b - a), pan = () => rnd(-.75, .75);
    const EVENTS = {
      birds(t) { const p = pan(), f = rnd(2500, 4200), n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) tone(A(), { t: t + i * rnd(.08, .13), f: f * rnd(.9, 1.1), f2: f * rnd(.75, 1.35), d: rnd(.05, .09), peak: .035, pan: p }); },
      rooster(t) { // placeholder: a stylised call, deliberately distant and soft
        tone(A(), { t, type: 'sawtooth', f: 480, glide: [[560, .12], [540, .24], [700, .42], [720, .7], [470, 1.25]], a: .04, d: 1.2, peak: .022, bp: 1150, q: 3, pan: pan() }); },
      crickets(t) { const p = pan(), f = rnd(4300, 4900);
        for (let i = 0; i < 3; i++) tone(A(), { t: t + i * .055, f, d: .025, a: .004, peak: .012, pan: p }); },
      owl(t) { const p = rnd(-.5, .5), o = { f: 370, f2: 330, d: .42, a: .06, peak: .045, lp: 900, pan: p };
        tone(A(), Object.assign({ t }, o)); tone(A(), Object.assign({}, o, { t: t + .75, d: .2 })); tone(A(), Object.assign({}, o, { t: t + 1.05, d: .32 })); },
      bells(t) { const base = 392, p = rnd(-.4, .4);
        for (let k = 0; k < 2; k++) [1, 2, 2.4, 3, 4.2].forEach((m, i) => tone(A(), { t: t + k * 1.7, f: base * m, a: .004, d: 3.2 - i * .4, peak: .012 / (i + 1), lp: 2600, pan: p })); },
      thunder(t) { hit(A(), { t, brown: true, ft: 'lowpass', f: 140, q: .5, a: .7, d: 3.6, peak: .32, pan: rnd(-.6, .6) }); },
      leaves(t) { hit(A(), { t, ft: 'bandpass', f: rnd(2600, 4200), q: .6, a: .12, d: .5, peak: .028, pan: pan() }); },
      drips(t) { tone(A(), { t, f: rnd(900, 1500), f2: rnd(1700, 2600), d: .035, a: .002, peak: .025, pan: pan() }); },
      taps(t) { const p = pan(), f = rnd(700, 950); for (let i = 0; i < 3; i++) hit(A(), { t: t + i * .36, f, q: 7, d: .05, peak: .045, pan: p }); },
      crackle(t) { const p = rnd(-.3, .3); for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) hit(A(), { t: t + rnd(0, .2), ft: 'highpass', f: 2200, q: .7, d: rnd(.008, .03), peak: .06, pan: p }); },
      // Restaurant (interior): the dining room is to the left of the counter, the kitchen and the grill to the right.
      clink(t) { // a plate or glass set down somewhere in the room: a soft knock under a few short, inharmonic partials
        const p = rnd(-.8, .2), f = rnd(1900, 2900), k = rnd(.6, 1);
        hit(R(), { t, f: rnd(500, 800), q: 1.2, d: .03, peak: .05 * k, pan: p });
        [[1, .011], [1.58, .007], [2.37, .004]].forEach(([m, pk]) => tone(R(), { t, f: f * m, a: .002, d: rnd(.12, .28) / m, peak: pk * k, pan: p, lp: 7000 }));
      },
      cutlery(t) { const p = rnd(-.7, .3); for (let i = 0, n = 2 + Math.floor(Math.random() * 3), at = 0; i < n; i++, at += rnd(.05, .12)) { const f = rnd(3200, 5200);
        tone(R(), { t: t + at, f, a: .001, d: rnd(.04, .09), peak: .0085, pan: p }); tone(R(), { t: t + at, f: f * 1.47, a: .001, d: .04, peak: .0042, pan: p }); } },
      kitchen(t) { // the back kitchen: a pan shifted on the hob, or a lid and a drawer
        const p = rnd(.2, .8);
        if (Math.random() < .5) { hit(R(), { t, f: rnd(250, 420), q: 2.5, d: .12, peak: .25, pan: p }); tone(R(), { t, f: rnd(110, 160), d: .1, peak: .03, lp: 400, pan: p }); }
        else { hit(R(), { t, f: rnd(1200, 1800), q: 3, d: .05, peak: .15, pan: p }); hit(R(), { t: t + rnd(.08, .16), f: rnd(900, 1300), q: 3, d: .06, peak: .125, pan: p }); }
      },
      chop(t) { // someone prepping out of sight in the back: a short run of soft knife strokes on a board
        const p = rnd(.45, .85), gap = rnd(.17, .24);
        for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) { const at = t + i * gap + rnd(-.015, .015);
          hit(R(), { t: at, f: rnd(340, 420), q: 3, d: .05, peak: .22, pan: p }); hit(R(), { t: at, f: rnd(2400, 3000), q: 2, d: .012, peak: .06, pan: p }); }
      },
      pop(t) { hit(R(), { t, ft: 'highpass', f: rnd(1800, 3000), q: .7, d: rnd(.006, .02), peak: rnd(.03, .07), pan: rnd(.25, .6) }); }   // a fat droplet on the grill
    };
    function R() { return sceneIn; }
    /* ---- generative music bed (placeholder): slow pad chords + sparse pentatonic plucks ---- */
    const CHORDS = { day: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]], night: [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 196, 261.6], [196, 246.9, 293.7]] };
    const SCALE = { day: [523.3, 587.3, 659.3, 784, 880], night: [440, 523.3, 587.3, 659.3, 784] };
    function musicTick(t) {
      const mood = scape ? scape.mood : 'day', period = mood === 'night' ? 12 : 8;
      if (t >= chordAt) {
        chordAt = t + period; chord = (chord + 1) % 4;
        CHORDS[mood][chord].forEach((f, i) => tone(musicIn, { t: t + i * .05, type: 'triangle', f: f * (mood === 'night' ? .5 : 1), a: 2.2, d: period + 1.5, peak: .018, lp: 900, detune: i * 3 }, musicSrcs));
      }
      if (Math.random() < (mood === 'night' ? .12 : .22) * TICK * 4) {
        const sc = SCALE[mood], f = sc[Math.floor(Math.random() * sc.length)];
        tone(musicIn, { t: t + rnd(0, TICK), type: 'triangle', f, a: .006, d: 1.4, peak: .022, lp: 2600, pan: rnd(-.3, .3) }, musicSrcs);
      }
    }
    function tick() {
      if (!running() || !scape) return;
      const t = ctx.currentTime + .05;
      if (t < quietUntil) return;   // an environment switch is still fading: nothing new starts until it has completed
      Object.keys(EVENTS).forEach(k => { const r = scape.events[k] || 0; if (r > 0 && Math.random() < r * TICK) EVENTS[k](t + Math.random() * TICK); });
      if (envId === 'world' && scape.mood && settings.volumes.music > 0) musicTick(t);
    }

    /* ---- one-shot catalogue (asset ids follow the production play(channel, assetId) shape) ---- */
    const SFX = {
      'sfx.ui.tap': (d, t, b) => tone(d, { t, f: 1250, f2: 1050, d: .04, a: .002, peak: .035 }, b),
      'sfx.step': (d, t, b, o) => (o && o.wood
        ? [hit(d, { t, f: 620, q: 5, d: .07, peak: .07 }, b), tone(d, { t, f: 150, d: .06, peak: .05 }, b)]
        : hit(d, { t, f: rnd(180, 260), q: .8, d: .06, peak: .09, rate: rnd(.9, 1.1) }, b)),
      'sfx.discovery': (d, t, b) => [784, 988, 1175, 1568].map((f, i) => tone(d, { t: t + i * .075, f, d: .55, a: .004, peak: .05 }, b)).concat(hit(d, { t: t + .25, ft: 'highpass', f: 6000, d: .5, a: .1, peak: .02 }, b)),
      'sfx.answer.correct': (d, t, b) => [659.3, 880].map((f, i) => tone(d, { t: t + i * .11, type: 'triangle', f, d: .3, peak: .08, lp: 3200 }, b)),
      // Gentle, encouraging: a soft rising pair (never a buzzer).
      'sfx.answer.retry': (d, t, b) => [523.3, 587.3].map((f, i) => tone(d, { t: t + i * .13, f, d: .25, peak: .045, lp: 1800 }, b)),
      'sfx.answer.reveal': (d, t, b) => [440, 554.4].map((f, i) => tone(d, { t: t + i * .16, f, d: .4, peak: .04, lp: 1600 }, b)),
      'sfx.xp': (d, t, b) => [0, 1, 2, 3, 4].map(i => tone(d, { t: t + i * .06, f: 1200 + i * 140, d: .045, peak: .03 }, b)),
      'sfx.achievement': (d, t, b) => [523.3, 659.3, 784, 1046.5].map((f, i) => tone(d, { t: t + i * .1, type: 'triangle', f, d: i === 3 ? .9 : .25, peak: .07, lp: 3500 }, b))
        .concat([523.3, 659.3, 784].map(f => tone(d, { t: t + .4, f, d: 1.1, a: .02, peak: .025 }, b))),
      'sfx.plank': (d, t, b) => [hit(d, { t, f: 420, q: 8, d: .14, peak: .28 }, b), tone(d, { t, f: 140, f2: 90, d: .14, peak: .12 }, b)],
      'sfx.region.unlock': (d, t, b) => [261.6, 392, 587.3, 659.3].map((f, i) => tone(d, { t: t + i * .04, f, a: .35, d: 1.6, peak: .03 }, b)).concat(tone(d, { t: t + .5, f: 1568, d: .9, peak: .03 }, b)),
      'sfx.bridge.complete': (d, t, b) => SFX['sfx.plank'](d, t, b).concat(SFX['sfx.achievement'](d, t + .25, b)),
      'sfx.react': (d, t, b) => tone(d, { t, f: 620, f2: 940, d: .07, peak: .045 }, b),
      // Cinematic cues.
      'cine.swell': (d, t, b) => [196, 246.9, 293.7, 392].map((f, i) => tone(d, { t: t + i * .3, type: 'triangle', f, a: 5.6, d: 3.4, peak: .03, lp: 1400, detune: i * 4 }, b)),
      'cine.air': (d, t, b) => hit(d, { t, ft: 'bandpass', f: 900, q: .5, a: 1.4, d: 1.8, peak: .05 }, b),
      'cine.reveal': (d, t, b) => SFX['sfx.achievement'](d, t, b).concat([392, 523.3, 659.3, 784].map((f, i) => tone(d, { t: t + .55 + i * .02, type: 'triangle', f, a: .3, d: 2.4, peak: .025, lp: 2400 }, b))),

      /* Interior scene cues (Phase 5 roleplay, restaurant). Each one belongs to an on-screen action. */
      'sfx.rp.door.open': (d, t, b) => [hit(d, { t, f: 2100, q: 6, d: .025, peak: .4 }, b),                               // latch
        tone(d, { t: t + .05, type: 'sawtooth', f: 200, glide: [[250, .16], [225, .3]], a: .05, d: .3, peak: .02, bp: 1000, q: 5 }, b)]   // a short, soft hinge
        .concat(shopBell(d, t + .06, b, 5, 1)),
      'sfx.rp.door.close': (d, t, b) => [hit(d, { t, brown: true, ft: 'lowpass', f: 170, q: .7, a: .004, d: .16, peak: .25 }, b), hit(d, { t: t + .025, f: 1900, q: 7, d: .02, peak: .45 }, b)]
        .concat(shopBell(d, t + .02, b, 3, .45)),
      'sfx.rp.step': (d, t, b) => [hit(d, { t, f: rnd(1600, 2200), q: 2, d: .016, peak: .13 }, b), hit(d, { t: t + .008, ft: 'lowpass', f: rnd(380, 520), q: .8, d: .05, peak: .38 }, b)],   // shoe on the tiled floor
      'sfx.rp.pad': (d, t, b) => hit(d, { t, brown: true, ft: 'lowpass', f: rnd(330, 420), q: .6, a: .006, d: .08, peak: .15 }, b),   // Podi's soft, padded feet
      'sfx.rp.pick': (d, t, b) => [hit(d, { t, f: rnd(2400, 3200), q: 1, a: .006, d: .05, peak: .12 }, b), tone(d, { t, f: rnd(500, 560), f2: 760, a: .003, d: .06, peak: .03, lp: 2000 }, b)],
      'sfx.rp.place': (d, t, b) => [hit(d, { t, ft: 'lowpass', f: rnd(500, 700), q: .9, d: .06, peak: .44 }, b), tone(d, { t, f: rnd(300, 340), f2: 230, a: .002, d: .07, peak: .038, lp: 1200 }, b)],
      'sfx.rp.veg': (d, t, b) => [hit(d, { t, ft: 'highpass', f: 2600, q: .7, a: .01, d: .09, peak: .07 }, b), hit(d, { t: t + .01, ft: 'lowpass', f: 600, q: .9, d: .05, peak: .18 }, b)],   // a pinch of crisp vegetables lands
      'sfx.rp.squeeze': (d, t, b) => [hit(d, { t, f: 600, f2: 1400, q: 2.5, a: .03, d: .34, peak: .57 }, b),          // the squeeze bottle: a wet squelch …
        tone(d, { t, type: 'triangle', f: 140, glide: [[200, .12], [160, .3]], a: .02, d: .32, peak: .063, lp: 500, vib: [15, 12] }, b)]
        .concat([.08, .17, .27].map(at => tone(d, { t: t + at + rnd(0, .03), f: rnd(420, 640), f2: rnd(700, 900), a: .003, d: .035, peak: .038, lp: 1800 }, b))),   // … with little bubbles
      'sfx.rp.pfft': (d, t, b) => hit(d, { t, f: 1800, f2: 900, q: .8, a: .01, d: .12, peak: .09 }, b),          // the bottle draws air as the stream stops
      'sfx.rp.wrap': (d, t, b) => [hit(d, { t, f: 2600, f2: 3600, q: .5, a: .06, d: .34, peak: .1 }, b)]        // paper rolled around the wrap: rustle + crinkles
        .concat([...Array(6 + Math.floor(Math.random() * 4))].map(() => hit(d, { t: t + rnd(0, .4), ft: 'highpass', f: rnd(2500, 5000), q: .8, d: rnd(.008, .025), peak: rnd(.07, .15) }, b))),
      'sfx.rp.bag': (d, t, b) => [hit(d, { t, f: 1500, f2: 2400, q: .6, a: .03, d: .22, peak: .1 }, b)]
        .concat([...Array(4)].map(() => hit(d, { t: t + rnd(0, .2), ft: 'highpass', f: rnd(1800, 3200), q: .8, d: rnd(.01, .03), peak: rnd(.07, .12) }, b))),
      'sfx.rp.plate': (d, t, b) => { const f = rnd(1380, 1480); return [hit(d, { t, ft: 'lowpass', f: 380, q: .8, d: .05, peak: .2 }, b)]
        .concat([[1, .017], [1.52, .01], [2.31, .006], [3.7, .0035]].map(([m, pk]) => tone(d, { t, f: f * m, a: .001, d: .25 / Math.sqrt(m), peak: pk }, b))); },
      'sfx.rp.cutlery': (d, t, b) => [0, rnd(.05, .09)].map((at, i) => { const f = rnd(3300, 4600);
        return [tone(d, { t: t + at, f, a: .001, d: .14, peak: .026 / (i + 1) }, b), tone(d, { t: t + at, f: f * 1.48, a: .001, d: .08, peak: .014 / (i + 1) }, b)]; }),
      'sfx.rp.tray': (d, t, b) => [hit(d, { t, f: rnd(620, 740), q: 4, d: .09, peak: .85 }, b), hit(d, { t: t + .045, f: rnd(700, 820), q: 4, d: .06, peak: .42 }, b),
        tone(d, { t, f: 170, f2: 130, d: .08, peak: .05, lp: 500 }, b)],                                                // the hollow double knock of a plastic tray
      'sfx.rp.slide': (d, t, b) => hit(d, { t, f: 1000, f2: 1700, q: .7, a: .1, d: .34, peak: .12 }, b),              // the tray slides over the counter
      'sfx.rp.key': (d, t, b) => [hit(d, { t, f: 2400, q: 5, d: .015, peak: .38 }, b), tone(d, { t: t + .03, type: 'square', f: 2093, a: .002, d: .07, peak: .018, lp: 3500 }, b)],   // register key + display beep
      'sfx.rp.terminal': (d, t, b) => [hit(d, { t, f: 2600, q: 5, d: .012, peak: .6 }, b)]                       // the amount keyed in: ready for the card
        .concat([.05, .17].map(at => tone(d, { t: t + at, type: 'square', f: 1568, a: .002, d: .06, peak: .03, lp: 4000 }, b))),
      'sfx.rp.card': (d, t, b) => hit(d, { t, f: 2200, f2: 3400, q: .9, a: .02, d: .09, peak: .15 }, b),            // the card slips out of the pocket
      'sfx.rp.paid': (d, t, b) => [tone(d, { t, f: 1318.5, a: .004, d: .1, peak: .028 }, b), tone(d, { t: t + .11, f: 1760, a: .004, d: .38, peak: .031 }, b),
        tone(d, { t: t + .11, f: 2637, a: .004, d: .18, peak: .006 }, b)],                                                // contactless payment approved
      'sfx.rp.dock': (d, t, b) => [hit(d, { t, f: 1500, q: 4, d: .025, peak: .7 }, b), hit(d, { t: t + .04, f: 900, q: 3, d: .04, peak: .6 }, b)],   // the terminal clicks back into its cradle
      'sfx.rp.handover': (d, t, b) => [hit(d, { t, f: 900, f2: 1500, q: .6, a: .06, d: .26, peak: .12 }, b)]
        .concat([523.3, 659.3, 784].map((f, i) => tone(d, { t: t + .08 + i * .09, type: 'triangle', f, d: .32, peak: .04, lp: 2400 }, b))),
      'sfx.rp.cheer': (d, t, b) => [0, 1, 2, 3, 4, 5].map(i => tone(d, { t: t + i * .055, f: 1318.5 * Math.pow(1.1225, i), a: .003, d: .16, peak: .034, pan: i % 2 ? .25 : -.25 }, b)),
      // the app's own "correct" pair (a learned signal everywhere in POD) with a faint counter-bell shimmer on top
      'sfx.rp.correct': (d, t, b) => SFX['sfx.answer.correct'](d, t, b)
        .concat(tone(d, { t: t + .11, f: 1975.5, a: .002, d: .8, peak: .012 }, b), tone(d, { t: t + .11, f: 1975.5 * 2.76, a: .002, d: .25, peak: .003 }, b)),
      // humorous reactions to a wrong answer: playful, never a buzzer
      'sfx.rp.boing': (d, t, b) => { const k = rnd(.92, 1.08); return tone(d, { t, f: 170 * k, glide: [[420 * k, .05], [250 * k, .18], [320 * k, .32]], a: .004, d: .45, peak: .075, lp: 1500, vib: [12, 28] }, b); },
      'sfx.rp.droop': (d, t, b) => tone(d, { t, f: 880, glide: [[392, .45]], a: .02, d: .5, peak: .03, lp: 2200, vib: [6, 7] }, b),     // slide whistle down
      'sfx.rp.whoa': (d, t, b) => tone(d, { t, f: 392, glide: [[1046.5, .28]], a: .02, d: .34, peak: .05, lp: 2600, vib: [7, 6] }, b),   // slide whistle up: "wait!"
      'sfx.rp.hmm': (d, t, b) => [392, 523.3].map((f, i) => tone(d, { t: t + i * .15, type: 'triangle', f, f2: f * 1.05, d: .15, peak: .05, lp: 1500 }, b)),
      'sfx.rp.sizzle': (d, t, b) => [hit(d, { t, ft: 'highpass', f: 3200, q: .5, a: .08, d: .7, peak: .08 }, b)]   // the grill flares up
        .concat([...Array(7)].map(() => hit(d, { t: t + rnd(0, .6), ft: 'highpass', f: rnd(2000, 3500), q: .7, d: rnd(.005, .015), peak: rnd(.08, .16) }, b)))
    };
    /** A small brass shop bell on its spring: a few strikes alternating between two pitches, quickly dying away. */
    function shopBell(d, t, b, n, k) {
      const outs = [];
      for (let i = 0, at = 0; i < n; i++, at += rnd(.065, .1)) {
        const f = (i % 2 ? 3136 : 2637) * rnd(.996, 1.004), pk = .026 * k * Math.pow(.7, i);
        outs.push(tone(d, { t: t + at, f, a: .002, d: .7, peak: pk }, b), tone(d, { t: t + at, f: f * 2.41, a: .002, d: .25, peak: pk * .3 }, b));
      }
      return outs;
    }
    const NEUTRAL = new Set(['sfx.ui.tap']);                                                     // interface feedback: plays in every environment
    const GAP = { 'sfx.ui.tap': 90, 'sfx.step': 150, 'sfx.rp.step': 100, 'sfx.rp.pad': 100 };   // ms: no machine-gun repeats

    /* ---- public API ---- */
    const api = {
      CHANNELS,
      get active() { return activated; },
      get optedIn() { try { return !!storage() && storage().getItem(OPTIN_KEY) === '1'; } catch (e) { return false; } },
      /** Must run synchronously inside a user gesture (click / tap / key). Resolves to true when sound is on. */
      activate() {
        if (!visible) return Promise.resolve(false);
        try {
          if (!ctx) build();
          const p = ctx.resume();
          activated = true;
          try { const s = storage(); if (s) s.setItem(OPTIN_KEY, '1'); } catch (e) { /* ignore */ }
          mix(); if (scape) applyScape(scape); emit();
          return Promise.resolve(p).then(() => true, () => false);
        } catch (e) { return Promise.resolve(false); }
      },
      /** Turn sound off for this prototype entirely (keeps volumes) and forget the opt-in. */
      deactivate() {
        activated = false; try { const s = storage(); if (s) s.removeItem(OPTIN_KEY); } catch (e) { /* ignore */ }
        mix(); emit();
      },
      getSettings: () => clone(settings),
      setMuted(m) { if (!!m !== settings.muted) { settings = Object.assign(clone(settings), { muted: !!m }); save(); } },
      setVolume(c, v) { if (CHANNELS.includes(c) && isVol(v) && v !== settings.volumes[c]) { const n = clone(settings); n.volumes[c] = v; settings = n; save(); } },
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      setVisible(v) { if (v !== visible) { visible = v; if (ctx) mix(); } },
      /** Set the outdoor soundscape (see soundscape()). Beds cross-fade over a few seconds. Inside an interior scene the
       *  scape is only remembered, and restored when the scene is left. */
      setScape(next) {
        if (!next) return;
        if (envId !== 'world') { worldScape = next; return; }
        const same = scape && JSON.stringify(next) === JSON.stringify(scape);
        worldScape = next;
        if (!same) applyScape(next);
      },
      /** The outdoor scape (what the map's audio panel describes), also while an interior is playing. */
      get scape() { return envId === 'world' ? scape : worldScape; },
      get env() { return envId; },
      /**
       * Interior scene (Phase 5 roleplay): the outdoor world (ambience, music, map one-shots) fades out and stops, then
       * the interior's own ambience fades in. Entering the scene that is already active keeps its ambience running;
       * { restart: true } (a replay) only cancels the previous run's pending one-shots. Mute and volumes are untouched.
       */
      enterScene(id, interior, o = {}) {
        const next = INTERIORS[interior]; if (!id || !next) return false;
        if (envId === id) { if (o.restart && ctx) newGroup(); return true; }
        const fromWorld = envId === 'world';
        envId = id;
        if (!ctx) { scape = next; return true; }   // not activated yet: activate() starts the interior directly
        switchEnv(next, fromWorld, false);
        newGroup();
        return true;
      },
      /** Leave the interior: its sounds (pending ones included) fade out and stop, the latest outdoor scape and the music return. */
      exitScene(id) {
        if (envId === 'world' || (id && id !== envId)) return false;
        envId = 'world';
        if (!ctx) { scape = worldScape; return true; }
        cutGroup(); switchEnv(worldScape, false, true);
        return true;
      },
      /** play(channel, assetId): procedural one-shots. Returns false when inactive, muted, unknown or out of place:
       *  scene cues ({ scene: true }) play only inside their scene, map / world sounds only outside it. */
      play(channel, id, o = {}) {
        if (!running() || !CHANNELS.includes(channel) || !SFX[id] || settings.volumes[channel] === 0) return false;
        const scene = !!o.scene, neutral = NEUTRAL.has(id);
        if (!neutral && scene !== (envId !== 'world')) return false;
        const now = performance.now(), gap = GAP[id] || 0;
        if (gap && !o.at) { if (now - (lastPlay[id] || 0) < gap) return false; lastPlay[id] = now; }
        if (scene && !group) newGroup();
        const inCine = !scene && o.cine && cine;
        const dest = scene ? (channel === 'effects' ? group.fx : bus[channel])
          : inCine ? (channel === 'music' ? cine.music : cine.fx)
          : neutral ? bus[channel] : channel === 'effects' ? worldFx : channel === 'music' ? musicIn : bus[channel];
        SFX[id](dest, ctx.currentTime + (o.at || 0) + .01, scene ? group.srcs : inCine ? cine.srcs : null, o);
        return true;
      },
      /** Cinematic audio group: everything scheduled with { cine: true } can be cut at once. */
      cineStart() {
        api.cineStop('failed', true);
        if (!ctx) return false;
        cine = { music: ctx.createGain(), fx: ctx.createGain(), srcs: new Set(), outcome: null };
        cine.music.connect(musicIn); cine.fx.connect(worldFx);   // a world cinematic belongs to the outdoor environment
        return true;
      },
      /** outcome: 'finished' | 'skipped' | 'failed' (same values as the production cinematic contract). */
      cineStop(outcome, quiet) {
        if (!cine) return;
        const c = cine, t = ctx.currentTime; cine = null; c.outcome = outcome;
        [c.music, c.fx].forEach(g => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .03); });
        c.srcs.forEach(s => { try { s.stop(t + .04); } catch (e) { /* not started or already stopped */ } });
        setTimeout(() => { try { c.music.disconnect(); c.fx.disconnect(); } catch (e) { /* gone */ } }, 120);
        if (!quiet) api.lastCine = outcome;
      },
      lastCine: null,
      /**
       * Educational voice: human recordings only (same-origin URLs, as in production). Ducks the other
       * channels while it plays. No speech is ever synthesised.
       */
      playVoice(src, o = {}) {
        if (!running()) return Promise.resolve(false);
        if (o.scene && envId === 'world') return Promise.resolve(false);   // a scene's line after the scene was left: stale
        let url; try { url = new URL(src, location.href); } catch (e) { return Promise.resolve(false); }
        if (url.origin !== location.origin) return Promise.resolve(false);
        const el = new Audio(); el.preload = 'auto'; const node = ctx.createMediaElementSource(el); node.connect(bus.voice);
        const v = { scene: !!o.scene };
        const done = () => { if (!voices.delete(v)) return; voiceN = Math.max(0, voiceN - 1); node.disconnect(); el.removeAttribute('src'); mix(); };
        v.stop = () => { try { el.pause(); } catch (e) { /* not playing */ } done(); };
        el.addEventListener('ended', done, { once: true }); el.addEventListener('error', done, { once: true });
        voices.add(v); el.src = url.href; voiceN++; mix();
        return el.play().then(() => true, () => { done(); return false; });
      },
      /** Design Lab only: a soft non-speech placeholder on the voice channel that shows the ducking. */
      voiceTest(seconds = 2.6) {
        if (!running() || voiceN > 0) return false;
        voiceN++; mix();
        const t = ctx.currentTime + .05;
        [[220, 0], [247, .7], [262, 1.4]].forEach(([f, at]) => tone(bus.voice, { t: t + at, f, a: .08, d: .55, peak: .07, lp: 700, vib: [5, 3] }));
        setTimeout(() => { voiceN = Math.max(0, voiceN - 1); mix(); }, seconds * 1000);
        return true;
      },
      get voiceActive() { return voiceN > 0; },
      /** Diagnostics for automated checks (no audio is analysed, only the graph state). */
      stats() {
        const fv = n => +n.gain.value.toFixed(3);
        return { context: ctx ? ctx.state : 'none', activated, visible, muted: settings.muted, running: running(), ducked: voiceN > 0,
          profile: scape ? scape.profile : null, beds: [...layers.keys()], liveSources: live, cine: !!cine, lastCine: api.lastCine,
          gains: ctx ? Object.fromEntries(CHANNELS.map(c => [c, +bus[c].gain.value.toFixed(3)])) : null,
          env: envId, worldProfile: worldScape ? worldScape.profile : null, switching: !!ctx && ctx.currentTime < quietUntil,
          sceneSources: group ? group.srcs.size : 0, musicSources: musicSrcs.size, voices: voices.size,
          faders: ctx ? { world: fv(ambIn), scene: fv(sceneIn), music: fv(musicIn), worldFx: fv(worldFx) } : null };
      },
      /** Diagnostics: short-term RMS level (dBFS, before the channel volumes) of each environment path. The analysers
       *  are created on the first call only (automated checks); -120 means silence. */
      levels() {
        if (!ctx) return null;
        if (!meters) {
          const tap = n => { const a = ctx.createAnalyser(); a.fftSize = 2048; n.connect(a); return a; };
          meters = { world: tap(muffleF), scene: tap(sceneIn), music: tap(musicIn), worldFx: tap(worldFx), sceneFx: tap(sceneFx), voice: tap(bus.voice) };
        }
        const buf = new Float32Array(2048), outL = {};
        Object.keys(meters).forEach(k => {
          meters[k].getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
          const r = Math.sqrt(s / buf.length); outL[k] = r > 1e-6 ? +(20 * Math.log10(r)).toFixed(1) : -120;
        });
        return outL;
      },
      dispose() {
        clearInterval(timer); timer = null; api.cineStop('failed', true);
        if (ctx) cutGroup(); voices.forEach(v => v.stop()); envId = 'world';
        layers.forEach((L, k) => retire(k, L));
        if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
        ctx = null; activated = false; listeners.clear();
      }
    };
    document.addEventListener('visibilitychange', () => api.setVisible(!document.hidden));
    window.addEventListener('pagehide', () => api.setVisible(false));
    window.addEventListener('pageshow', () => api.setVisible(!document.hidden));
    return api;
  }

  window.PODAUDIO = Object.assign(createEngine(), { soundscape, DEFAULT_SETTINGS, SETTINGS_KEY });
})();
