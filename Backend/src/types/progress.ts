/** The areas of the app that save progress, each as one document per account. */
export const PROGRESS_SCOPES = ['map', 'lesson', 'roleplay'] as const;
export type ProgressScope = (typeof PROGRESS_SCOPES)[number];
export type ProgressDocument = Record<string, unknown>;
