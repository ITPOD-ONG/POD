import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ArtDirective } from './art.directive';

@Component({
  imports: [ArtDirective],
  template: `<p>
      <b>a</b>
      @if (shown()) {
        <ng-container [podArt]="inline()" />
      }
      <i>z</i>
    </p>
    <span [podArt]="inline()"></span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
  readonly inline = signal('<svg class="x"><circle r="1"></circle></svg><em>e</em>');
  readonly shown = signal(true);
}

describe('ArtDirective', () => {
  it('puts the art inside an element, or in place of a container without a wrapper', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const p = element.querySelector('p');
    expect([...(p?.children ?? [])].map((c) => c.tagName.toLowerCase())).toEqual([
      'b',
      'svg',
      'em',
      'i',
    ]);
    expect(p?.querySelector('svg')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(element.querySelector('span')?.innerHTML).toBe(
      '<svg class="x"><circle r="1"></circle></svg><em>e</em>',
    );

    fixture.componentInstance.inline.set('<u>new</u>');
    await fixture.whenStable();
    expect([...(p?.children ?? [])].map((c) => c.tagName.toLowerCase())).toEqual(['b', 'u', 'i']);
    expect(element.querySelector('span')?.innerHTML).toBe('<u>new</u>');

    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect([...(p?.children ?? [])].map((c) => c.tagName.toLowerCase())).toEqual(['b', 'i']);
  });
});
