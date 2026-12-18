// Compares the port's audio engine (src/app/features/map/audio/audio-engine.ts) with the prototype's (engines/audio.js
// in the reference export), call for call. Both run on the same recording fake of the Web Audio API, with the same
// seeded random numbers and the same fake clock and timers, through one script of calls (settings, soundscapes, every
// sound in the catalogue, the cinematic group, an interior scene, the voice test, visibility, mute). Every node created,
// connected, started and stopped, every parameter set or ramped, every timer and the generated noise must be the same,
// and so must stats() after each step. Then the soundscape resolver is compared for every situation, and the saved
// settings are read back from a range of stored values.
// Usage: node tools/parity/audio-graph.mjs   (from Frontend; no browser, no server)
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { FRONTEND, REFERENCE } from './paths.mjs';

// The port's sources import without file extensions (the Angular build resolves them); so does Node here.
registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx);
    } catch (e) {
      if (spec.startsWith('.') && !/\.[cm]?[jt]s$/.test(spec)) return next(`${spec}.ts`, ctx);
      throw e;
    }
  },
});

/* ---------------------------------------------------------------- the fake browser */
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const num = (v) => (typeof v === 'number' ? +v.toPrecision(12) : v);

function makeEnv() {
  const log = [];
  let now = 1000; // ms, performance.now()
  let seq = 0;
  const timers = [];
  let timerId = 0;
  const buffers = [];
  const stops = [];
  const store = new Map();

  class Param {
    constructor(o, n, v) {
      this.o = o;
      this.n = n;
      this._v = v;
    }
    get value() {
      return this._v;
    }
    set value(v) {
      this._v = v;
      log.push(`${this.o}.${this.n}=${num(v)}`);
    }
    setValueAtTime(v, t) {
      log.push(`${this.o}.${this.n}.set(${num(v)},${num(t)})`);
    }
    linearRampToValueAtTime(v, t) {
      log.push(`${this.o}.${this.n}.lin(${num(v)},${num(t)})`);
    }
    exponentialRampToValueAtTime(v, t) {
      log.push(`${this.o}.${this.n}.exp(${num(v)},${num(t)})`);
    }
    setTargetAtTime(v, t, c) {
      log.push(`${this.o}.${this.n}.target(${num(v)},${num(t)},${num(c)})`);
    }
    cancelScheduledValues(t) {
      log.push(`${this.o}.${this.n}.cancel(${num(t)})`);
    }
    cancelAndHoldAtTime(t) {
      log.push(`${this.o}.${this.n}.hold(${num(t)})`);
    }
  }
  class Node {
    constructor(kind) {
      this.id = `${kind}${++seq}`;
      log.push(`new ${this.id}`);
    }
    connect(d) {
      log.push(`${this.id}->${d.id ?? `${d.o}.${d.n}`}`);
      return d;
    }
    disconnect() {
      log.push(`${this.id} x`);
    }
  }
  const prop = (cls, name) =>
    Object.defineProperty(cls.prototype, name, {
      get() {
        return this[`_${name}`];
      },
      set(v) {
        this[`_${name}`] = v;
        log.push(`${this.id}.${name}=${v && v.bid ? v.bid : num(v)}`);
      },
    });
  class Gain extends Node {
    constructor() {
      super('gain');
      this.gain = new Param(this.id, 'gain', 1);
    }
  }
  class Source extends Node {
    start(...a) {
      log.push(`${this.id}.start(${a.map(num).join(',')})`);
    }
    stop(t) {
      log.push(`${this.id}.stop(${num(t)})`);
      stops.push([t ?? 0, this]);
    }
  }
  class Osc extends Source {
    constructor() {
      super('osc');
      this.frequency = new Param(this.id, 'f', 440);
      this.detune = new Param(this.id, 'detune', 0);
    }
    // An oscillator's start takes one argument (the prototype passed a second, ignored).
    start(t) {
      log.push(`${this.id}.start(${num(t)})`);
    }
  }
  prop(Osc, 'type');
  class BufSrc extends Source {
    constructor() {
      super('buf');
      this.playbackRate = new Param(this.id, 'rate', 1);
      this.buffer = null;
    }
  }
  prop(BufSrc, 'buffer');
  prop(BufSrc, 'loop');
  class Filter extends Node {
    constructor() {
      super('filter');
      this.frequency = new Param(this.id, 'f', 350);
      this.Q = new Param(this.id, 'Q', 1);
    }
  }
  prop(Filter, 'type');
  class Panner extends Node {
    constructor() {
      super('pan');
      this.pan = new Param(this.id, 'pan', 0);
    }
  }
  class Comp extends Node {
    constructor() {
      super('comp');
      for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release'])
        this[k] = new Param(this.id, k, 0);
    }
  }
  class Analyser extends Node {
    constructor() {
      super('an');
    }
    getFloatTimeDomainData(buf) {
      buf.fill(0.01);
    }
  }
  prop(Analyser, 'fftSize');
  class Ctx {
    constructor() {
      log.push('new ctx');
      this.sampleRate = 3000;
      this.state = 'suspended';
      this.destination = { id: 'dest' };
    }
    get currentTime() {
      return now / 1000;
    }
    resume() {
      log.push('ctx.resume');
      this.state = 'running';
      return Promise.resolve();
    }
    suspend() {
      log.push('ctx.suspend');
      this.state = 'suspended';
      return Promise.resolve();
    }
    close() {
      log.push('ctx.close');
      this.state = 'closed';
      return Promise.resolve();
    }
    createGain() {
      return new Gain();
    }
    createOscillator() {
      return new Osc();
    }
    createBufferSource() {
      return new BufSrc();
    }
    createBiquadFilter() {
      return new Filter();
    }
    createStereoPanner() {
      return new Panner();
    }
    createDynamicsCompressor() {
      return new Comp();
    }
    createAnalyser() {
      return new Analyser();
    }
    createBuffer(ch, n, sr) {
      const data = new Float32Array(n);
      const b = {
        bid: `buffer${buffers.length}`,
        length: n,
        sampleRate: sr,
        duration: n / sr,
        getChannelData: () => data,
        data,
      };
      buffers.push(b);
      log.push(`new ${b.bid}(${n})`);
      return b;
    }
  }

  const fireTimers = (until) => {
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const t = timers[0];
      if (!t || t.at > until) break;
      now = t.at;
      if (t.every) t.at += t.every;
      else timers.shift();
      // Sources whose stop time has passed end first.
      fireStops();
      t.fn();
    }
    now = until;
    fireStops();
  };
  const fireStops = () => {
    const due = stops.filter(([t]) => t <= now / 1000);
    for (const d of due) stops.splice(stops.indexOf(d), 1);
    for (const [, n] of due)
      if (typeof n.onended === 'function') {
        const f = n.onended;
        n.onended = null;
        f();
      }
  };
  const timerApi = {
    setTimeout(fn, ms = 0) {
      log.push(`timeout(${num(ms)})`);
      const id = ++timerId;
      timers.push({ id, at: now + Math.max(0, ms), fn });
      return id;
    },
    setInterval(fn, ms) {
      log.push(`interval(${num(ms)})`);
      const id = ++timerId;
      timers.push({ id, at: now + ms, fn, every: ms });
      return id;
    },
    clearTimeout(id) {
      const i = timers.findIndex((t) => t.id === id);
      if (i >= 0) timers.splice(i, 1);
    },
    clearInterval(id) {
      timerApi.clearTimeout(id);
    },
  };
  const listeners = [];
  const doc = {
    hidden: false,
    addEventListener: (t, f) => listeners.push([t, f]),
    removeEventListener() {},
  };
  const win = {
    AudioContext: Ctx,
    document: doc,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => {
        log.push(`store ${k}=${v}`);
        store.set(k, String(v));
      },
      removeItem: (k) => {
        log.push(`unstore ${k}`);
        store.delete(k);
      },
    },
    performance: { now: () => now },
    location: { href: 'http://localhost/map', origin: 'http://localhost' },
    addEventListener: (t, f) => listeners.push([t, f]),
    removeEventListener() {},
    Audio: class {},
  };
  const advance = (ms) => fireTimers(now + ms);
  const hide = (hidden) => {
    doc.hidden = hidden;
    for (const [t, f] of listeners) if (t === 'visibilitychange') f();
  };
  return { log, win, doc, timerApi, advance, hide, buffers, store, random: mulberry32(20261218) };
}

/* ---------------------------------------------------------------- the two engines */
const refDir = fileURLToPath(new URL('.', REFERENCE));
const PROTO_SRC = readFileSync(`${refDir}engines/audio.js`, 'utf8');

function prototypeEngine(env) {
  const sandbox = {
    window: env.win,
    document: env.doc,
    performance: env.win.performance,
    location: env.win.location,
    localStorage: env.win.localStorage,
    Audio: env.win.Audio,
    URL,
    ...env.timerApi,
  };
  sandbox.window.webkitAudioContext = undefined;
  vm.createContext(sandbox);
  sandbox.__random = env.random;
  vm.runInContext('Math.random = __random;', sandbox);
  vm.runInContext(PROTO_SRC, sandbox, { filename: 'audio.js' });
  return sandbox.window.PODAUDIO;
}

const { createAudioEngine } = await import(
  `file:///${FRONTEND}/src/app/features/map/audio/audio-engine.ts`
);
const { soundscape: portScape, parseAudioSettings } = await import(
  `file:///${FRONTEND}/src/app/core/domain/map/audio.ts`
);

function portEngine(env) {
  Object.assign(globalThis, env.timerApi);
  Math.random = env.random;
  return createAudioEngine(env.win);
}

/* ---------------------------------------------------------------- the script */
const WORLD_SFX = [
  ['sfx.ui.tap'],
  ['sfx.step', {}],
  ['sfx.step', { wood: true }],
  ['sfx.discovery'],
  ['sfx.answer.correct'],
  ['sfx.answer.retry'],
  ['sfx.answer.reveal'],
  ['sfx.xp'],
  ['sfx.achievement', { at: 0.35 }],
  ['sfx.plank', { at: 0.15 }],
  ['sfx.region.unlock', { at: 0.3 }],
  ['sfx.bridge.complete', { at: 0.2 }],
  ['sfx.react'],
  ['cine.air'],
  ['cine.reveal'],
  ['cine.swell'],
];
const SCENE_SFX = [
  'sfx.rp.door.open',
  'sfx.rp.door.close',
  'sfx.rp.step',
  'sfx.rp.pad',
  'sfx.rp.pick',
  'sfx.rp.place',
  'sfx.rp.veg',
  'sfx.rp.squeeze',
  'sfx.rp.pfft',
  'sfx.rp.wrap',
  'sfx.rp.bag',
  'sfx.rp.plate',
  'sfx.rp.cutlery',
  'sfx.rp.tray',
  'sfx.rp.slide',
  'sfx.rp.key',
  'sfx.rp.terminal',
  'sfx.rp.card',
  'sfx.rp.paid',
  'sfx.rp.dock',
  'sfx.rp.handover',
  'sfx.rp.cheer',
  'sfx.rp.correct',
  'sfx.rp.boing',
  'sfx.rp.droop',
  'sfx.rp.whoa',
  'sfx.rp.hmm',
  'sfx.rp.sizzle',
  'sfx.answer.retry',
  'sfx.achievement',
  'sfx.ui.tap',
];

async function script(env, A, scape) {
  const out = [];
  const mark = (label) => {
    out.push(`## ${label} ${JSON.stringify(A.stats())}`);
    env.log.push(`## ${label}`);
  };
  mark('created');
  out.push(
    `settings ${JSON.stringify(A.getSettings())} optedIn=${A.optedIn} play=${A.play('effects', 'sfx.ui.tap')}`,
  );
  A.setScape(scape({ phase: 'day', season: 'spring', condition: 'sunny', region: 'village' }));
  mark('scape before activation');
  out.push(`activate ${await A.activate()}`);
  mark('activated');
  env.advance(30000);
  mark('30 s of spring day');
  for (const [id, o] of WORLD_SFX) out.push(`play ${id} ${A.play('effects', id, o)}`);
  out.push(`play again ${A.play('effects', 'sfx.ui.tap')} ${A.play('effects', 'sfx.step', {})}`);
  out.push(
    `play unknown ${A.play('effects', 'sfx.nope')} scene ${A.play('effects', 'sfx.rp.pad', { scene: true })}`,
  );
  env.advance(5000);
  mark('world one-shots');
  for (const [i, c] of [
    ['night', 'summer', 'sunny', 'river'],
    ['dusk', 'autumn', 'wind', 'camp'],
    ['dawn', 'winter', 'snow', 'fields'],
    ['day', 'summer', 'storm', 'town'],
    ['night', 'spring', 'fog', 'town'],
    ['day', 'autumn', 'rain', 'village'],
  ].entries()) {
    A.setScape(scape({ phase: c[0], season: c[1], condition: c[2], region: c[3] }));
    env.advance(20000);
    mark(`scape ${i} ${c.join(' ')}`);
  }
  A.setScape(scape({ phase: 'day', season: 'autumn', condition: 'rain', region: 'village' }));
  mark('same scape again');
  out.push(`cineStart ${A.cineStart()}`);
  const C = { cine: true };
  A.play('music', 'cine.swell', C);
  A.play('effects', 'sfx.plank', { at: 0.35, ...C });
  for (let s = 2.3; s < 5.3; s += 0.46) A.play('effects', 'sfx.step', { wood: true, at: s, ...C });
  A.play('effects', 'cine.reveal', { at: 5.6, ...C });
  env.advance(3000);
  A.cineStop('skipped');
  env.advance(1000);
  mark('cinematic skipped');
  A.setVolume('music', 0.2);
  A.setVolume('effects', 0);
  A.setVolume('effects', 7);
  A.setVolume('nope', 0.5);
  out.push(`muted play ${A.play('effects', 'sfx.xp')}`);
  A.setMuted(true);
  env.advance(1000);
  mark('muted');
  A.setMuted(false);
  A.setVolume('effects', 0.65);
  out.push(`voiceTest ${A.voiceTest()} again ${A.voiceTest()} voiceActive ${A.voiceActive}`);
  env.advance(3000);
  mark('voice test');
  out.push(`playVoice ${await A.playVoice('https://example.org/x.mp3')}`);
  out.push(`enter ${A.enterScene('rp', 'restaurant')} unknown ${A.enterScene('rp2', 'cave')}`);
  env.advance(200);
  mark('entering the restaurant');
  out.push(`world sfx inside ${A.play('effects', 'sfx.xp')}`);
  env.advance(15000);
  for (const id of SCENE_SFX) out.push(`scene ${id} ${A.play('effects', id, { scene: true })}`);
  A.setScape(scape({ phase: 'night', season: 'winter', condition: 'snow', region: 'river' }));
  out.push(`scape inside ${JSON.stringify(A.scape)}`);
  out.push(`restart ${A.enterScene('rp', 'restaurant', { restart: true })}`);
  env.advance(10000);
  mark('in the restaurant');
  out.push(`exit other ${A.exitScene('rp9')} exit ${A.exitScene('rp')}`);
  env.advance(15000);
  mark('back outside');
  env.hide(true);
  env.advance(2000);
  mark('hidden');
  env.hide(false);
  env.advance(2000);
  mark('visible');
  out.push(`levels ${JSON.stringify(A.levels())}`);
  A.deactivate();
  env.advance(1000);
  mark('deactivated');
  out.push(`reactivate ${await A.activate()}`);
  env.advance(5000);
  A.dispose();
  env.advance(6000);
  mark('disposed');
  const noise = env.buffers.map((b) =>
    createHash('sha1').update(Buffer.from(b.data.buffer)).digest('hex').slice(0, 12),
  );
  out.push(`buffers ${noise.join(' ')}`);
  return out;
}

/** One run of the script: `make` builds the engine, `scapeOf` gives its soundscape resolver. */
const runOne = async (make, scapeOf, prestore = {}) => {
  const env = makeEnv();
  for (const [k, v] of Object.entries(prestore)) env.store.set(k, v);
  const A = make(env);
  const out = await script(env, A, scapeOf(A));
  return { out, log: env.log };
};

let failures = 0;
const compare = (label, a, b) => {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++)
    if (a[i] !== b[i]) {
      failures++;
      console.log(`DIFF ${label} at ${i}:\n  prototype: ${a[i]}\n  port:      ${b[i]}`);
      console.log(`  before: ${a.slice(Math.max(0, i - 4), i).join(' | ')}`);
      return;
    }
  console.log(`same ${label} (${n} entries)`);
};

const SETTINGS = [
  {},
  { 'pod.design-lab.audio-optin.v1': '1' },
  {
    'pod.audio-settings.v1': JSON.stringify({
      version: 1,
      muted: true,
      volumes: { music: 0.2, voice: 0, effects: 2 },
    }),
  },
];
for (const [i, pre] of SETTINGS.entries()) {
  const p = await runOne(prototypeEngine, (A) => A.soundscape, pre);
  const q = await runOne(portEngine, () => portScape, pre);
  compare(`run ${i} calls`, p.log, q.log);
  compare(`run ${i} results`, p.out, q.out);
}

// The resolver for every situation.
{
  const env = makeEnv();
  const proto = prototypeEngine(env);
  const a = [],
    b = [];
  for (const phase of ['dawn', 'day', 'dusk', 'night', undefined])
    for (const season of ['spring', 'summer', 'autumn', 'winter', undefined])
      for (const condition of [
        'sunny',
        'cloudy',
        'rain',
        'snow',
        'wind',
        'fog',
        'storm',
        undefined,
      ])
        for (const region of ['village', 'fields', 'river', 'town', 'camp', undefined]) {
          const c = { phase, season, condition, region };
          a.push(JSON.stringify(proto.soundscape(c)));
          b.push(JSON.stringify(portScape(c)));
        }
  compare('soundscape', a, b);
}
// The saved settings, read back.
{
  const raws = [
    null,
    '',
    'x',
    '5',
    '"s"',
    'null',
    '[]',
    '{}',
    '{"version":2}',
    '{"version":1}',
    '{"version":1,"muted":"yes","volumes":{"music":-1,"ambience":0.3,"voice":1.5,"effects":null}}',
    '{"version":1,"muted":true,"volumes":{"music":0,"ambience":1,"effects":0.5,"voice":0.25}}',
  ];
  const a = [],
    b = [];
  for (const raw of raws) {
    const env = makeEnv();
    if (raw !== null) env.store.set('pod.audio-settings.v1', raw);
    a.push(JSON.stringify(prototypeEngine(env).getSettings()));
    b.push(JSON.stringify(parseAudioSettings(raw)));
  }
  compare('saved settings', a, b);
}
console.log(failures ? `${failures} difference(s)` : 'the engines match');
process.exitCode = failures ? 1 : 0;
