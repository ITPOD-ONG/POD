import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

/** The POD logo (shared/core.js logo()); "POD" in text when the image cannot load. */
@Component({
  selector: 'pod-brand-logo',
  templateUrl: './brand-logo.component.html',
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandLogoComponent {
  /** 'icon': the square mark; 'full': the logo with the name. */
  readonly kind = input<'icon' | 'full'>('full');
  readonly height = input.required<number>();

  protected readonly failed = signal(false);
  protected readonly style = computed(() => `height:${String(this.height())}px`);

  protected fail(): void {
    this.failed.set(true);
  }
}
