import { z } from 'zod';
import { PROGRESS_SCOPES, type ProgressScope } from '../types/progress.ts';

// Saved progress is the app's own versioned document. The API checks that it is an object of the format the scope
// expects (its version marker); the app validates the content again when it reads it back.

export const ProgressParamsSchema = z.object({ scope: z.enum(PROGRESS_SCOPES) });

export const ProgressBodySchema = z.object({
  state: z.record(z.string(), z.unknown()),
  /** The revision the sender's copy was read at (0: nothing was saved); the save is refused if it is older. */
  baseRevision: z.int().nonnegative().optional(),
});

const VERSION_MARKERS: Readonly<Record<ProgressScope, z.ZodType>> = {
  map: z.looseObject({ v: z.literal(1) }),
  lesson: z.looseObject({ schemaVersion: z.int().positive() }),
  roleplay: z.looseObject({ v: z.literal(1) }),
};

/** Whether `state` carries the version marker of `scope`'s format. */
export function hasVersionMarker(scope: ProgressScope, state: unknown): boolean {
  return VERSION_MARKERS[scope].safeParse(state).success;
}
