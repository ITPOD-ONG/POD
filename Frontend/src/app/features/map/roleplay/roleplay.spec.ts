import { createRoleplay, evaluate } from './engine';
import { CANCEL, clock, EASE, esc, M, sleep, startClock, stopClock, tw } from './kernel';
import { mamaManu } from './scenario-mama-manu';
import { load, save, STORE_KEY } from './store';

describe('the roleplay kernel', () => {
  afterEach(() => {
    stopClock();
    clock.instant = false;
  });

  it('composes, inverts and applies 2D matrices', () => {
    const m = M.mul(M.t(10, 5), M.r(90));
    const [x, y] = M.ap(m, 1, 0);
    expect(x).toBeCloseTo(10, 10);
    expect(y).toBeCloseTo(6, 10);
    const back = M.ap(M.inv(m), x, y);
    expect(back[0]).toBeCloseTo(1, 10);
    expect(back[1]).toBeCloseTo(0, 10);
    expect(M.str(M.s(2))).toBe('matrix(2 0 0 2 0 0)');
    expect(M.dec(M.mul(M.t(3, 4), M.r(30))).r).toBeCloseTo(30, 10);
  });

  it('eases from 0 to 1, and lands tweens and sleeps at once when the clock is instant or stopped', async () => {
    for (const f of Object.values(EASE)) {
      expect(f(0)).toBeCloseTo(0, 10);
      expect(f(1)).toBeCloseTo(1, 2);
    }
    const o = { x: 0 };
    await tw(o, { x: 5 }, 300);
    expect(o.x).toBe(5);
    clock.instant = true;
    startClock();
    await tw(o, { x: 9 }, 300);
    await sleep(1000);
    expect(o.x).toBe(9);
    expect(esc('<a href="x">&\'')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    expect(CANCEL).toBeInstanceOf(Error);
  });
});

describe('the roleplay progress', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reads only what it wrote: done counts with dates, the brand and the translation', () => {
    expect(load()).toEqual({ v: 1, done: {}, brand: null, tr: false });
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        v: 1,
        done: {
          'mama-manu': { n: 2, at: '2026-12-18' },
          'BAD KEY': { n: 1, at: '2026-12-18' },
          other: { n: 0 },
          late: { n: 3, at: 'yesterday' },
        },
        brand: 'neutral',
        tr: true,
      }),
    );
    expect(load()).toEqual({
      v: 1,
      done: { 'mama-manu': { n: 2, at: '2026-12-18' }, late: { n: 3, at: '' } },
      brand: 'neutral',
      tr: true,
    });
    localStorage.setItem(STORE_KEY, '{"v":2}');
    expect(load().done).toEqual({});
    localStorage.setItem(STORE_KEY, 'not json');
    expect(load().brand).toBeNull();
    save({ v: 1, done: { x: { n: 1, at: '' } }, brand: 'concept', tr: false });
    expect(load().brand).toBe('concept');
  });
});

describe('the roleplay controller', () => {
  const flush = async (ms = 30) => {
    for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, ms));
  };
  let mount: HTMLElement;
  beforeEach(() => {
    localStorage.clear();
    mount = document.createElement('div');
    mount.id = 'pod-overlay';
    document.body.append(mount);
  });
  afterEach(() => {
    mount.remove();
    stopClock();
  });

  function make(lang: 'hu' | 'ro' | 'en' = 'hu', lab = false) {
    const host = { toast: vi.fn(), openTalk: vi.fn(), closeOverlay: vi.fn() };
    const holder: { rp: ReturnType<typeof createRoleplay> | null } = { rp: null };
    const rp = createRoleplay(
      {
        host,
        lang: () => lang,
        calm: () => true,
        detail: () => 'rich',
        avatar: () => null,
        audio: null,
        query: () => new URLSearchParams(),
        lab: () => lab,
        openOverlay: vi.fn(),
        focusDock: vi.fn(),
      },
      [
        mamaManu({
          brandKey: () => holder.rp?.brandKey() ?? 'concept',
          caption: (l) => holder.rp?.caption(l),
          order: () => holder.rp?.order() ?? null,
        }),
      ],
    );
    holder.rp = rp;
    return { rp, host };
  }
  const key = (k: string) => {
    (document.activeElement ?? mount).dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
  };

  it('evaluates an answer by its stable id', () => {
    const step = { accept: ['b'], options: [{ id: 'a' }, { id: 'b' }] };
    expect(evaluate(step, 'b')).toEqual({ ok: true, known: true });
    expect(evaluate(step, 'a')).toEqual({ ok: false, known: true });
    expect(evaluate(step, 'z')).toEqual({ ok: false, known: false });
  });

  it('plays the whole restaurant conversation in calm mode, with a miss, and records it once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { rp } = make();
    rp.open();
    rp.overlay(mount);
    await flush();
    expect(mount.querySelector('.rp-hub #rp-hub-title')?.textContent).toBe('Beszélgetés Podival');
    expect(mount.querySelector('.rp-card h3')?.textContent).toBe('1. beszélgetés — Gyorsétterem');
    mount.querySelector<HTMLElement>('[data-rp="start"]')?.click();
    await flush();
    expect(rp.state()).toBe('awaiting');
    expect(mount.querySelectorAll('.rp-opt')).toHaveLength(3);
    // a miss: a tip, the option tagged, the step kept
    key('a');
    await flush();
    expect(rp.state()).toBe('retry');
    expect(mount.querySelector('.rp-tip')?.hasAttribute('hidden')).toBe(false);
    for (const k of ['b', 'b', 'a', 'b', 'c', 'a']) {
      key(k);
      await flush();
    }
    expect(rp.state()).toBe('completed');
    expect(mount.querySelector('#rp-done-title')?.textContent).toBe(
      'Sikerült! Már tudsz románul ételt rendelni egy gyorsétteremben.',
    );
    expect(mount.querySelectorAll('.rp-phrases li')).toHaveLength(6);
    expect(load().done['mama-manu']?.n).toBe(1);
    // nothing in the choreography failed and fell back
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('asks before leaving a conversation, and stops everything when the overlay closes', async () => {
    const { rp, host } = make('ro');
    rp.open();
    rp.overlay(mount);
    await flush();
    mount.querySelector<HTMLElement>('[data-rp="start"]')?.click();
    await flush();
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    rp.onEscCapture(esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(mount.querySelector('.rp-confirm')?.hasAttribute('hidden')).toBe(false);
    expect(mount.querySelector('#rp-confirm-q')?.textContent).toBe('Ieși din scenă?');
    mount.querySelector<HTMLElement>('[data-rp="exit"]')?.click();
    await flush();
    expect(rp.state()).toBe('select');
    expect(mount.querySelector('.rp-hub')).not.toBeNull();
    mount.querySelector<HTMLElement>('[data-rp="legacy"]')?.click();
    expect(host.openTalk).toHaveBeenCalledWith('rp-legacy-return');
    mount.querySelector('.rp-root')?.remove();
    rp.hostClosed();
    expect(clock.running).toBe(false);
  });

  it('keeps the venue switch out of the learner’s hub; the internal view has it', async () => {
    const learner = make();
    learner.rp.open();
    learner.rp.overlay(mount);
    await flush();
    expect(mount.querySelector('.rp-hub')).not.toBeNull();
    expect(mount.querySelector('.rp-lab')).toBeNull();
    expect(mount.querySelector('[data-rp="brand"], [data-rp="labreset"]')).toBeNull();
    mount.querySelector('.rp-root')?.remove();
    learner.rp.hostClosed();

    const internal = make('hu', true);
    internal.rp.open();
    internal.rp.overlay(mount);
    await flush();
    expect(mount.querySelectorAll('.rp-lab [data-rp="brand"]')).toHaveLength(2);
    expect(mount.querySelector('[data-rp="labreset"]')).not.toBeNull();
    mount.querySelector('.rp-root')?.remove();
    internal.rp.hostClosed();
  });

  it('is in English with the English interface: the card, a step’s options, the tip and the end', async () => {
    const hungarian = /[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/u;
    const { rp } = make('en');
    rp.open();
    rp.overlay(mount);
    await flush();
    expect(mount.querySelector('.rp-card h3')?.textContent).toBe(
      'Conversation 1 — Fast-food restaurant',
    );
    expect(mount.querySelector('.rp-card-kicker')?.textContent).toBe('Situation practice');
    expect(mount.querySelector('.rp-card-note')?.textContent).toContain('concept venue name');
    expect(mount.querySelector('.rp-hub')?.textContent).not.toMatch(hungarian);
    mount.querySelector<HTMLElement>('[data-rp="start"]')?.click();
    await flush();
    // What a Romanian line means is given in English, and marked as English.
    const meaning = mount.querySelector('.rp-opt .rp-opt-tr');
    expect(meaning?.getAttribute('lang')).toBe('en');
    expect(meaning?.textContent).toBe('Good afternoon, a shawarma would be nice.');
    expect(mount.querySelector('.rp-opt .rp-opt-ro')?.getAttribute('lang')).toBe('ro');
    key('a');
    await flush();
    expect(mount.querySelector('.rp-tip')?.textContent).toContain('This can be understood');
    for (const k of ['b', 'b', 'a', 'b', 'c', 'a']) {
      key(k);
      await flush();
    }
    expect(mount.querySelector('#rp-done-title')?.textContent).toBe(
      'You did it! You can now order food in Romanian at a fast-food restaurant.',
    );
    expect(mount.querySelector('.rp-phrases small')?.getAttribute('lang')).toBe('en');
    expect(mount.querySelector('.rp-scene')?.textContent).not.toMatch(hungarian);
    mount.querySelector('.rp-root')?.remove();
    rp.hostClosed();
  });

  it('gives no meaning under the Romanian lines with the Romanian interface', async () => {
    const { rp } = make('ro');
    rp.open();
    rp.overlay(mount);
    await flush();
    mount.querySelector<HTMLElement>('[data-rp="start"]')?.click();
    await flush();
    const meaning = mount.querySelector('.rp-opt .rp-opt-tr');
    expect(meaning?.textContent).toBe('');
    expect(meaning?.hasAttribute('lang')).toBe(false);
    mount.querySelector('.rp-root')?.remove();
    rp.hostClosed();
  });
});
