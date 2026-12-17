import { DOCUMENT } from '@angular/common';
import { afterRenderEffect, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Puts the map's generated artwork (an SVG string from features/map/art) into the page, unchanged.
 *
 * On an element it becomes the element's content. On an <ng-container> the art's nodes are placed where the container
 * stands, between their siblings, without a wrapper, so the markup stays exactly the prototype's.
 *
 * Only for markup built by the map's own art functions, which escape every piece of text they include; never pass
 * text from the learner or the API here without escaping it.
 */
@Directive({ selector: '[podArt]' })
export class ArtDirective {
  /** The artwork's markup. */
  readonly podArt = input.required<string>();

  readonly #host = inject<ElementRef<Node>>(ElementRef).nativeElement;
  readonly #document = inject(DOCUMENT);
  #nodes: ChildNode[] = [];
  #shown: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const node of this.#nodes) node.remove();
    });
    afterRenderEffect({
      write: () => {
        this.#show(this.podArt());
      },
    });
  }

  #show(markup: string): void {
    if (markup === this.#shown) return;
    this.#shown = markup;
    const host = this.#host;
    if (host instanceof Element) {
      host.innerHTML = markup;
      return;
    }
    for (const node of this.#nodes) node.remove();
    const template = this.#document.createElement('template');
    template.innerHTML = markup;
    this.#nodes = [...template.content.childNodes];
    host.parentNode?.insertBefore(template.content, host);
  }
}
