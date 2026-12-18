import { clean, DEFAULT } from './avatar';
import { markerArt } from './marker';

const art = (stage: number, podi: Parameters<typeof markerArt>[0]['podi'] = 'idle') => {
  const host = document.createElement('div');
  host.innerHTML = markerArt({ stage, podi, avatar: clean(DEFAULT), gear: 'sunny' });
  return host;
};

describe('the learner marker', () => {
  it('has the learner carry the egg forms', () => {
    for (const stage of [0, 1, 2]) {
      const m = art(stage);
      expect(m.querySelector('.w-duo')?.className).toBe(
        `w-duo ds-${String(stage)} mv-${['hands', 'arms', 'carry'][stage] ?? ''}`,
      );
      expect(m.querySelector('.w-av .w-carry svg.dragon')).not.toBeNull();
      expect(m.querySelector('.w-podi')).toBeNull();
    }
  });

  it('has Podi walk beside from the hatchling on, with the living world cue', () => {
    const m = art(4, 'snowplay');
    expect(m.querySelector('.w-carry')).toBeNull();
    expect(m.querySelector('.w-podi')?.className).toBe('w-podi pc-snowplay');
    expect(m.querySelector('.w-podi svg.dragon')?.getAttribute('height')).toBe('48');
    expect(m.querySelector('.w-pcue.is-snowplay')).not.toBeNull();
    expect(m.querySelector('.marker-shadow.w-mshadow')).not.toBeNull();
  });

  it('lets the learner ride the winged form', () => {
    const m = art(5, 'sunny');
    expect(m.querySelector('.w-duo')?.classList.contains('mv-ride')).toBe(true);
    expect(m.querySelector('.w-podi svg.dragon')?.getAttribute('height')).toBe('58');
    expect(m.querySelectorAll('svg.avatar').length).toBe(2);
  });
});
