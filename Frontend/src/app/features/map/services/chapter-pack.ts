import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';

/**
 * The educational team's content pack for the chapters' teaching pages, if one is loaded (the prototype's
 * window.POD_CONTENT_PACK: { chapters: { l1: {…}, … } }). It is never trusted as it comes: resolveContent()
 * (core/domain/map/chapter-content.ts) takes a chapter from it only when it is well formed, and the page shows only
 * what is approved and sourced; everything else stays the pending placeholder.
 *
 * Proposed hand-over point for the backend: once chapters are served by the API, provide this token from the service
 * that loads them. Nothing else on the page changes.
 */
export const CHAPTER_PACK = new InjectionToken<unknown>('CHAPTER_PACK', {
  providedIn: 'root',
  factory: (): unknown =>
    (inject(DOCUMENT).defaultView as (Window & { POD_CONTENT_PACK?: unknown }) | null)
      ?.POD_CONTENT_PACK,
});
