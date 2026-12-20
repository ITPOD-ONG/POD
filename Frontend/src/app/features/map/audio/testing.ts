/*
 * A small stand-in for the Web Audio API in unit tests (jsdom has none): every node accepts the engine's calls, and the
 * context counts the oscillators and noise sources started, so a test can tell whether a sound played.
 */
type Counts = { oscillators: number; noises: number; contexts: number };

class FakeParam {
  value = 0;
  setValueAtTime(): void {
    /* recorded nowhere */
  }
  linearRampToValueAtTime(): void {
    /* recorded nowhere */
  }
  exponentialRampToValueAtTime(): void {
    /* recorded nowhere */
  }
  setTargetAtTime(): void {
    /* recorded nowhere */
  }
  cancelScheduledValues(): void {
    /* recorded nowhere */
  }
  cancelAndHoldAtTime(): void {
    /* recorded nowhere */
  }
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  detune = new FakeParam();
  Q = new FakeParam();
  pan = new FakeParam();
  playbackRate = new FakeParam();
  threshold = new FakeParam();
  knee = new FakeParam();
  ratio = new FakeParam();
  attack = new FakeParam();
  release = new FakeParam();
  type = '';
  loop = false;
  fftSize = 0;
  onended: (() => void) | null = null;
  connect(): void {
    /* no graph */
  }
  disconnect(): void {
    /* no graph */
  }
  start(): void {
    /* silent */
  }
  stop(): void {
    /* silent */
  }
  getFloatTimeDomainData(buf: Float32Array): void {
    buf.fill(0);
  }
}

/** Installs a fake AudioContext on `win` and returns the counts of what it was asked to play. */
export function installFakeAudio(win: Window): Counts {
  const counts: Counts = { oscillators: 0, noises: 0, contexts: 0 };
  class FakeContext {
    sampleRate = 100;
    currentTime = 0;
    state = 'suspended';
    destination = new FakeNode();
    constructor() {
      counts.contexts++;
    }
    resume(): Promise<void> {
      this.state = 'running';
      return Promise.resolve();
    }
    suspend(): Promise<void> {
      this.state = 'suspended';
      return Promise.resolve();
    }
    close(): Promise<void> {
      this.state = 'closed';
      return Promise.resolve();
    }
    createGain = () => new FakeNode();
    createBiquadFilter = () => new FakeNode();
    createStereoPanner = () => new FakeNode();
    createDynamicsCompressor = () => new FakeNode();
    createAnalyser = () => new FakeNode();
    createMediaElementSource = () => new FakeNode();
    createOscillator = () => {
      counts.oscillators++;
      return new FakeNode();
    };
    createBufferSource = () => {
      counts.noises++;
      const node: FakeNode & { buffer: unknown } = Object.assign(new FakeNode(), { buffer: null });
      return node;
    };
    createBuffer = (_channels: number, length: number, sampleRate: number) => {
      const data = new Float32Array(length);
      return { length, sampleRate, duration: length / sampleRate, getChannelData: () => data };
    };
  }
  Object.assign(win, { AudioContext: FakeContext });
  return counts;
}

/** Removes the fake again. */
export function removeFakeAudio(win: Window): void {
  delete (win as Window & { AudioContext?: unknown }).AudioContext;
}
