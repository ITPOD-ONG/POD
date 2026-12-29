import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { ProgressSyncService } from '../../../core/services/progress-sync.service';
import { createRoleplay, type Roleplay } from '../roleplay/engine';
import { mamaManu } from '../roleplay/scenario-mama-manu';
import { onWrite } from '../roleplay/store';
import { MapAudioService } from './map-audio.service';
import { MapStore } from './map-store.service';

/*
 * The roleplay of a map visit ("Beszélgetés Podival" / "Conversații cu Podi"; the prototype's PODRP and its host
 * integration in book.js): the dock's Podi button opens the hub, whose card starts the Mama Manu scene. The engine
 * (features/map/roleplay) is an imperative island, as in the prototype: its interface is a DOM layer the engine updates
 * frame by frame, kept in one persistent root that the overlay component hosts. This service links it to the page:
 * the language, calm mode, the toast, Talk, the learner's look, the detail level and the sound. Nothing it does touches
 * the map's progress, XP or bridge. Its own completions go to the account each time they are written (D-039). Provided
 * by the map page; the scene stops with it.
 */
@Injectable()
export class MapRoleplayService {
  readonly #document = inject(DOCUMENT);
  readonly #store = inject(MapStore);
  readonly #audio = inject(MapAudioService);
  /** The page's own close (it draws the page again when needed and returns focus), set by the page. */
  #close: (() => void) | null = null;
  readonly #rp: Roleplay;

  constructor() {
    const doc = this.#document,
      store = this.#store;
    const holder: { rp: Roleplay | null } = { rp: null };
    const scenario = mamaManu({
      brandKey: () => holder.rp?.brandKey() ?? 'concept',
      caption: (line) => holder.rp?.caption(line),
      order: () => holder.rp?.order() ?? null,
    });
    this.#rp = createRoleplay(
      {
        host: {
          toast: (text) => {
            store.showToast(text);
          },
          openTalk: (focusId) => {
            this.detach();
            store.openTalk(focusId);
          },
          closeOverlay: () => {
            this.#close?.();
          },
        },
        lang: () => store.lang(),
        calm: () => store.reduced(),
        detail: () => store.detail(),
        avatar: () => store.avatar(),
        audio: this.#audio.roleplayAudio(),
        query: () => new URLSearchParams(doc.location.search),
        lab: () => store.lab,
        openOverlay: () => {
          store.openRoleplay();
        },
        focusDock: () => {
          [...doc.querySelectorAll<HTMLElement>('.w-world [data-action="rphub"]')]
            .find((b) => b.getClientRects().length)
            ?.focus({ preventScroll: true });
        },
      },
      [scenario],
    );
    holder.rp = this.#rp;
    const rp = this.#rp;
    const view = doc.defaultView;
    const onEsc = (e: KeyboardEvent): void => {
      rp.onEscCapture(e);
    };
    const onVisibility = (): void => {
      rp.visibility(doc.hidden);
    };
    const sync = inject(ProgressSyncService);
    onWrite((progress) => {
      sync.push('roleplay', progress);
    });
    view?.addEventListener('keydown', onEsc, true);
    doc.addEventListener('visibilitychange', onVisibility);
    inject(DestroyRef).onDestroy(() => {
      view?.removeEventListener('keydown', onEsc, true);
      doc.removeEventListener('visibilitychange', onVisibility);
      onWrite(null);
      rp.dispose();
    });
  }

  /** The page's close of the overlay (exit to the map uses it). */
  connect(close: () => void): void {
    this.#close = close;
  }

  /** The dock's Podi button: the hub (and, once, the scene the address names). */
  open(): void {
    this.#rp.open();
  }

  /** The overlay was drawn: the roleplay's root goes into `mount` (again after a redraw, without restarting). */
  overlay(mount: HTMLElement): void {
    this.#rp.overlay(mount);
  }

  /** The overlay's content is replaced or cleared (core.js renderOverlay()): the root leaves the page. */
  detach(): void {
    this.#document.querySelector('#pod-overlay .rp-root')?.remove();
  }

  /** Any overlay closed (book.js afterClose()): if it was the roleplay's, its scene stops. */
  hostClosed(): void {
    this.detach();
    this.#rp.hostClosed();
  }

  /** The controller's state (select, intro, awaiting, …). */
  state(): string {
    return this.#rp.state();
  }
}
