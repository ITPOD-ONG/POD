import { TestBed } from '@angular/core/testing';
import type { Term } from '../../../core/domain/course/types';
import { P01_SALUTURILE } from './content/p01-saluturile';
import { COURSE_PLAYER, CourseVoiceService, OWN_TAKE, type CoursePlayer } from './course-voice';

const term = (id: string): Term => {
  const t = P01_SALUTURILE.terms.find((x) => x.id === id);
  if (!t) throw new Error(id);
  return t;
};
const SALUT = term('P01L01T01'),
  PA = term('P01L01T02');

/** A player that plays nothing: it records what it was asked, and the test ends each recording by hand. */
function fakePlayer(state: ReturnType<CoursePlayer['state']> = 'on') {
  const log: string[] = [];
  const ends: ((played: boolean) => void)[] = [];
  let now = state;
  const player: CoursePlayer = {
    state: () => now,
    play: (src, ended) => {
      if (now !== 'on') return 'off';
      log.push(`play ${src}`);
      ends.push(ended);
      return 'playing';
    },
    stop: () => {
      log.push('stop');
    },
    enable: (then) => {
      log.push('enable');
      now = 'on';
      then();
    },
  };
  return { player, log, ends };
}
function voice(fake = fakePlayer()) {
  TestBed.configureTestingModule({
    providers: [CourseVoiceService, { provide: COURSE_PLAYER, useValue: fake.player }],
  });
  return { v: TestBed.inject(CourseVoiceService), ...fake };
}

describe('CourseVoiceService', () => {
  it('plays a term’s recording from the committed file, resolved against the app’s base address', () => {
    const { v, log } = voice();
    v.play(SALUT, 'ro');
    expect(log).toEqual([
      `play ${new URL('assets/P01_Saluturile/Lectia_01/01_salut.mp3', document.baseURI).href}`,
    ]);
    expect(v.playing()).toBe('P01L01T01');
    expect(v.problem()).toBeNull();
  });

  it('plays one recording at a time: a second one stops the first, and the first one’s end is ignored', () => {
    const { v, log, ends } = voice();
    v.play(SALUT, 'ro');
    v.play(PA, 'ro');
    expect(log.filter((l) => l === 'stop')).toHaveLength(1);
    expect(v.playing()).toBe('P01L01T02');
    ends[0]?.(true); // the stopped recording reports late
    expect(v.playing()).toBe('P01L01T02');
    ends[1]?.(true);
    expect(v.playing()).toBeNull();
    expect(v.problem()).toBeNull();
  });

  it('takes rapid taps on replay as one playback: nothing restarts, nothing queues, nothing overlaps', () => {
    const { v, log, ends } = voice();
    for (let i = 0; i < 6; i++) v.play(SALUT, 'ro');
    expect(log.filter((l) => l.startsWith('play'))).toHaveLength(1);
    expect(log.filter((l) => l === 'stop')).toHaveLength(0);
    expect(v.playing()).toBe('P01L01T01');
    // once it has played to its end, a tap plays it again: one tap, one playback
    ends[0]?.(true);
    expect(v.playing()).toBeNull();
    v.play(SALUT, 'ro');
    v.play(SALUT, 'ro');
    expect(log.filter((l) => l.startsWith('play'))).toHaveLength(2);
    expect(v.problem()).toBeNull();
  });

  it('stops when asked (the exercise changes, the lesson closes), and stops nothing when nothing plays', () => {
    const { v, log, ends } = voice();
    v.stop();
    expect(log).toEqual([]);
    v.play(SALUT, 'ro');
    v.stop();
    expect(v.playing()).toBeNull();
    expect(log.at(-1)).toBe('stop');
    ends[0]?.(false);
    expect(v.problem()).toBeNull(); // stopped on purpose is not a failure
  });

  it('says honestly that a recording did not play: it never pretends', () => {
    const { v, ends } = voice();
    v.play(SALUT, 'ro');
    ends[0]?.(false); // the browser refused, or the file did not load
    expect(v.playing()).toBeNull();
    expect(v.problem()).toBe('failed');
    // a new exercise starts clean
    v.clear();
    expect(v.problem()).toBeNull();
  });

  it('never plays a Romanian recording as Hungarian: there is none, and it says so', () => {
    const { v, log } = voice();
    expect(v.has(SALUT, 'ro')).toBe(true);
    expect(v.has(SALUT, 'hu')).toBe(false);
    v.play(SALUT, 'hu');
    expect(log).toEqual([]);
    expect(v.playing()).toBeNull();
    expect(v.problem()).toBe('missing');
    // nor a term whose recording is not in the manifest
    v.play({ ...SALUT, audio: { ro: 'P99L01T01.ro' } }, 'ro');
    expect(log).toEqual([]);
    expect(v.problem()).toBe('missing');
    // nor a recording of another language named under this one
    v.play({ ...SALUT, audio: { hu: 'P01L01T01.ro' } }, 'hu');
    expect(log).toEqual([]);
    expect(v.problem()).toBe('missing');
  });

  it('respects the sound settings: nothing plays while sound is off, and it plays once the learner turns it on', () => {
    const { v, log } = voice(fakePlayer('off'));
    expect(v.off()).toBe(true);
    v.play(SALUT, 'ro');
    expect(log).toEqual([]);
    expect(v.playing()).toBeNull();
    expect(v.problem()).toBe('off');
    v.enable(() => {
      v.play(SALUT, 'ro');
    });
    expect(log[0]).toBe('enable');
    expect(v.playing()).toBe('P01L01T01');
    expect(v.problem()).toBeNull();
  });

  it('drops a late "sound is on" when the lesson has moved on meanwhile', () => {
    const fake = fakePlayer('off');
    let late: (() => void) | undefined;
    const player: CoursePlayer = {
      ...fake.player,
      enable: (then) => {
        late = then;
      },
    };
    const { v } = voice({ ...fake, player });
    let played = 0;
    v.enable(() => played++);
    v.clear(); // the next exercise
    late?.();
    expect(played).toBe(0);
  });

  it('is silent without a player (the default): no recording, no error', () => {
    TestBed.configureTestingModule({ providers: [CourseVoiceService] });
    const v = TestBed.inject(CourseVoiceService);
    expect(v.off()).toBe(true);
    v.play(SALUT, 'ro');
    expect(v.playing()).toBeNull();
    expect(v.problem()).toBe('off');
  });

  describe('automatic playback (Phase 10.1): an exercise may start its recording once', () => {
    const plays = (log: string[]) => log.filter((l) => l.startsWith('play')).length;

    it('plays for an exercise the first time it is asked, and never again for the same exercise', () => {
      const { v, log, ends } = voice();
      expect(v.auto(7, SALUT, 'ro')).toBe(true);
      expect(plays(log)).toBe(1);
      // the exercise is drawn again, a signal changes, an answer is given, feedback appears: all ask again
      for (let i = 0; i < 20; i++) expect(v.auto(7, SALUT, 'ro')).toBe(false);
      expect(plays(log)).toBe(1);
      expect(log.filter((l) => l === 'stop')).toHaveLength(0); // and the one playing is not cut either
      // not after the recording has ended, and not for another word under the same exercise
      ends[0]?.(true);
      expect(v.auto(7, SALUT, 'ro')).toBe(false);
      expect(v.auto(7, PA, 'ro')).toBe(false);
      expect(plays(log)).toBe(1);
    });

    it('gives every exercise its own turn, one recording at a time', () => {
      const { v, log } = voice();
      v.auto(1, SALUT, 'ro');
      v.auto(2, PA, 'ro');
      // the same word again later is another exercise
      v.auto(3, SALUT, 'ro');
      expect(plays(log)).toBe(3);
      expect(log.filter((l) => l === 'stop')).toHaveLength(2);
      expect(v.playing()).toBe('P01L01T01');
    });

    it('counts a turn taken with the sound off: turning the sound on later replays nothing by itself', () => {
      const fake = fakePlayer('off');
      const { v, log } = voice(fake);
      expect(v.auto(4, SALUT, 'ro')).toBe(true);
      expect(v.problem()).toBe('off');
      fake.player.enable(() => undefined);
      expect(v.auto(4, SALUT, 'ro')).toBe(false);
      expect(plays(log)).toBe(0);
      // the learner's own tap still plays it
      v.play(SALUT, 'ro');
      expect(plays(log)).toBe(1);
    });

    it('lets the learner replay by hand whatever the exercise has had', () => {
      const { v, log, ends } = voice();
      v.auto(5, SALUT, 'ro');
      v.play(SALUT, 'ro'); // while it sounds: nothing more
      expect(plays(log)).toBe(1);
      ends[0]?.(true);
      v.play(SALUT, 'ro');
      expect(plays(log)).toBe(2);
    });

    it('starts afresh with a new lesson (reset), whose exercises are numbered from the start again', () => {
      const { v, log } = voice();
      v.auto(0, SALUT, 'ro');
      v.reset();
      expect(v.playing()).toBeNull();
      expect(v.auto(0, SALUT, 'ro')).toBe(true);
      expect(plays(log)).toBe(2);
    });
  });

  describe('the learner’s own take', () => {
    it('plays through the same single voice: the model stops, and the two never sound together', () => {
      const { v, log, ends } = voice();
      v.play(SALUT, 'ro');
      v.playTake('blob:take-1');
      expect(log).toEqual([expect.stringContaining('01_salut.mp3'), 'stop', 'play blob:take-1']);
      expect(v.playing()).toBe(OWN_TAKE);
      // the model stops the take in its turn
      v.play(SALUT, 'ro');
      expect(log.filter((l) => l === 'stop')).toHaveLength(2);
      expect(v.playing()).toBe('P01L01T01');
      ends[1]?.(false); // the stopped take reports late: not a failure
      expect(v.problem()).toBeNull();
    });

    it('is stopped by a second press, and plays again by a third', () => {
      const { v, log } = voice();
      v.playTake('blob:take-1');
      v.playTake('blob:take-1');
      expect(v.playing()).toBeNull();
      expect(log).toEqual(['play blob:take-1', 'stop']);
      v.playTake('blob:take-1');
      expect(v.playing()).toBe(OWN_TAKE);
    });

    it('ends by itself, and is silent while the sound is off', () => {
      const { v, ends } = voice();
      v.playTake('blob:take-1');
      ends[0]?.(true);
      expect(v.playing()).toBeNull();
      TestBed.resetTestingModule();
      const off = voice(fakePlayer('off'));
      off.v.playTake('blob:take-1');
      expect(off.log).toEqual([]);
      expect(off.v.problem()).toBe('off');
    });
  });
});
