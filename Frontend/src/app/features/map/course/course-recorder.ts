import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';

/**
 * The device's microphone, for the learner to hear themselves (Phase 10, D-061). It records only when the learner
 * asks, keeps the sound in the page's memory and nowhere else: nothing is uploaded, stored or scored. Stopping or
 * cancelling a take releases the microphone at once.
 */
export type CourseTake = Readonly<{
  /** Ends the take and gives its sound; the microphone is released. */
  stop: () => Promise<Blob>;
  /** Drops the take; the microphone is released. */
  cancel: () => void;
}>;
export type CourseRecorder = Readonly<{
  /** Whether this browser can record at all (it may still refuse when asked). */
  supported: () => boolean;
  /** Asks for the microphone and starts a take. Rejects when the learner or the browser says no. */
  start: () => Promise<CourseTake>;
}>;

export const COURSE_RECORDER = new InjectionToken<CourseRecorder>('COURSE_RECORDER', {
  providedIn: 'root',
  factory: () => {
    const win = inject(DOCUMENT).defaultView;
    const media = (): MediaDevices | undefined => win?.navigator.mediaDevices;
    return {
      supported: () =>
        !!win &&
        typeof media()?.getUserMedia === 'function' &&
        typeof win.MediaRecorder === 'function',
      start: async () => {
        const devices = media();
        if (!win || !devices || typeof win.MediaRecorder !== 'function')
          throw new Error('unsupported');
        const stream = await devices.getUserMedia({ audio: true });
        const release = (): void => {
          for (const track of stream.getTracks()) track.stop();
        };
        let recorder: MediaRecorder;
        try {
          recorder = new win.MediaRecorder(stream);
        } catch (error) {
          release();
          throw error;
        }
        const chunks: Blob[] = [];
        recorder.addEventListener('dataavailable', (event) => {
          if (event.data.size) chunks.push(event.data);
        });
        recorder.start();
        return {
          stop: () =>
            new Promise<Blob>((resolve) => {
              const done = (): void => {
                release();
                resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
              };
              if (recorder.state === 'inactive') {
                done();
                return;
              }
              recorder.addEventListener('stop', done, { once: true });
              recorder.stop();
            }),
          cancel: () => {
            try {
              if (recorder.state !== 'inactive') recorder.stop();
            } catch {
              /* already stopped */
            }
            release();
          },
        };
      },
    };
  },
});
