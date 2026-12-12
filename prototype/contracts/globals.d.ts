/**
 * POD Design Lab · Opus prototype · the browser globals the prototype's own scripts publish. Types only; see storage.d.ts
 * for what that means here. The shared runtime (../shared/*.js: POD, AVATAR, PODWEATHER, …) is not described here.
 */
import type { PodAudio } from './audio';
import type { PodBook } from './podbook';
import type { PodRoleplay } from './roleplay';

declare global {
  interface Window {
    /** app/namespace.js: loaded first, frozen. */
    readonly PODBOOK: PodBook;
    /** audio.js. */
    PODAUDIO?: PodAudio;
    /** roleplay/rp-engine.js: present only once the whole roleplay engine has loaded. */
    PODRP?: PodRoleplay;
  }
}

export {};
