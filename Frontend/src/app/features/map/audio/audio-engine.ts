import {
  AUDIO_CHANNELS,
  AUDIO_OPTIN_KEY,
  AUDIO_SETTINGS_KEY,
  cloneSettings,
  isAudioChannel,
  isVolume,
  parseAudioSettings,
  serializeAudioSettings,
  type AudioChannel,
  type AudioSettings,
  type Soundscape,
} from '../../../core/domain/map/audio';

/*
 * The map's audio engine (the prototype's engines/audio.js, ported as it was). Every sound is synthesised in the
 * browser with the Web Audio API from oscillators and generated noise: there are no audio files, downloads or network
 * requests, and no speech synthesis (the voice channel is reserved for human recordings; its Design Lab test plays a
 * non-speech tone).
 *
 * The same rules as the production engine: channels music · ambience · effects · voice; settings saved under
 * pod.audio-settings.v1; the other channels × 0.25 while the voice plays; gain changes ramp over 0.08 s; activate() only
 * inside a click, tap or key handler; a hidden page is silent; play(channel, assetId).
 *
 * The engine is either in the outdoor world or inside one interior scene (the roleplay, slice 10), never both:
 * enterScene() fades the outdoor ambience, the music and the map one-shots to silence, stops them, and only then fades
 * the interior in; exitScene() does the reverse. Map one-shots are blocked inside a scene, scene cues outside it.
 * Mute and channel volumes are never touched by a switch: only the environment faders move.
 *
 * The order of every node created and every random number drawn is the prototype's, so the same calls give the same
 * sound (checked call for call against the prototype during the port, D-037).
 */

export type CinematicOutcome = 'finished' | 'skipped' | 'failed';

/** Options of play(): a scene cue, part of the cinematic's group, a delay in seconds, and the step's wood. */
export type PlayOptions = Readonly<{
  scene?: boolean;
  cine?: boolean;
  at?: number;
  wood?: boolean;
}>;

/** A soundscape the engine plays: the outdoor one, or an interior's. */
type Scape = Readonly<{
  profile: string;
  layers: Readonly<Partial<Record<string, number>>>;
  events: Readonly<Partial<Record<string, number>>>;
  muffle: boolean;
  mood: 'day' | 'night' | null;
}>;

/** The graph state for automated checks (no audio is analysed). */
export type AudioStats = Readonly<{
  context: string;
  activated: boolean;
  visible: boolean;
  muted: boolean;
  running: boolean;
  ducked: boolean;
  profile: string | null;
  beds: string[];
  liveSources: number;
  cine: boolean;
  lastCine: CinematicOutcome | null;
  gains: Record<AudioChannel, number> | null;
  env: string;
  worldProfile: string | null;
  switching: boolean;
  sceneSources: number;
  musicSources: number;
  voices: number;
  faders: { world: number; scene: number; music: number; worldFx: number } | null;
}>;

export type AudioEngine = {
  readonly CHANNELS: readonly AudioChannel[];
  /** Sound is on (activate() succeeded and deactivate() was not called). */
  readonly active: boolean;
  /** The learner turned sound on before. */
  readonly optedIn: boolean;
  activate(): Promise<boolean>;
  deactivate(): void;
  getSettings(): AudioSettings;
  setMuted(muted: boolean): void;
  setVolume(channel: string, volume: number): void;
  subscribe(listener: () => void): () => boolean;
  setVisible(visible: boolean): void;
  setScape(next: Soundscape | null | undefined): void;
  /** The outdoor soundscape, also while an interior plays (what the settings sheet describes). */
  readonly scape: Soundscape | null;
  readonly env: string;
  enterScene(id: string, interior: string, options?: Readonly<{ restart?: boolean }>): boolean;
  exitScene(id?: string): boolean;
  play(channel: AudioChannel, assetId: string, options?: PlayOptions): boolean;
  cineStart(): boolean;
  cineStop(outcome: CinematicOutcome, quiet?: boolean): void;
  lastCine: CinematicOutcome | null;
  playVoice(src: string, options?: Readonly<{ scene?: boolean }>): Promise<boolean>;
  /** Stops the recordings playing outside a scene (a chapter's pronunciation), e.g. when their page closes. */
  stopVoice(): void;
  voiceTest(seconds?: number): boolean;
  readonly voiceActive: boolean;
  stats(): AudioStats;
  levels(): Record<'world' | 'scene' | 'music' | 'worldFx' | 'sceneFx' | 'voice', number> | null;
  dispose(): void;
};

const DUCK_GAIN = 0.25,
  RAMP = 0.08,
  TICK = 0.25;

type Bag = Set<AudioScheduledSourceNode>;
type ToneOptions = Readonly<{
  t?: number;
  type?: OscillatorType;
  f: number;
  f2?: number;
  glide?: readonly (readonly [number, number])[];
  a?: number;
  d?: number;
  peak?: number;
  lp?: number;
  bp?: number;
  q?: number;
  detune?: number;
  vib?: readonly [number, number];
  pan?: number;
}>;
type HitOptions = Readonly<{
  t?: number;
  brown?: boolean;
  rate?: number;
  ft?: BiquadFilterType;
  f?: number;
  f2?: number;
  q?: number;
  a?: number;
  d?: number;
  peak?: number;
  pan?: number;
}>;
type Bed = {
  g: GainNode;
  srcs: (AudioBufferSourceNode | OscillatorNode)[];
  parts: AudioNode[];
  level: number;
};
type Graph = Readonly<{
  ctx: AudioContext;
  master: GainNode;
  bus: Readonly<Record<AudioChannel, GainNode>>;
  muffleF: BiquadFilterNode;
  ambIn: GainNode;
  sceneIn: GainNode;
  musicIn: GainNode;
  worldFx: GainNode;
  sceneFx: GainNode;
  noise: AudioBuffer;
  brown: AudioBuffer;
}>;
type Voice = { scene: boolean; stop: () => void };
type Sfx = (d: AudioNode, t: number, b: Bag | null, o: PlayOptions) => unknown;

/* Interiors (the roleplay scenes): the same shape as a soundscape. An interior has no music and is never muffled by
 * the outdoor weather. The restaurant stays quieter than the outdoor day ambience: a soft extractor hood, the grill's
 * fine crackle, a warm room tone, and now and then a plate, cutlery, the back kitchen. */
const INTERIORS: Readonly<Record<string, Scape>> = {
  restaurant: {
    profile: 'restaurant',
    muffle: false,
    mood: null,
    layers: { vent: 1, sizzle: 1, room: 1 },
    events: { clink: 0.05, cutlery: 0.03, kitchen: 0.035, chop: 0.016, pop: 0.28 },
  },
};

/** The window members the engine uses that the DOM types do not declare on Window. */
type AudioWindow = Window &
  Readonly<{
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
    Audio: typeof Audio;
  }>;

/** The engine of one page. `win` is the page's window. */
export function createAudioEngine(win: Window): AudioEngine {
  const doc = win.document;
  const storage = (): Storage | null => {
    try {
      return win.localStorage;
    } catch {
      return null;
    }
  };
  const loadSettings = (): AudioSettings => {
    try {
      return parseAudioSettings(storage()?.getItem(AUDIO_SETTINGS_KEY) ?? null);
    } catch {
      return parseAudioSettings(null);
    }
  };

  let G: Graph | null = null,
    dust: AudioBuffer | null = null,
    timer: ReturnType<typeof setInterval> | null = null;
  let settings = loadSettings(),
    activated = false,
    visible = !doc.hidden,
    voiceN = 0,
    scape: Scape | null = null,
    chord = 0,
    chordAt = 0;
  const layers = new Map<string, Bed>(),
    listeners = new Set<() => void>(),
    lastPlay: Record<string, number> = {};
  let live = 0,
    cine: { music: GainNode; fx: GainNode; srcs: Bag; outcome: CinematicOutcome | null } | null =
      null;
  // Environments: 'world' or the id of the active interior scene. worldScape is the latest outdoor scape (kept up to
  // date while inside), scape the one that is playing. Nothing new starts before quietUntil (ctx time) after a switch.
  let envId = 'world',
    worldScape: Soundscape | null = null,
    quietUntil = 0,
    group: { fx: GainNode; srcs: Bag } | null = null,
    meters: Record<
      'world' | 'scene' | 'music' | 'worldFx' | 'sceneFx' | 'voice',
      AnalyserNode
    > | null = null;
  const musicSrcs: Bag = new Set(),
    voices = new Set<Voice>();

  const graph = (): Graph => {
    if (!G) throw new Error('audio graph not built');
    return G;
  };

  /* ---- low-level helpers: every source decrements the live count and disconnects its chain when it ends ---- */
  function own(chain: readonly AudioNode[], bag?: Bag | null): AudioScheduledSourceNode {
    const src = chain[0] as AudioScheduledSourceNode;
    live++;
    src.onended = () => {
      live--;
      if (bag) bag.delete(src);
      for (const n of chain) {
        try {
          n.disconnect();
        } catch {
          /* already gone */
        }
      }
    };
    if (bag) bag.add(src);
    return src;
  }
  function out(dest: AudioNode, pan: number | undefined): [AudioNode, AudioNode[]] {
    const { ctx } = graph();
    if (pan == null || !('createStereoPanner' in ctx)) return [dest, []];
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(dest);
    return [p, [p]];
  }
  function env(g: GainNode, t: number, a: number, peak: number, d: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  /** Oscillator voice with an attack/decay envelope, an optional pitch glide and an optional low-pass filter. */
  function tone(dest: AudioNode, o: ToneOptions, bag?: Bag | null): AudioScheduledSourceNode {
    const { ctx } = graph();
    const t = o.t ?? ctx.currentTime,
      osc = ctx.createOscillator(),
      g = ctx.createGain(),
      [d0, extra] = out(dest, o.pan);
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.detune) osc.detune.value = o.detune;
    if (o.glide)
      for (const [f, at] of o.glide) osc.frequency.exponentialRampToValueAtTime(f, t + at);
    else if (o.f2)
      osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a ?? 0.005) + (o.d ?? 0.3) * 0.8);
    if (o.vib) {
      const l = ctx.createOscillator(),
        lg = ctx.createGain();
      l.frequency.value = o.vib[0];
      lg.gain.value = o.vib[1];
      l.connect(lg);
      lg.connect(osc.frequency);
      l.start(t);
      l.stop(t + (o.a ?? 0.005) + (o.d ?? 0.3) + 0.1);
      own([l, lg]);
    }
    let last: AudioNode = osc;
    const chain: AudioNode[] = [osc, g, ...extra];
    if (o.lp || o.bp) {
      const f = ctx.createBiquadFilter();
      f.type = o.bp ? 'bandpass' : 'lowpass';
      f.frequency.value = o.bp ?? o.lp ?? 0;
      f.Q.value = o.q ?? (o.bp ? 4 : 0.7);
      osc.connect(f);
      last = f;
      chain.push(f);
    }
    last.connect(g);
    g.connect(d0);
    env(g, t, o.a ?? 0.005, o.peak ?? 0.1, o.d ?? 0.3);
    osc.start(t);
    osc.stop(t + (o.a ?? 0.005) + (o.d ?? 0.3) + 0.05);
    return own(chain, bag);
  }
  /** Filtered noise burst (knocks, steps, rustles, rain drops, thunder); f2 sweeps the filter over the burst. */
  function hit(dest: AudioNode, o: HitOptions, bag?: Bag | null): AudioScheduledSourceNode {
    const { ctx, noise, brown } = graph();
    const t = o.t ?? ctx.currentTime,
      s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      [d0, extra] = out(dest, o.pan);
    const buffer = o.brown ? brown : noise;
    s.buffer = buffer;
    s.playbackRate.value = o.rate ?? 1;
    f.type = o.ft ?? 'bandpass';
    f.frequency.value = o.f ?? 1000;
    f.Q.value = o.q ?? 1;
    if (o.f2) {
      f.frequency.setValueAtTime(o.f ?? 1000, t);
      f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a ?? 0.002) + (o.d ?? 0.08));
    }
    s.connect(f);
    f.connect(g);
    g.connect(d0);
    env(g, t, o.a ?? 0.002, o.peak ?? 0.1, o.d ?? 0.08);
    s.start(t, Math.random() * (buffer.duration - 1.5));
    s.stop(t + (o.a ?? 0.002) + (o.d ?? 0.08) + 0.05);
    return own([s, f, g, ...extra], bag);
  }
  function makeNoise(
    ctx: AudioContext,
    seconds: number,
    kind: 'white' | 'brown' | 'dust',
  ): AudioBuffer {
    const n = Math.floor(ctx.sampleRate * seconds),
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else if (kind === 'dust')
        d[i] = Math.random() < 0.03 ? w * Math.random() * Math.random() : 0; // sparse crackle impulses (frying)
      else d[i] = w * 0.5;
    }
    // Cross-fade the loop point so looping beds never click.
    const x = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < x; i++) {
      const k = i / x;
      d[n - x + i] = (d[n - x + i] ?? 0) * (1 - k) + (d[i] ?? 0) * k;
    }
    return b;
  }

  /* ---- graph: source → channel gain → master (gentle compressor as a safety limiter) → speakers ---- */
  function build(): Graph {
    const w = win as AudioWindow;
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) throw new Error('no Web Audio');
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.3;
    const master = ctx.createGain();
    master.gain.value = 1;
    master.connect(comp);
    comp.connect(ctx.destination);
    const bus = {} as Record<AudioChannel, GainNode>;
    for (const c of AUDIO_CHANNELS) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      bus[c] = g;
    }
    const muffleF = ctx.createBiquadFilter();
    muffleF.type = 'lowpass';
    muffleF.frequency.value = 18000;
    muffleF.connect(bus.ambience);
    const ambIn = ctx.createGain(); // outdoor ambience in; its gain is the world's environment fader
    ambIn.connect(muffleF);
    const sceneIn = ctx.createGain(); // interior ambience in (never weather-muffled)
    sceneIn.connect(bus.ambience);
    const musicIn = ctx.createGain(); // outdoor music fader (interiors have no music)
    musicIn.connect(bus.music);
    const worldFx = ctx.createGain(); // map / world one-shots
    worldFx.connect(bus.effects);
    const sceneFx = ctx.createGain(); // interior one-shots (each run's cancellable group feeds in here)
    sceneFx.connect(bus.effects);
    const noise = makeNoise(ctx, 4, 'white'),
      brown = makeNoise(ctx, 6, 'brown');
    return { ctx, master, bus, muffleF, ambIn, sceneIn, musicIn, worldFx, sceneFx, noise, brown };
  }

  /* ---- mixing (same rule as production: mute → 0; voice playing → others × 0.25) ---- */
  function mix(): void {
    if (!G) return;
    const duck = voiceN > 0 && settings.volumes.voice > 0,
      now = G.ctx.currentTime;
    for (const c of AUDIO_CHANNELS) {
      const v = settings.muted ? 0 : settings.volumes[c] * (duck && c !== 'voice' ? DUCK_GAIN : 1),
        p = G.bus[c].gain;
      if ('cancelAndHoldAtTime' in p) p.cancelAndHoldAtTime(now);
      else (p as AudioParam).cancelScheduledValues(now);
      p.setTargetAtTime(v, now, RAMP);
    }
    syncRunning();
  }
  const running = (): boolean => !!G && activated && visible && !settings.muted;
  let suspendT: ReturnType<typeof setTimeout> | undefined;
  function syncRunning(): void {
    clearTimeout(suspendT);
    if (!G) return;
    const { ctx } = G;
    if (running()) {
      if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
      timer ??= setInterval(tick, TICK * 1000);
    } else {
      if (timer) clearInterval(timer);
      timer = null;
      // Let the mute ramp finish, then suspend so nothing keeps processing in the background.
      if (ctx.state === 'running')
        suspendT = setTimeout(() => {
          if (!running() && ctx.state === 'running') ctx.suspend().catch(() => undefined);
        }, 250);
    }
  }
  function emit(): void {
    for (const l of listeners) {
      try {
        l();
      } catch {
        /* listener errors never break audio */
      }
    }
  }
  function save(): void {
    try {
      storage()?.setItem(AUDIO_SETTINGS_KEY, serializeAudioSettings(settings));
    } catch {
      /* private mode */
    }
    mix();
    emit();
  }

  /* ---- ambience beds (looping, cross-faded) ---- */
  const BED_LEVEL: Readonly<Record<string, number>> = {
    wind: 0.5,
    cold: 0.32,
    rain: 0.42,
    water: 0.2,
    murmur: 0.16,
    fire: 0.28,
    vent: 0.08,
    sizzle: 0.185,
    room: 0.053,
  };
  const INTERIOR_BEDS = new Set(['vent', 'sizzle', 'room']);
  /** A looping bed, silent until its gain is ramped; `at` (ctx time) delays its start (environment switches). */
  function bed(kind: string, at = 0): Bed {
    const { ctx, noise, brown, sceneIn, ambIn } = graph();
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(INTERIOR_BEDS.has(kind) ? sceneIn : ambIn);
    const s = ctx.createBufferSource();
    s.loop = true;
    const srcs: (AudioBufferSourceNode | OscillatorNode)[] = [s],
      parts: AudioNode[] = [g];
    const filt = (type: BiquadFilterType, f: number, q?: number): BiquadFilterNode => {
      const n = ctx.createBiquadFilter();
      n.type = type;
      n.frequency.value = f;
      n.Q.value = q ?? 0.7;
      parts.push(n);
      return n;
    };
    const lfo = (rate: number, depth: number, param: AudioParam): void => {
      const l = ctx.createOscillator(),
        lg = ctx.createGain();
      l.frequency.value = rate;
      lg.gain.value = depth;
      l.connect(lg);
      lg.connect(param);
      srcs.push(l);
      parts.push(lg);
    };
    let chainEnd: AudioNode;
    if (kind === 'wind' || kind === 'cold') {
      s.buffer = kind === 'wind' ? brown : noise;
      const f = kind === 'wind' ? filt('lowpass', 520, 0.8) : filt('bandpass', 1300, 1.1);
      lfo(kind === 'wind' ? 0.07 : 0.09, kind === 'wind' ? 320 : 520, f.frequency);
      const amp = ctx.createGain();
      amp.gain.value = 0.75;
      parts.push(amp);
      lfo(0.045, 0.25, amp.gain);
      s.connect(f);
      f.connect(amp);
      chainEnd = amp;
    } else if (kind === 'rain') {
      s.buffer = noise;
      const hp = filt('highpass', 1100),
        lp = filt('lowpass', 7000);
      s.connect(hp);
      hp.connect(lp);
      chainEnd = lp;
    } else if (kind === 'water') {
      s.buffer = noise;
      const a = filt('bandpass', 480, 1.4),
        b = filt('bandpass', 1250, 2.2),
        sum = ctx.createGain();
      parts.push(sum);
      lfo(0.31, 160, a.frequency);
      lfo(0.23, 300, b.frequency);
      s.connect(a);
      s.connect(b);
      a.connect(sum);
      b.connect(sum);
      sum.gain.value = 0.8;
      chainEnd = sum;
    } else if (kind === 'murmur') {
      s.buffer = brown;
      const f = filt('bandpass', 380, 0.9);
      lfo(0.17, 90, f.frequency);
      s.connect(f);
      chainEnd = f;
    } else if (kind === 'fire') {
      // a low, soft roar under the crackles
      s.buffer = brown;
      const f = filt('lowpass', 190, 0.7);
      s.connect(f);
      chainEnd = f;
    } else if (kind === 'vent') {
      // restaurant: the extractor hood, a soft, steady, airy whoosh
      s.buffer = noise;
      const hp = filt('highpass', 110),
        lp = filt('lowpass', 760, 0.4);
      lfo(0.05, 90, lp.frequency);
      s.connect(hp);
      hp.connect(lp);
      chainEnd = lp;
    } else if (kind === 'sizzle') {
      // restaurant: the grill, a dense fine crackle with a little frying hiss, slowly breathing
      s.buffer = dust ?? (dust = makeNoise(ctx, 3, 'dust'));
      const hp = filt('highpass', 2400, 0.6),
        lp = filt('lowpass', 9000, 0.5),
        amp = ctx.createGain();
      amp.gain.value = 0.8;
      parts.push(amp);
      const h = ctx.createBufferSource();
      h.buffer = noise;
      h.loop = true;
      srcs.push(h);
      const hh = filt('highpass', 4800, 0.5),
        hg = ctx.createGain();
      hg.gain.value = 0.05;
      parts.push(hg);
      lfo(0.13, 0.22, amp.gain);
      lfo(0.31, 0.1, amp.gain);
      s.connect(hp);
      hp.connect(lp);
      lp.connect(amp);
      h.connect(hh);
      hh.connect(hg);
      hg.connect(amp);
      chainEnd = amp;
    } else {
      // room: restaurant, a warm, barely-there room tone with a slow life in it
      s.buffer = brown;
      const f = filt('bandpass', 320, 0.6),
        amp = ctx.createGain();
      amp.gain.value = 0.8;
      parts.push(amp);
      lfo(0.09, 70, f.frequency);
      lfo(0.06, 0.2, amp.gain);
      s.connect(f);
      f.connect(amp);
      chainEnd = amp;
    }
    chainEnd.connect(g);
    for (const x of srcs) {
      if ('buffer' in x) x.start(at, x.buffer ? Math.random() * 2.5 : 0);
      else x.start(at);
      live++;
      x.onended = () => {
        live--;
      };
    }
    return { g, srcs, parts, level: 0 };
  }
  /** Fade a bed out and stop it: slowly for profile changes, or by stopAt (ctx time) during an environment switch. */
  function retire(kind: string, L: Bed, stopAt?: number): void {
    const { ctx } = graph();
    const t = ctx.currentTime;
    hold(L.g.gain, t);
    L.g.gain.setTargetAtTime(0.0001, t, stopAt == null ? 0.9 : 0.1);
    const end = stopAt == null ? t + 4.5 : Math.max(t, stopAt);
    for (const x of L.srcs) {
      try {
        x.stop(end);
      } catch {
        /* stopped */
      }
    }
    setTimeout(
      () => {
        for (const n of L.parts) {
          try {
            n.disconnect();
          } catch {
            /* gone */
          }
        }
      },
      (end - t) * 1000 + 300,
    );
    layers.delete(kind);
  }
  function hold(p: AudioParam, t: number): void {
    if ('cancelAndHoldAtTime' in p) p.cancelAndHoldAtTime(t);
    else {
      (p as AudioParam).cancelScheduledValues(t);
      (p as AudioParam).setValueAtTime((p as AudioParam).value, t);
    }
  }
  /** sw: an environment switch is in progress: every running bed stops as the old environment falls silent and the
   *  new beds start at quietUntil with a short fade-in. Otherwise beds cross-fade slowly (weather, time of day). */
  function applyScape(next: Scape | null, sw?: boolean): void {
    scape = next;
    if (!G) return;
    const { ctx, muffleF } = G;
    const now = ctx.currentTime,
      t = Math.max(now, quietUntil),
      lv = next?.layers ?? {};
    if (sw)
      layers.forEach((L, k) => {
        retire(k, L, t - 0.01);
      });
    for (const kind of Object.keys(BED_LEVEL)) {
      const target = (lv[kind] ?? 0) * (BED_LEVEL[kind] ?? 0),
        L = layers.get(kind);
      if (target > 0.001) {
        const l = L ?? bed(kind, t);
        layers.set(kind, l);
        l.level = target;
        l.g.gain.cancelScheduledValues(t);
        if (sw) {
          l.g.gain.setValueAtTime(0.0001, t);
          l.g.gain.linearRampToValueAtTime(target, t + ENV_IN);
        } else l.g.gain.setTargetAtTime(target, t, L ? 1.2 : 1.6); // smooth profile transitions
      } else if (L) retire(kind, L);
    }
    const mf = next?.muffle ? 1500 : 18000;
    if (sw) {
      muffleF.frequency.cancelScheduledValues(now);
      muffleF.frequency.setValueAtTime(mf, t);
    } else muffleF.frequency.setTargetAtTime(mf, t, 1);
  }

  /* ---- environments: the outdoor world or one interior scene, never both ----
   * The environment being left (beds, sparse events already scheduled, music, one-shots in flight) fades to silence
   * within ENV_OUT and stops; only then does the next one fade in over ENV_IN. Channel volumes and mute stay as set. */
  const ENV_OUT = 0.45,
    ENV_IN = 0.6;
  function switchEnv(next: Scape | null, fromWorld: boolean, toWorld: boolean): void {
    const { ctx, ambIn, sceneIn, musicIn, worldFx } = graph();
    const t = ctx.currentTime,
      t1 = t + ENV_OUT;
    quietUntil = t1;
    const leave = fromWorld ? ambIn : sceneIn,
      enter = toWorld ? ambIn : sceneIn;
    hold(leave.gain, t);
    leave.gain.setTargetAtTime(0, t, ENV_OUT / 4.5);
    leave.gain.setValueAtTime(0, t1);
    enter.gain.cancelScheduledValues(t1);
    enter.gain.setValueAtTime(1, t1); // a fade-out still running on it completes first
    if (fromWorld && !toWorld) {
      hold(musicIn.gain, t);
      musicIn.gain.setTargetAtTime(0, t, ENV_OUT / 4.5);
      musicIn.gain.setValueAtTime(0, t1);
      for (const s of musicSrcs) {
        try {
          s.stop(t1);
        } catch {
          /* ended */
        }
      }
      hold(worldFx.gain, t);
      worldFx.gain.setTargetAtTime(0, t, 0.06); // map one-shots still ringing
    } else if (!fromWorld && toWorld) {
      musicIn.gain.cancelScheduledValues(t1);
      musicIn.gain.setValueAtTime(0, t1);
      musicIn.gain.linearRampToValueAtTime(1, t1 + ENV_IN);
      chordAt = 0; // one fresh chord when the music returns (the old pads were stopped on the way in)
      hold(worldFx.gain, t);
      worldFx.gain.setTargetAtTime(1, t, 0.03);
    }
    applyScape(next, true);
  }
  /** Each scene run gets its own one-shot group, so a replay or an exit cancels everything still pending. */
  function newGroup(): { fx: GainNode; srcs: Bag } {
    cutGroup();
    const { ctx, sceneFx } = graph();
    const g = { fx: ctx.createGain(), srcs: new Set<AudioScheduledSourceNode>() };
    g.fx.connect(sceneFx);
    group = g;
    return g;
  }
  function cutGroup(): void {
    for (const v of voices) if (v.scene) v.stop(); // a scene's recorded lines never outlive it
    if (!group) return;
    const g = group,
      t = graph().ctx.currentTime;
    group = null;
    hold(g.fx.gain, t);
    g.fx.gain.linearRampToValueAtTime(0, t + 0.06);
    for (const s of g.srcs) {
      try {
        s.stop(t + 0.07);
      } catch {
        /* ended */
      }
    } // scheduled but not yet started: never plays
    setTimeout(() => {
      try {
        g.fx.disconnect();
      } catch {
        /* gone */
      }
    }, 250);
  }

  /* ---- sparse procedural events ---- */
  const A = (): AudioNode => graph().ambIn,
    R = (): AudioNode => graph().sceneIn,
    rnd = (a: number, b: number): number => a + Math.random() * (b - a),
    pan = (): number => rnd(-0.75, 0.75);
  const EVENTS: Readonly<Record<string, (t: number) => void>> = {
    birds(t) {
      const p = pan(),
        f = rnd(2500, 4200),
        n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++)
        tone(A(), {
          t: t + i * rnd(0.08, 0.13),
          f: f * rnd(0.9, 1.1),
          f2: f * rnd(0.75, 1.35),
          d: rnd(0.05, 0.09),
          peak: 0.035,
          pan: p,
        });
    },
    rooster(t) {
      // placeholder: a stylised call, deliberately distant and soft
      tone(A(), {
        t,
        type: 'sawtooth',
        f: 480,
        glide: [
          [560, 0.12],
          [540, 0.24],
          [700, 0.42],
          [720, 0.7],
          [470, 1.25],
        ],
        a: 0.04,
        d: 1.2,
        peak: 0.022,
        bp: 1150,
        q: 3,
        pan: pan(),
      });
    },
    crickets(t) {
      const p = pan(),
        f = rnd(4300, 4900);
      for (let i = 0; i < 3; i++)
        tone(A(), { t: t + i * 0.055, f, d: 0.025, a: 0.004, peak: 0.012, pan: p });
    },
    owl(t) {
      const p = rnd(-0.5, 0.5),
        o = { f: 370, f2: 330, d: 0.42, a: 0.06, peak: 0.045, lp: 900, pan: p };
      tone(A(), { t, ...o });
      tone(A(), { ...o, t: t + 0.75, d: 0.2 });
      tone(A(), { ...o, t: t + 1.05, d: 0.32 });
    },
    bells(t) {
      const base = 392,
        p = rnd(-0.4, 0.4);
      for (let k = 0; k < 2; k++)
        [1, 2, 2.4, 3, 4.2].forEach((m, i) =>
          tone(A(), {
            t: t + k * 1.7,
            f: base * m,
            a: 0.004,
            d: 3.2 - i * 0.4,
            peak: 0.012 / (i + 1),
            lp: 2600,
            pan: p,
          }),
        );
    },
    thunder(t) {
      hit(A(), {
        t,
        brown: true,
        ft: 'lowpass',
        f: 140,
        q: 0.5,
        a: 0.7,
        d: 3.6,
        peak: 0.32,
        pan: rnd(-0.6, 0.6),
      });
    },
    leaves(t) {
      hit(A(), {
        t,
        ft: 'bandpass',
        f: rnd(2600, 4200),
        q: 0.6,
        a: 0.12,
        d: 0.5,
        peak: 0.028,
        pan: pan(),
      });
    },
    drips(t) {
      tone(A(), {
        t,
        f: rnd(900, 1500),
        f2: rnd(1700, 2600),
        d: 0.035,
        a: 0.002,
        peak: 0.025,
        pan: pan(),
      });
    },
    taps(t) {
      const p = pan(),
        f = rnd(700, 950);
      for (let i = 0; i < 3; i++)
        hit(A(), { t: t + i * 0.36, f, q: 7, d: 0.05, peak: 0.045, pan: p });
    },
    crackle(t) {
      const p = rnd(-0.3, 0.3);
      for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++)
        hit(A(), {
          t: t + rnd(0, 0.2),
          ft: 'highpass',
          f: 2200,
          q: 0.7,
          d: rnd(0.008, 0.03),
          peak: 0.06,
          pan: p,
        });
    },
    // Restaurant (interior): the dining room is to the left of the counter, the kitchen and the grill to the right.
    clink(t) {
      // a plate or glass set down somewhere in the room: a soft knock under a few short, inharmonic partials
      const p = rnd(-0.8, 0.2),
        f = rnd(1900, 2900),
        k = rnd(0.6, 1);
      hit(R(), { t, f: rnd(500, 800), q: 1.2, d: 0.03, peak: 0.05 * k, pan: p });
      (
        [
          [1, 0.011],
          [1.58, 0.007],
          [2.37, 0.004],
        ] as const
      ).forEach(([m, pk]) =>
        tone(R(), {
          t,
          f: f * m,
          a: 0.002,
          d: rnd(0.12, 0.28) / m,
          peak: pk * k,
          pan: p,
          lp: 7000,
        }),
      );
    },
    cutlery(t) {
      const p = rnd(-0.7, 0.3);
      for (
        let i = 0, n = 2 + Math.floor(Math.random() * 3), at = 0;
        i < n;
        i++, at += rnd(0.05, 0.12)
      ) {
        const f = rnd(3200, 5200);
        tone(R(), { t: t + at, f, a: 0.001, d: rnd(0.04, 0.09), peak: 0.0085, pan: p });
        tone(R(), { t: t + at, f: f * 1.47, a: 0.001, d: 0.04, peak: 0.0042, pan: p });
      }
    },
    kitchen(t) {
      // the back kitchen: a pan shifted on the hob, or a lid and a drawer
      const p = rnd(0.2, 0.8);
      if (Math.random() < 0.5) {
        hit(R(), { t, f: rnd(250, 420), q: 2.5, d: 0.12, peak: 0.25, pan: p });
        tone(R(), { t, f: rnd(110, 160), d: 0.1, peak: 0.03, lp: 400, pan: p });
      } else {
        hit(R(), { t, f: rnd(1200, 1800), q: 3, d: 0.05, peak: 0.15, pan: p });
        hit(R(), { t: t + rnd(0.08, 0.16), f: rnd(900, 1300), q: 3, d: 0.06, peak: 0.125, pan: p });
      }
    },
    chop(t) {
      // someone prepping out of sight in the back: a short run of soft knife strokes on a board
      const p = rnd(0.45, 0.85),
        gap = rnd(0.17, 0.24);
      for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) {
        const at = t + i * gap + rnd(-0.015, 0.015);
        hit(R(), { t: at, f: rnd(340, 420), q: 3, d: 0.05, peak: 0.22, pan: p });
        hit(R(), { t: at, f: rnd(2400, 3000), q: 2, d: 0.012, peak: 0.06, pan: p });
      }
    },
    pop(t) {
      // a fat droplet on the grill
      hit(R(), {
        t,
        ft: 'highpass',
        f: rnd(1800, 3000),
        q: 0.7,
        d: rnd(0.006, 0.02),
        peak: rnd(0.03, 0.07),
        pan: rnd(0.25, 0.6),
      });
    },
  };
  /* ---- generative music bed (placeholder): slow pad chords + sparse pentatonic plucks ---- */
  const CHORDS = {
    day: [
      [261.6, 329.6, 392],
      [220, 261.6, 329.6],
      [174.6, 220, 261.6],
      [196, 246.9, 293.7],
    ],
    night: [
      [220, 261.6, 329.6],
      [174.6, 220, 261.6],
      [130.8, 196, 261.6],
      [196, 246.9, 293.7],
    ],
  } as const;
  const SCALE = {
    day: [523.3, 587.3, 659.3, 784, 880],
    night: [440, 523.3, 587.3, 659.3, 784],
  } as const;
  function musicTick(t: number): void {
    const { musicIn } = graph();
    const mood = scape?.mood ?? 'day',
      period = mood === 'night' ? 12 : 8;
    if (t >= chordAt) {
      chordAt = t + period;
      chord = (chord + 1) % 4;
      (CHORDS[mood][chord] ?? []).forEach((f, i) =>
        tone(
          musicIn,
          {
            t: t + i * 0.05,
            type: 'triangle',
            f: f * (mood === 'night' ? 0.5 : 1),
            a: 2.2,
            d: period + 1.5,
            peak: 0.018,
            lp: 900,
            detune: i * 3,
          },
          musicSrcs,
        ),
      );
    }
    if (Math.random() < (mood === 'night' ? 0.12 : 0.22) * TICK * 4) {
      const sc = SCALE[mood],
        f = sc[Math.floor(Math.random() * sc.length)] ?? sc[0];
      tone(
        musicIn,
        {
          t: t + rnd(0, TICK),
          type: 'triangle',
          f,
          a: 0.006,
          d: 1.4,
          peak: 0.022,
          lp: 2600,
          pan: rnd(-0.3, 0.3),
        },
        musicSrcs,
      );
    }
  }
  function tick(): void {
    if (!running() || !scape || !G) return;
    const t = G.ctx.currentTime + 0.05;
    if (t < quietUntil) return; // an environment switch is still fading: nothing new starts until it has completed
    const s = scape;
    for (const k of Object.keys(EVENTS)) {
      const r = s.events[k] ?? 0;
      if (r > 0 && Math.random() < r * TICK) EVENTS[k]?.(t + Math.random() * TICK);
    }
    if (envId === 'world' && s.mood && settings.volumes.music > 0) musicTick(t);
  }

  /* ---- one-shot catalogue (asset ids follow the production play(channel, assetId) shape) ---- */
  const SFX: Readonly<Record<string, Sfx>> = {
    /* The interface's family (D-074): seven short, quiet sounds on the notes of one chord (A, C sharp, E), so they
       belong together, and are told apart by their movement: a tick, a pop, a rise, a fall, two notes up, two notes
       down, a dull double knock. None is the only sign of what happened: the screen always shows it too. */
    'sfx.ui.tap': (d, t, b) => tone(d, { t, f: 1250, f2: 1050, d: 0.04, a: 0.002, peak: 0.035 }, b),
    'sfx.ui.tab': (d, t, b) => tone(d, { t, f: 740, f2: 880, d: 0.055, a: 0.003, peak: 0.04 }, b),
    'sfx.ui.open': (d, t, b) => tone(d, { t, f: 660, f2: 1109, d: 0.1, a: 0.004, peak: 0.03 }, b),
    'sfx.ui.close': (d, t, b) =>
      tone(d, { t, f: 1109, f2: 660, d: 0.09, a: 0.004, peak: 0.028 }, b),
    'sfx.ui.on': (d, t, b) => [
      tone(d, { t, f: 1109, d: 0.035, a: 0.002, peak: 0.03 }, b),
      tone(d, { t: t + 0.05, f: 1319, d: 0.06, a: 0.002, peak: 0.034 }, b),
    ],
    'sfx.ui.off': (d, t, b) => [
      tone(d, { t, f: 1319, d: 0.035, a: 0.002, peak: 0.03 }, b),
      tone(d, { t: t + 0.05, f: 880, d: 0.06, a: 0.002, peak: 0.03 }, b),
    ],
    'sfx.ui.locked': (d, t, b) => [
      tone(d, { t, f: 220, type: 'triangle', d: 0.05, a: 0.002, peak: 0.06 }, b),
      tone(d, { t: t + 0.075, f: 208, type: 'triangle', d: 0.06, a: 0.002, peak: 0.05 }, b),
    ],
    'sfx.step': (d, t, b, o) =>
      o.wood
        ? [
            hit(d, { t, f: 620, q: 5, d: 0.07, peak: 0.07 }, b),
            tone(d, { t, f: 150, d: 0.06, peak: 0.05 }, b),
          ]
        : hit(d, { t, f: rnd(180, 260), q: 0.8, d: 0.06, peak: 0.09, rate: rnd(0.9, 1.1) }, b),
    'sfx.discovery': (d, t, b) =>
      [784, 988, 1175, 1568]
        .map((f, i) => tone(d, { t: t + i * 0.075, f, d: 0.55, a: 0.004, peak: 0.05 }, b))
        .concat(hit(d, { t: t + 0.25, ft: 'highpass', f: 6000, d: 0.5, a: 0.1, peak: 0.02 }, b)),
    'sfx.answer.correct': (d, t, b) =>
      [659.3, 880].map((f, i) =>
        tone(d, { t: t + i * 0.11, type: 'triangle', f, d: 0.3, peak: 0.08, lp: 3200 }, b),
      ),
    // Gentle, encouraging: a soft rising pair (never a buzzer).
    'sfx.answer.retry': (d, t, b) =>
      [523.3, 587.3].map((f, i) =>
        tone(d, { t: t + i * 0.13, f, d: 0.25, peak: 0.045, lp: 1800 }, b),
      ),
    'sfx.answer.reveal': (d, t, b) =>
      [440, 554.4].map((f, i) => tone(d, { t: t + i * 0.16, f, d: 0.4, peak: 0.04, lp: 1600 }, b)),
    'sfx.xp': (d, t, b) =>
      [0, 1, 2, 3, 4].map((i) =>
        tone(d, { t: t + i * 0.06, f: 1200 + i * 140, d: 0.045, peak: 0.03 }, b),
      ),
    'sfx.achievement': (d, t, b) =>
      [523.3, 659.3, 784, 1046.5]
        .map((f, i) =>
          tone(
            d,
            { t: t + i * 0.1, type: 'triangle', f, d: i === 3 ? 0.9 : 0.25, peak: 0.07, lp: 3500 },
            b,
          ),
        )
        .concat(
          [523.3, 659.3, 784].map((f) =>
            tone(d, { t: t + 0.4, f, d: 1.1, a: 0.02, peak: 0.025 }, b),
          ),
        ),
    'sfx.plank': (d, t, b) => [
      hit(d, { t, f: 420, q: 8, d: 0.14, peak: 0.28 }, b),
      tone(d, { t, f: 140, f2: 90, d: 0.14, peak: 0.12 }, b),
    ],
    'sfx.region.unlock': (d, t, b) =>
      [261.6, 392, 587.3, 659.3]
        .map((f, i) => tone(d, { t: t + i * 0.04, f, a: 0.35, d: 1.6, peak: 0.03 }, b))
        .concat(tone(d, { t: t + 0.5, f: 1568, d: 0.9, peak: 0.03 }, b)),
    'sfx.bridge.complete': (d, t, b, o) => [
      sfx('sfx.plank', d, t, b, o),
      sfx('sfx.achievement', d, t + 0.25, b, o),
    ],
    'sfx.react': (d, t, b) => tone(d, { t, f: 620, f2: 940, d: 0.07, peak: 0.045 }, b),
    // Cinematic cues.
    'cine.swell': (d, t, b) =>
      [196, 246.9, 293.7, 392].map((f, i) =>
        tone(
          d,
          {
            t: t + i * 0.3,
            type: 'triangle',
            f,
            a: 5.6,
            d: 3.4,
            peak: 0.03,
            lp: 1400,
            detune: i * 4,
          },
          b,
        ),
      ),
    'cine.air': (d, t, b) =>
      hit(d, { t, ft: 'bandpass', f: 900, q: 0.5, a: 1.4, d: 1.8, peak: 0.05 }, b),
    'cine.reveal': (d, t, b, o) => [
      sfx('sfx.achievement', d, t, b, o),
      [392, 523.3, 659.3, 784].map((f, i) =>
        tone(
          d,
          { t: t + 0.55 + i * 0.02, type: 'triangle', f, a: 0.3, d: 2.4, peak: 0.025, lp: 2400 },
          b,
        ),
      ),
    ],

    /* Interior scene cues (the roleplay, restaurant). Each one belongs to an on-screen action. */
    'sfx.rp.door.open': (d, t, b) =>
      [
        hit(d, { t, f: 2100, q: 6, d: 0.025, peak: 0.4 }, b), // latch
        tone(
          d,
          {
            t: t + 0.05,
            type: 'sawtooth',
            f: 200,
            glide: [
              [250, 0.16],
              [225, 0.3],
            ],
            a: 0.05,
            d: 0.3,
            peak: 0.02,
            bp: 1000,
            q: 5,
          },
          b,
        ), // a short, soft hinge
      ].concat(shopBell(d, t + 0.06, b, 5, 1)),
    'sfx.rp.door.close': (d, t, b) =>
      [
        hit(d, { t, brown: true, ft: 'lowpass', f: 170, q: 0.7, a: 0.004, d: 0.16, peak: 0.25 }, b),
        hit(d, { t: t + 0.025, f: 1900, q: 7, d: 0.02, peak: 0.45 }, b),
      ].concat(shopBell(d, t + 0.02, b, 3, 0.45)),
    // shoe on the tiled floor
    'sfx.rp.step': (d, t, b) => [
      hit(d, { t, f: rnd(1600, 2200), q: 2, d: 0.016, peak: 0.13 }, b),
      hit(d, { t: t + 0.008, ft: 'lowpass', f: rnd(380, 520), q: 0.8, d: 0.05, peak: 0.38 }, b),
    ],
    // Podi's soft, padded feet
    'sfx.rp.pad': (d, t, b) =>
      hit(
        d,
        { t, brown: true, ft: 'lowpass', f: rnd(330, 420), q: 0.6, a: 0.006, d: 0.08, peak: 0.15 },
        b,
      ),
    'sfx.rp.pick': (d, t, b) => [
      hit(d, { t, f: rnd(2400, 3200), q: 1, a: 0.006, d: 0.05, peak: 0.12 }, b),
      tone(d, { t, f: rnd(500, 560), f2: 760, a: 0.003, d: 0.06, peak: 0.03, lp: 2000 }, b),
    ],
    'sfx.rp.place': (d, t, b) => [
      hit(d, { t, ft: 'lowpass', f: rnd(500, 700), q: 0.9, d: 0.06, peak: 0.44 }, b),
      tone(d, { t, f: rnd(300, 340), f2: 230, a: 0.002, d: 0.07, peak: 0.038, lp: 1200 }, b),
    ],
    // a pinch of crisp vegetables lands
    'sfx.rp.veg': (d, t, b) => [
      hit(d, { t, ft: 'highpass', f: 2600, q: 0.7, a: 0.01, d: 0.09, peak: 0.07 }, b),
      hit(d, { t: t + 0.01, ft: 'lowpass', f: 600, q: 0.9, d: 0.05, peak: 0.18 }, b),
    ],
    'sfx.rp.squeeze': (d, t, b) =>
      [
        hit(d, { t, f: 600, f2: 1400, q: 2.5, a: 0.03, d: 0.34, peak: 0.57 }, b), // the squeeze bottle: a wet squelch …
        tone(
          d,
          {
            t,
            type: 'triangle',
            f: 140,
            glide: [
              [200, 0.12],
              [160, 0.3],
            ],
            a: 0.02,
            d: 0.32,
            peak: 0.063,
            lp: 500,
            vib: [15, 12],
          },
          b,
        ),
      ].concat(
        [0.08, 0.17, 0.27].map((at) =>
          tone(
            d,
            {
              t: t + at + rnd(0, 0.03),
              f: rnd(420, 640),
              f2: rnd(700, 900),
              a: 0.003,
              d: 0.035,
              peak: 0.038,
              lp: 1800,
            },
            b,
          ),
        ),
      ), // … with little bubbles
    // the bottle draws air as the stream stops
    'sfx.rp.pfft': (d, t, b) =>
      hit(d, { t, f: 1800, f2: 900, q: 0.8, a: 0.01, d: 0.12, peak: 0.09 }, b),
    // paper rolled around the wrap: rustle + crinkles
    'sfx.rp.wrap': (d, t, b) =>
      [hit(d, { t, f: 2600, f2: 3600, q: 0.5, a: 0.06, d: 0.34, peak: 0.1 }, b)].concat(
        Array.from({ length: 6 + Math.floor(Math.random() * 4) }, () =>
          hit(
            d,
            {
              t: t + rnd(0, 0.4),
              ft: 'highpass',
              f: rnd(2500, 5000),
              q: 0.8,
              d: rnd(0.008, 0.025),
              peak: rnd(0.07, 0.15),
            },
            b,
          ),
        ),
      ),
    'sfx.rp.bag': (d, t, b) =>
      [hit(d, { t, f: 1500, f2: 2400, q: 0.6, a: 0.03, d: 0.22, peak: 0.1 }, b)].concat(
        Array.from({ length: 4 }, () =>
          hit(
            d,
            {
              t: t + rnd(0, 0.2),
              ft: 'highpass',
              f: rnd(1800, 3200),
              q: 0.8,
              d: rnd(0.01, 0.03),
              peak: rnd(0.07, 0.12),
            },
            b,
          ),
        ),
      ),
    'sfx.rp.plate': (d, t, b) => {
      const f = rnd(1380, 1480);
      return [hit(d, { t, ft: 'lowpass', f: 380, q: 0.8, d: 0.05, peak: 0.2 }, b)].concat(
        (
          [
            [1, 0.017],
            [1.52, 0.01],
            [2.31, 0.006],
            [3.7, 0.0035],
          ] as const
        ).map(([m, pk]) => tone(d, { t, f: f * m, a: 0.001, d: 0.25 / Math.sqrt(m), peak: pk }, b)),
      );
    },
    'sfx.rp.cutlery': (d, t, b) =>
      [0, rnd(0.05, 0.09)].map((at, i) => {
        const f = rnd(3300, 4600);
        return [
          tone(d, { t: t + at, f, a: 0.001, d: 0.14, peak: 0.026 / (i + 1) }, b),
          tone(d, { t: t + at, f: f * 1.48, a: 0.001, d: 0.08, peak: 0.014 / (i + 1) }, b),
        ];
      }),
    // the hollow double knock of a plastic tray
    'sfx.rp.tray': (d, t, b) => [
      hit(d, { t, f: rnd(620, 740), q: 4, d: 0.09, peak: 0.85 }, b),
      hit(d, { t: t + 0.045, f: rnd(700, 820), q: 4, d: 0.06, peak: 0.42 }, b),
      tone(d, { t, f: 170, f2: 130, d: 0.08, peak: 0.05, lp: 500 }, b),
    ],
    // the tray slides over the counter
    'sfx.rp.slide': (d, t, b) =>
      hit(d, { t, f: 1000, f2: 1700, q: 0.7, a: 0.1, d: 0.34, peak: 0.12 }, b),
    // register key + display beep
    'sfx.rp.key': (d, t, b) => [
      hit(d, { t, f: 2400, q: 5, d: 0.015, peak: 0.38 }, b),
      tone(
        d,
        { t: t + 0.03, type: 'square', f: 2093, a: 0.002, d: 0.07, peak: 0.018, lp: 3500 },
        b,
      ),
    ],
    // the amount keyed in: ready for the card
    'sfx.rp.terminal': (d, t, b) =>
      [hit(d, { t, f: 2600, q: 5, d: 0.012, peak: 0.6 }, b)].concat(
        [0.05, 0.17].map((at) =>
          tone(
            d,
            { t: t + at, type: 'square', f: 1568, a: 0.002, d: 0.06, peak: 0.03, lp: 4000 },
            b,
          ),
        ),
      ),
    // the card slips out of the pocket
    'sfx.rp.card': (d, t, b) =>
      hit(d, { t, f: 2200, f2: 3400, q: 0.9, a: 0.02, d: 0.09, peak: 0.15 }, b),
    // contactless payment approved
    'sfx.rp.paid': (d, t, b) => [
      tone(d, { t, f: 1318.5, a: 0.004, d: 0.1, peak: 0.028 }, b),
      tone(d, { t: t + 0.11, f: 1760, a: 0.004, d: 0.38, peak: 0.031 }, b),
      tone(d, { t: t + 0.11, f: 2637, a: 0.004, d: 0.18, peak: 0.006 }, b),
    ],
    // the terminal clicks back into its cradle
    'sfx.rp.dock': (d, t, b) => [
      hit(d, { t, f: 1500, q: 4, d: 0.025, peak: 0.7 }, b),
      hit(d, { t: t + 0.04, f: 900, q: 3, d: 0.04, peak: 0.6 }, b),
    ],
    'sfx.rp.handover': (d, t, b) =>
      [hit(d, { t, f: 900, f2: 1500, q: 0.6, a: 0.06, d: 0.26, peak: 0.12 }, b)].concat(
        [523.3, 659.3, 784].map((f, i) =>
          tone(
            d,
            { t: t + 0.08 + i * 0.09, type: 'triangle', f, d: 0.32, peak: 0.04, lp: 2400 },
            b,
          ),
        ),
      ),
    'sfx.rp.cheer': (d, t, b) =>
      [0, 1, 2, 3, 4, 5].map((i) =>
        tone(
          d,
          {
            t: t + i * 0.055,
            f: 1318.5 * Math.pow(1.1225, i),
            a: 0.003,
            d: 0.16,
            peak: 0.034,
            pan: i % 2 ? 0.25 : -0.25,
          },
          b,
        ),
      ),
    // the app's own "correct" pair (a learned signal everywhere in POD) with a faint counter-bell shimmer on top
    'sfx.rp.correct': (d, t, b, o) => [
      sfx('sfx.answer.correct', d, t, b, o),
      tone(d, { t: t + 0.11, f: 1975.5, a: 0.002, d: 0.8, peak: 0.012 }, b),
      tone(d, { t: t + 0.11, f: 1975.5 * 2.76, a: 0.002, d: 0.25, peak: 0.003 }, b),
    ],
    // humorous reactions to a wrong answer: playful, never a buzzer
    'sfx.rp.boing': (d, t, b) => {
      const k = rnd(0.92, 1.08);
      return tone(
        d,
        {
          t,
          f: 170 * k,
          glide: [
            [420 * k, 0.05],
            [250 * k, 0.18],
            [320 * k, 0.32],
          ],
          a: 0.004,
          d: 0.45,
          peak: 0.075,
          lp: 1500,
          vib: [12, 28],
        },
        b,
      );
    },
    // slide whistle down
    'sfx.rp.droop': (d, t, b) =>
      tone(
        d,
        { t, f: 880, glide: [[392, 0.45]], a: 0.02, d: 0.5, peak: 0.03, lp: 2200, vib: [6, 7] },
        b,
      ),
    // slide whistle up: "wait!"
    'sfx.rp.whoa': (d, t, b) =>
      tone(
        d,
        { t, f: 392, glide: [[1046.5, 0.28]], a: 0.02, d: 0.34, peak: 0.05, lp: 2600, vib: [7, 6] },
        b,
      ),
    'sfx.rp.hmm': (d, t, b) =>
      [392, 523.3].map((f, i) =>
        tone(
          d,
          { t: t + i * 0.15, type: 'triangle', f, f2: f * 1.05, d: 0.15, peak: 0.05, lp: 1500 },
          b,
        ),
      ),
    // the grill flares up
    'sfx.rp.sizzle': (d, t, b) =>
      [hit(d, { t, ft: 'highpass', f: 3200, q: 0.5, a: 0.08, d: 0.7, peak: 0.08 }, b)].concat(
        Array.from({ length: 7 }, () =>
          hit(
            d,
            {
              t: t + rnd(0, 0.6),
              ft: 'highpass',
              f: rnd(2000, 3500),
              q: 0.7,
              d: rnd(0.005, 0.015),
              peak: rnd(0.08, 0.16),
            },
            b,
          ),
        ),
      ),
  };
  /** One catalogue sound inside another. */
  function sfx(id: string, d: AudioNode, t: number, b: Bag | null, o: PlayOptions): unknown {
    return SFX[id]?.(d, t, b, o);
  }
  /** A small brass shop bell on its spring: a few strikes alternating between two pitches, quickly dying away. */
  function shopBell(
    d: AudioNode,
    t: number,
    b: Bag | null,
    n: number,
    k: number,
  ): AudioScheduledSourceNode[] {
    const outs: AudioScheduledSourceNode[] = [];
    for (let i = 0, at = 0; i < n; i++, at += rnd(0.065, 0.1)) {
      const f = (i % 2 ? 3136 : 2637) * rnd(0.996, 1.004),
        pk = 0.026 * k * Math.pow(0.7, i);
      outs.push(
        tone(d, { t: t + at, f, a: 0.002, d: 0.7, peak: pk }, b),
        tone(d, { t: t + at, f: f * 2.41, a: 0.002, d: 0.25, peak: pk * 0.3 }, b),
      );
    }
    return outs;
  }
  // interface feedback: plays in every environment
  const NEUTRAL = new Set([
    'sfx.ui.tap',
    'sfx.ui.tab',
    'sfx.ui.open',
    'sfx.ui.close',
    'sfx.ui.on',
    'sfx.ui.off',
    'sfx.ui.locked',
  ]);
  const GAP: Readonly<Record<string, number>> = {
    'sfx.ui.tap': 90,
    'sfx.ui.tab': 90,
    'sfx.ui.open': 120,
    'sfx.ui.close': 120,
    'sfx.ui.on': 120,
    'sfx.ui.off': 120,
    'sfx.ui.locked': 200,
    'sfx.step': 150,
    'sfx.rp.step': 100,
    'sfx.rp.pad': 100,
  }; // ms: no machine-gun repeats

  const onVisibility = (): void => {
    api.setVisible(!doc.hidden);
  };
  const onPageHide = (): void => {
    api.setVisible(false);
  };

  /* ---- public API ---- */
  const api: AudioEngine = {
    CHANNELS: AUDIO_CHANNELS,
    get active() {
      return activated;
    },
    get optedIn() {
      try {
        return storage()?.getItem(AUDIO_OPTIN_KEY) === '1';
      } catch {
        return false;
      }
    },
    /** Must run synchronously inside a user gesture (click / tap / key). Resolves to true when sound is on. */
    activate() {
      if (!visible) return Promise.resolve(false);
      try {
        G ??= build();
        const p = G.ctx.resume();
        activated = true;
        try {
          storage()?.setItem(AUDIO_OPTIN_KEY, '1');
        } catch {
          /* ignore */
        }
        mix();
        if (scape) applyScape(scape);
        emit();
        return Promise.resolve(p).then(
          () => true,
          () => false,
        );
      } catch {
        return Promise.resolve(false);
      }
    },
    /** Turns sound off entirely (keeps volumes) and forgets the opt-in. */
    deactivate() {
      activated = false;
      try {
        storage()?.removeItem(AUDIO_OPTIN_KEY);
      } catch {
        /* ignore */
      }
      mix();
      emit();
    },
    getSettings: () => cloneSettings(settings),
    setMuted(m) {
      if (m !== settings.muted) {
        settings = { ...cloneSettings(settings), muted: m };
        save();
      }
    },
    setVolume(c, v) {
      if (isAudioChannel(c) && isVolume(v) && v !== settings.volumes[c]) {
        settings = { muted: settings.muted, volumes: { ...settings.volumes, [c]: v } };
        save();
      }
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setVisible(v) {
      if (v !== visible) {
        visible = v;
        if (G) mix();
      }
    },
    /** Sets the outdoor soundscape. Beds cross-fade over a few seconds. Inside an interior it is only remembered. */
    setScape(next) {
      if (!next) return;
      if (envId !== 'world') {
        worldScape = next;
        return;
      }
      const same = !!scape && JSON.stringify(next) === JSON.stringify(scape);
      worldScape = next;
      if (!same) applyScape(next);
    },
    /** In the world the scape playing is always the latest outdoor one; inside, the one remembered. */
    get scape() {
      return worldScape;
    },
    get env() {
      return envId;
    },
    /**
     * Interior scene: the outdoor world (ambience, music, map one-shots) fades out and stops, then the interior's own
     * ambience fades in. Entering the scene that is already active keeps its ambience running; { restart: true } (a
     * replay) only cancels the previous run's pending one-shots. Mute and volumes are untouched.
     */
    enterScene(id, interior, o = {}) {
      const next = INTERIORS[interior];
      if (!id || !next) return false;
      if (envId === id) {
        if (o.restart && G) newGroup();
        return true;
      }
      const fromWorld = envId === 'world';
      envId = id;
      if (!G) {
        scape = next; // not activated yet: activate() starts the interior directly
        return true;
      }
      switchEnv(next, fromWorld, false);
      newGroup();
      return true;
    },
    /** Leaves the interior: its sounds (pending ones included) fade out and stop, the outdoor scape and music return. */
    exitScene(id) {
      if (envId === 'world' || (id && id !== envId)) return false;
      envId = 'world';
      if (!G) {
        scape = worldScape;
        return true;
      }
      cutGroup();
      switchEnv(worldScape, false, true);
      return true;
    },
    /** Procedural one-shots. False when inactive, muted, unknown or out of place: scene cues ({ scene: true }) play
     *  only inside their scene, map / world sounds only outside it. */
    play(channel, id, o = {}) {
      const make = SFX[id];
      if (!running() || !G || !isAudioChannel(channel) || !make || settings.volumes[channel] === 0)
        return false;
      const scene = !!o.scene,
        neutral = NEUTRAL.has(id);
      if (!neutral && scene !== (envId !== 'world')) return false;
      const now = win.performance.now(),
        gap = GAP[id] ?? 0;
      if (gap && !o.at) {
        if (now - (lastPlay[id] ?? 0) < gap) return false;
        lastPlay[id] = now;
      }
      const grp = scene ? (group ?? newGroup()) : null;
      const inCine = !scene && o.cine && cine ? cine : null;
      const dest: AudioNode = grp
        ? channel === 'effects'
          ? grp.fx
          : G.bus[channel]
        : inCine
          ? channel === 'music'
            ? inCine.music
            : inCine.fx
          : neutral
            ? G.bus[channel]
            : channel === 'effects'
              ? G.worldFx
              : channel === 'music'
                ? G.musicIn
                : G.bus[channel];
      make(
        dest,
        G.ctx.currentTime + (o.at ?? 0) + 0.01,
        grp ? grp.srcs : inCine ? inCine.srcs : null,
        o,
      );
      return true;
    },
    /** The cinematic's sound group: everything played with { cine: true } can be cut at once. */
    cineStart() {
      api.cineStop('failed', true);
      if (!G) return false;
      const c = {
        music: G.ctx.createGain(),
        fx: G.ctx.createGain(),
        srcs: new Set<AudioScheduledSourceNode>(),
        outcome: null,
      };
      c.music.connect(G.musicIn);
      c.fx.connect(G.worldFx); // a world cinematic belongs to the outdoor environment
      cine = c;
      return true;
    },
    /** outcome: 'finished' | 'skipped' | 'failed' (the production cinematic contract's values). */
    cineStop(outcome, quiet) {
      if (!cine || !G) return;
      const c = cine,
        t = G.ctx.currentTime;
      cine = null;
      c.outcome = outcome;
      for (const g of [c.music, c.fx]) {
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + 0.03);
      }
      for (const s of c.srcs) {
        try {
          s.stop(t + 0.04);
        } catch {
          /* not started or already stopped */
        }
      }
      setTimeout(() => {
        try {
          c.music.disconnect();
          c.fx.disconnect();
        } catch {
          /* gone */
        }
      }, 120);
      if (!quiet) api.lastCine = outcome;
    },
    lastCine: null,
    /** The educational voice: human recordings only (same-origin URLs). Ducks the other channels while it plays. */
    playVoice(src, o = {}) {
      if (!running() || !G) return Promise.resolve(false);
      if (o.scene && envId === 'world') return Promise.resolve(false); // a scene's line after the scene was left: stale
      let url: URL;
      try {
        url = new URL(src, win.location.href);
      } catch {
        return Promise.resolve(false);
      }
      if (url.origin !== win.location.origin) return Promise.resolve(false);
      const el = new (win as AudioWindow).Audio();
      el.preload = 'auto';
      const node = G.ctx.createMediaElementSource(el);
      node.connect(G.bus.voice);
      const done = (): void => {
        if (!voices.delete(v)) return;
        voiceN = Math.max(0, voiceN - 1);
        node.disconnect();
        el.removeAttribute('src');
        mix();
      };
      const v: Voice = {
        scene: !!o.scene,
        stop: () => {
          try {
            el.pause();
          } catch {
            /* not playing */
          }
          done();
        },
      };
      el.addEventListener('ended', done, { once: true });
      el.addEventListener('error', done, { once: true });
      voices.add(v);
      el.src = url.href;
      voiceN++;
      mix();
      return el.play().then(
        () => true,
        () => {
          done();
          return false;
        },
      );
    },
    stopVoice() {
      for (const v of [...voices]) if (!v.scene) v.stop();
    },
    /** Design Lab only: a soft non-speech placeholder on the voice channel that shows the ducking. */
    voiceTest(seconds = 2.6) {
      if (!running() || !G || voiceN > 0) return false;
      voiceN++;
      mix();
      const t = G.ctx.currentTime + 0.05,
        voice = G.bus.voice;
      (
        [
          [220, 0],
          [247, 0.7],
          [262, 1.4],
        ] as const
      ).forEach(([f, at]) =>
        tone(voice, { t: t + at, f, a: 0.08, d: 0.55, peak: 0.07, lp: 700, vib: [5, 3] }),
      );
      setTimeout(() => {
        voiceN = Math.max(0, voiceN - 1);
        mix();
      }, seconds * 1000);
      return true;
    },
    get voiceActive() {
      return voiceN > 0;
    },
    /** Diagnostics for automated checks (no audio is analysed, only the graph state). */
    stats() {
      const fv = (n: GainNode): number => +n.gain.value.toFixed(3);
      return {
        context: G ? G.ctx.state : 'none',
        activated,
        visible,
        muted: settings.muted,
        running: running(),
        ducked: voiceN > 0,
        profile: scape ? scape.profile : null,
        beds: [...layers.keys()],
        liveSources: live,
        cine: !!cine,
        lastCine: api.lastCine,
        gains: G
          ? (Object.fromEntries(AUDIO_CHANNELS.map((c) => [c, fv(graph().bus[c])])) as Record<
              AudioChannel,
              number
            >)
          : null,
        env: envId,
        worldProfile: worldScape ? worldScape.profile : null,
        switching: !!G && G.ctx.currentTime < quietUntil,
        sceneSources: group ? group.srcs.size : 0,
        musicSources: musicSrcs.size,
        voices: voices.size,
        faders: G
          ? {
              world: fv(G.ambIn),
              scene: fv(G.sceneIn),
              music: fv(G.musicIn),
              worldFx: fv(G.worldFx),
            }
          : null,
      };
    },
    /** Diagnostics: short-term RMS level (dBFS, before the channel volumes) of each environment path. The analysers
     *  are created on the first call only (automated checks); -120 means silence. */
    levels() {
      if (!G) return null;
      const g = G;
      if (!meters) {
        const tap = (n: AudioNode): AnalyserNode => {
          const a = g.ctx.createAnalyser();
          a.fftSize = 2048;
          n.connect(a);
          return a;
        };
        meters = {
          world: tap(g.muffleF),
          scene: tap(g.sceneIn),
          music: tap(g.musicIn),
          worldFx: tap(g.worldFx),
          sceneFx: tap(g.sceneFx),
          voice: tap(g.bus.voice),
        };
      }
      const buf = new Float32Array(2048),
        outL = {} as Record<keyof typeof meters, number>;
      for (const k of Object.keys(meters) as (keyof typeof meters)[]) {
        meters[k].getFloatTimeDomainData(buf);
        let s = 0;
        for (const x of buf) s += x * x;
        const r = Math.sqrt(s / buf.length);
        outL[k] = r > 1e-6 ? +(20 * Math.log10(r)).toFixed(1) : -120;
      }
      return outL;
    },
    /** Stops everything and closes the audio context; the page's listeners go too. */
    dispose() {
      if (timer) clearInterval(timer);
      timer = null;
      api.cineStop('failed', true);
      if (G) cutGroup();
      for (const v of voices) v.stop();
      envId = 'world';
      layers.forEach((L, k) => {
        retire(k, L);
      });
      if (G && G.ctx.state !== 'closed') G.ctx.close().catch(() => undefined);
      G = null;
      activated = false;
      listeners.clear();
      doc.removeEventListener('visibilitychange', onVisibility);
      win.removeEventListener('pagehide', onPageHide);
      win.removeEventListener('pageshow', onVisibility);
    },
  };
  doc.addEventListener('visibilitychange', onVisibility);
  win.addEventListener('pagehide', onPageHide);
  win.addEventListener('pageshow', onVisibility);
  return api;
}
