import { parse } from 'csv-parse/sync';
import { z } from 'zod';

// Row schemas for the seven CSV templates (content/templates/README.md) and for content/world-structure.json.
// Field rules and transforms follow the former importer (src/content/importer.ts) so the same files import the same
// way; every column the templates define is typed here so nothing is lost on the way into PostgreSQL.

export const TEMPLATE_NAMES = [
  'lessons',
  'vocabulary',
  'exercises',
  'accepted_answers',
  'conversations',
  'conversation_steps',
  'audio_recording_manifest',
] as const;
export type TemplateName = (typeof TEMPLATE_NAMES)[number];
export type TemplateSources = Record<TemplateName, string>;

export const EVOLUTION_STAGES = [
  'intact_egg',
  'cracked_egg',
  'head_emerging',
  'legs_emerging',
  'baby_dragon',
  'juvenile_dragon',
  'small_wings',
  'rideable_dragon',
  'flight_dragon',
] as const;

const contentKey = z.string().regex(/^[a-z][a-z0-9_]*$/);
const version = z.string().regex(/^\d+\.\d+\.\d+$/);
const reviewStatus = z.enum(['draft', 'in_review', 'approved', 'rejected']);
const rightsStatus = z.enum(['pending', 'cleared', 'restricted']);
const checkStatus = z.enum(['pending', 'passed', 'failed']);
const difficulty = z.enum(['foundation', 'practice', 'challenge']);
const locale = z.enum(['ro', 'hu']);
const bool = z.enum(['true', 'false']).transform((value) => value === 'true');
const text = z.string().trim().min(1);
const required = z.string().min(1);
const free = z.string().default('');
/** A blank optional cell, or a column absent from the file, reads as null. */
const blankOr = <T extends z.ZodType>(schema: T) =>
  z
    .union([z.literal(''), schema])
    .optional()
    .transform((value) => (value === '' || value === undefined ? null : (value as z.output<T>)));
const positiveInt = z.coerce.number().int().positive();
const optionalBool = blankOr(z.enum(['true', 'false'])).transform((value) =>
  value === null ? null : value === 'true',
);
const punctuation = blankOr(z.enum(['exact', 'ignore_terminal']));
const timestamp = blankOr(z.iso.datetime({ offset: true }).or(z.iso.date()));

const common = {
  content_version: version,
  review_status: reviewStatus,
  is_example: bool,
  notes: free,
};

export const LessonRowSchema = z.object({
  lesson_id: contentKey,
  ...common,
  track_id: contentKey,
  level_id: blankOr(z.string()),
  sequence_no: blankOr(positiveInt),
  title_ro: required,
  title_hu: required,
  summary_ro: required,
  summary_hu: required,
  estimated_minutes: blankOr(positiveInt),
  prerequisite_lesson_ids: z.string(),
  hero_asset_id: free,
  reviewer_ro: free,
  reviewer_hu: free,
  rights_status: rightsStatus,
});

export const VocabularyRowSchema = z.object({
  vocabulary_id: contentKey,
  ...common,
  lesson_id: contentKey,
  sequence_no: blankOr(positiveInt),
  term_ro: text,
  term_hu: text,
  part_of_speech: free,
  gender_ro: free,
  plural_ro: free,
  example_ro: free,
  example_hu: free,
  image_asset_id: free,
  audio_asset_id: z.string(),
  reviewer_ro: free,
  reviewer_hu: free,
});

export const ExerciseRowSchema = z.object({
  exercise_id: contentKey,
  ...common,
  lesson_id: contentKey,
  sequence_no: positiveInt,
  exercise_type: z.enum([
    'single_choice',
    'typed_answer',
    'multiple_choice',
    'translation_hu_ro',
    'translation_ro_hu',
    'missing_words',
    'ordering',
    'matching',
    'vocabulary_recognition',
    'listening_comprehension',
    'contextual_dialogue',
  ]),
  instruction_ro: required,
  instruction_hu: required,
  prompt_ro: required,
  prompt_hu: required,
  choice_ids: z.string(),
  choice_texts_ro: z.string(),
  choice_texts_hu: z.string(),
  correct_choice_ids: z.string(),
  accepted_answer_group_id: z.string(),
  evaluation_rule: z.enum(['selected_ids', 'exact_normalized', 'ordered_ids', 'matched_pairs']),
  max_attempts: blankOr(positiveInt),
  audio_asset_id: z.string(),
  image_asset_id: free,
  feedback_correct_ro: required,
  feedback_correct_hu: required,
  feedback_incorrect_ro: required,
  feedback_incorrect_hu: required,
  reviewer_ro: free,
  reviewer_hu: free,
  vocabulary_ids: free,
  difficulty: blankOr(difficulty),
  right_ids: free,
  right_texts_ro: free,
  right_texts_hu: free,
  case_sensitive: optionalBool,
  punctuation_handling: punctuation,
});

export const AcceptedAnswerRowSchema = z.object({
  accepted_answer_id: contentKey,
  ...common,
  target_type: z.enum(['exercise', 'conversation_step']),
  target_id: contentKey,
  answer_group_id: contentKey,
  locale,
  answer_text: text,
  normalization_rule: z.literal('unicode_casefold_trim_punctuation'),
  is_primary: bool,
  feedback_explanation_ro: free,
  feedback_explanation_hu: free,
  reviewer_id: free,
  reviewed_at: timestamp,
});

export const ConversationRowSchema = z.object({
  conversation_id: contentKey,
  ...common,
  title_ro: text,
  title_hu: text,
  audience_group: z.enum(['child', 'teen', 'adult']),
  age_min: z.coerce.number().int().nonnegative(),
  age_max: blankOr(z.coerce.number().int().nonnegative()),
  track_id: contentKey,
  profession_id: free,
  activity_id: z.string(),
  initial_step_id: contentKey,
  estimated_minutes: blankOr(positiveInt),
  outfit_context_tags: free,
  audio_required: bool,
  reviewer_ro: free,
  reviewer_hu: free,
  rights_status: rightsStatus,
  world_id: blankOr(z.enum(['ro_zero', 'school', 'job'])),
  category: blankOr(z.string()),
  min_difficulty: blankOr(difficulty),
  max_difficulty: blankOr(difficulty),
});

export const ConversationStepRowSchema = z.object({
  conversation_step_id: contentKey,
  ...common,
  conversation_id: contentKey,
  sequence_no: blankOr(positiveInt),
  speaker_id: contentKey,
  step_type: z.enum(['dialogue', 'choice', 'typed_answer', 'explanation', 'completion']),
  text_ro: required,
  text_hu: required,
  hungarian_help: z.string(),
  choice_ids: z.string(),
  choice_texts_ro: z.string(),
  choice_texts_hu: z.string(),
  choice_next_step_ids: z.string(),
  next_step_id: z.string(),
  incorrect_next_step_id: z.string(),
  accepted_answer_group_id: z.string(),
  vocabulary_ids: z.string(),
  grammar_note_ro: z.string(),
  grammar_note_hu: z.string(),
  expression_id: free,
  gesture_id: free,
  audio_asset_id: z.string(),
  reviewer_ro: free,
  reviewer_hu: free,
  answer_locale: blankOr(locale),
  case_sensitive: optionalBool,
  punctuation_handling: punctuation,
});

export const AudioRowSchema = z.object({
  audio_asset_id: contentKey,
  ...common,
  content_type: z.enum(['lesson', 'vocabulary', 'exercise', 'conversation_step', 'ui']),
  content_id: contentKey,
  locale,
  voice_talent_id: free,
  voice_label: free,
  script_text: free,
  script_revision: blankOr(positiveInt),
  pronunciation_notes: free,
  recording_take: blankOr(positiveInt),
  source_filename: free,
  delivery_filename: required,
  audio_format: free,
  sample_rate_hz: blankOr(positiveInt),
  channels: blankOr(positiveInt),
  duration_seconds: blankOr(z.coerce.number().positive()),
  checksum_sha256: blankOr(z.string().regex(/^[0-9a-f]{64}$/)),
  rights_status: rightsStatus,
  release_id: z.string(),
  pronunciation_review_status: checkStatus,
  technical_review_status: checkStatus,
  reviewer_id: free,
  reviewed_at: timestamp,
});

export const ROW_SCHEMAS = {
  lessons: LessonRowSchema,
  vocabulary: VocabularyRowSchema,
  exercises: ExerciseRowSchema,
  accepted_answers: AcceptedAnswerRowSchema,
  conversations: ConversationRowSchema,
  conversation_steps: ConversationStepRowSchema,
  audio_recording_manifest: AudioRowSchema,
} as const;

/**
 * Typed optional columns the former importer ignored entirely. A malformed value there does not reject the file, as
 * before: it is reported as a warning and stored empty.
 */
export const LENIENT_COLUMNS: Readonly<Record<TemplateName, readonly string[]>> = {
  lessons: ['sequence_no', 'estimated_minutes'],
  vocabulary: ['sequence_no'],
  exercises: ['max_attempts'],
  accepted_answers: ['reviewed_at'],
  conversations: ['estimated_minutes'],
  conversation_steps: ['sequence_no'],
  audio_recording_manifest: [
    'script_revision',
    'recording_take',
    'sample_rate_hz',
    'channels',
    'duration_seconds',
    'checksum_sha256',
    'reviewed_at',
  ],
};

export type TemplateRows = { [K in TemplateName]: z.output<(typeof ROW_SCHEMAS)[K]>[] };
export type LessonRow = TemplateRows['lessons'][number];
export type VocabularyRow = TemplateRows['vocabulary'][number];
export type ExerciseRow = TemplateRows['exercises'][number];
export type AcceptedAnswerRow = TemplateRows['accepted_answers'][number];
export type ConversationRow = TemplateRows['conversations'][number];
export type ConversationStepRow = TemplateRows['conversation_steps'][number];
export type AudioRow = TemplateRows['audio_recording_manifest'][number];

const localized = z.object({ ro: text, hu: text });

export const WorldStructureSchema = z.object({
  worlds: z
    .array(
      z.object({
        key: z.enum(['ro_zero', 'school', 'job']),
        name: localized,
        available: z.boolean(),
        regions: z
          .array(
            z.object({
              key: contentKey,
              name: localized,
              unlockXp: z.number().int().nonnegative(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
  companionJourneys: z.array(
    z.object({
      key: contentKey,
      worldKey: contentKey,
      checkpoints: z
        .array(
          z.object({
            key: text,
            regionKey: text,
            stage: z.enum(EVOLUTION_STAGES),
            lessonKey: contentKey.nullable(),
          }),
        )
        .min(1),
    }),
  ),
  lessonPlacements: z.array(
    z.object({
      lessonKey: contentKey,
      worldKey: contentKey,
      regionKey: contentKey,
      xpReward: z.number().int().positive(),
      bridgeUnits: z.number().int().nonnegative(),
    }),
  ),
});
export type WorldStructure = z.output<typeof WorldStructureSchema>;

export class ContentValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Content validation failed:\n${issues.join('\n')}`);
    this.name = 'ContentValidationError';
    this.issues = issues;
  }
}

export type ParsedTemplates = { rows: TemplateRows; warnings: string[] };

/**
 * Parses and validates every template. Columns a template does not define are reported as warnings and ignored, as
 * the former importer ignored them. A malformed value in a LENIENT_COLUMNS column is a warning; any other missing
 * required column or invalid value is an error.
 */
export function parseTemplates(sources: TemplateSources): ParsedTemplates {
  const issues: string[] = [];
  const warnings: string[] = [];
  const rows: Partial<Record<TemplateName, unknown[]>> = {};
  for (const name of TEMPLATE_NAMES) {
    const schema = ROW_SCHEMAS[name];
    let records: Record<string, string>[];
    try {
      records = parse(sources[name], {
        columns: true,
        skip_empty_lines: true,
        bom: true,
        trim: false,
      });
    } catch (error) {
      issues.push(`${name}.csv: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }
    const known = new Set(Object.keys(schema.shape));
    const unknown = Object.keys(records[0] ?? {}).filter((column) => !known.has(column));
    if (unknown.length) warnings.push(`${name}.csv: ignored unknown columns ${unknown.join(', ')}`);
    const lenient = new Set(LENIENT_COLUMNS[name]);
    const parsed: unknown[] = [];
    records.forEach((record, index) => {
      const where = `${name}.csv row ${String(index + 2)}`;
      let result = schema.safeParse(record);
      if (!result.success) {
        const columns = result.error.issues.map(({ path }) => String(path[0] ?? ''));
        if (columns.every((column) => lenient.has(column))) {
          const cleared = { ...record };
          for (const column of new Set(columns)) {
            warnings.push(
              `${where}: ${column} "${record[column] ?? ''}" is malformed; stored empty`,
            );
            cleared[column] = '';
          }
          result = schema.safeParse(cleared);
        }
      }
      if (result.success) parsed.push(result.data);
      else
        for (const issue of result.error.issues) {
          issues.push(`${where}: ${issue.path.join('.') || 'row'}: ${issue.message}`);
        }
    });
    rows[name] = parsed;
  }
  if (issues.length) throw new ContentValidationError(issues);
  return { rows: rows as TemplateRows, warnings };
}

export function parseWorldStructure(json: string): WorldStructure {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    throw new ContentValidationError([
      `world-structure.json: ${error instanceof Error ? error.message : String(error)}`,
    ]);
  }
  const result = WorldStructureSchema.safeParse(value);
  if (!result.success) {
    throw new ContentValidationError(
      result.error.issues.map(
        (issue) => `world-structure.json: ${issue.path.join('.')}: ${issue.message}`,
      ),
    );
  }
  return result.data;
}
