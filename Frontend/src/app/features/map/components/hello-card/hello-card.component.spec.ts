import { ComponentRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { clean, DEFAULT } from '../../art/avatar';
import { HelloCardComponent } from './hello-card.component';

describe('HelloCardComponent', () => {
  let fixture: ComponentFixture<HelloCardComponent>;
  let ref: ComponentRef<HelloCardComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(HelloCardComponent);
    ref = fixture.componentRef;
    ref.setInput('lang', 'hu');
    ref.setInput('time', 'night');
    ref.setInput('podi', 'yawn');
    ref.setInput('podiStage', 3);
    ref.setInput('cleared', 3);
    ref.setInput('pokes', 0);
    ref.setInput('avatar', clean(DEFAULT));
    ref.setInput('gear', 'rain');
    ref.setInput('name', 'Bence');
    ref.setInput('line', 'Következő: Család');
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it("greets the learner with Podi's line and what the world is doing to Podi", () => {
    expect(element.querySelector('.w-hello .a-kicker')?.textContent).toBe('Szia, Bence!');
    expect(element.querySelector('.a-kicker svg')).not.toBeNull();
    expect(element.querySelector('.a-msg')?.textContent).toBe('Következő: Család');
    expect(element.querySelector('.w-podictx')?.textContent).toBe(
      'Podi ásít, de éjjel is szívesen tanul veled.',
    );
    expect([...(element.querySelector('.w-pctx')?.classList ?? [])].sort()).toEqual([
      'pc-yawn',
      'w-pctx',
    ]);
    expect(element.querySelector('.w-pctx .w-pcue.is-yawn svg')).not.toBeNull();
  });

  it("shows Podi's growth: one pip per form and the lessons to the next", () => {
    const pips = [...element.querySelectorAll('.w-grow-pips i')].map((i) =>
      i.getAttribute('class'),
    );
    expect(pips).toEqual(['is-past', 'is-past', 'is-past', 'is-now', '', '']);
    expect(element.querySelector('.w-grow > span:last-child')?.textContent).toBe(
      'Podi: Sárkányfióka · még 2 lecke a következő növekedésig',
    );
  });

  it('dresses the character for the weather and draws Podi still until pressed', () => {
    expect(element.querySelector('.w-hello-av svg')?.getAttribute('class')).toContain(
      'avatar-anim-idle',
    );
    expect(element.querySelector('.w-hello-av')?.innerHTML).toContain('umbrella');
    expect(element.querySelector('.w-poke svg.dragon')?.getAttribute('class')).toContain(
      'podi-anim-wave',
    );
  });

  it('answers each press with the next animation, happily', async () => {
    const poke = vi.fn();
    ref.instance.poke.subscribe(poke);
    element.querySelector<HTMLButtonElement>('.w-poke')?.click();
    expect(poke).toHaveBeenCalledTimes(1);
    ref.setInput('pokes', 1);
    await fixture.whenStable();
    expect(element.querySelector('.w-poke svg.dragon')?.getAttribute('class')).toContain(
      'podi-anim-nod',
    );
    expect(element.querySelector('.w-hello-av svg')?.getAttribute('class')).toContain(
      'avatar-anim-wave',
    );
    expect(element.querySelector('.w-poke')?.getAttribute('aria-label')).toBe('Integess Podinak');
  });

  it('leaves out the context line when Podi has nothing special to do, and says when Podi is grown', async () => {
    ref.setInput('podi', 'idle');
    ref.setInput('podiStage', 5);
    ref.setInput('cleared', 9);
    await fixture.whenStable();
    expect(element.querySelector('.w-podictx')).toBeNull();
    expect(element.querySelector('.w-pcue')).toBeNull();
    expect(element.querySelector('.w-grow > span:last-child')?.textContent).toBe(
      'Podi: Szárnyas sárkány · teljesen kifejlődött',
    );
  });

  it("words the seasonal states (the owner's copy), in both languages", async () => {
    ref.setInput('podi', 'bloom');
    await fixture.whenStable();
    expect(element.querySelector('.w-podictx')?.textContent).toBe(
      'Podi a virágokat szagolgatja. Jöhet egy lecke?',
    );
    expect(element.querySelector('.w-pcue.is-bloom svg circle')).not.toBeNull();
    ref.setInput('podi', 'leaf');
    ref.setInput('lang', 'ro');
    await fixture.whenStable();
    expect(element.querySelector('.w-podictx')?.textContent).toBe(
      'Podi se joacă printre frunze, dar e mereu gata de o lecție.',
    );
  });
});
