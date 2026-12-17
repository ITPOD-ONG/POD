import type { Queryable } from '../db.ts';

// Writes for the content import. Each method is one parameterized statement over a JSON array of records
// (jsonb_to_recordset), so an import costs one round trip per table, not one per row. The JSON is a transport
// format only; nothing is stored as JSONB. Callers pass the transaction client.

export const KEYED_TABLES = [
  'worlds',
  'regions',
  'audio_assets',
  'lessons',
  'vocabulary',
  'exercises',
  'conversations',
  'conversation_steps',
  'accepted_answers',
  'companion_journeys',
] as const;
export type KeyedTable = (typeof KEYED_TABLES)[number];

export type WorldRecord = {
  id: string;
  key: string;
  nameRo: string;
  nameHu: string;
  available: boolean;
  sortOrder: number;
};
export type RegionRecord = {
  id: string;
  worldId: string;
  key: string;
  nameRo: string;
  nameHu: string;
  unlockXp: number;
  sortOrder: number;
};
export type AudioAssetRecord = {
  id: string;
  key: string;
  contentVersion: string;
  contentType: string;
  contentKey: string;
  locale: string;
  voiceTalentKey: string;
  voiceLabel: string;
  scriptText: string;
  scriptRevision: number | null;
  pronunciationNotes: string;
  recordingTake: number | null;
  sourceFilename: string;
  deliveryFilename: string;
  audioFormat: string;
  sampleRateHz: number | null;
  channels: number | null;
  durationSeconds: number | null;
  checksumSha256: string | null;
  rightsStatus: string;
  releaseKey: string;
  reviewStatus: string;
  pronunciationReviewStatus: string;
  technicalReviewStatus: string;
  reviewerKey: string;
  reviewedAt: string | null;
  isExample: boolean;
  notes: string;
};
export type LessonRecord = {
  id: string;
  key: string;
  contentVersion: string;
  trackKey: string;
  levelKey: string | null;
  sequenceNo: number | null;
  titleRo: string;
  titleHu: string;
  summaryRo: string;
  summaryHu: string;
  estimatedMinutes: number | null;
  heroAssetKey: string;
  reviewStatus: string;
  reviewerRo: string;
  reviewerHu: string;
  rightsStatus: string;
  isExample: boolean;
  notes: string;
  sortOrder: number;
};
export type LessonPrerequisiteRecord = {
  lessonId: string;
  prerequisiteId: string;
  position: number;
};
export type LessonPlacementRecord = {
  lessonId: string;
  worldId: string;
  regionId: string;
  xpReward: number;
  bridgeUnits: number;
};
export type VocabularyRecord = {
  id: string;
  key: string;
  contentVersion: string;
  lessonId: string;
  sequenceNo: number | null;
  termRo: string;
  termHu: string;
  partOfSpeech: string;
  genderRo: string;
  pluralRo: string;
  exampleRo: string;
  exampleHu: string;
  imageAssetKey: string;
  audioAssetId: string | null;
  reviewStatus: string;
  reviewerRo: string;
  reviewerHu: string;
  isExample: boolean;
  notes: string;
  sortOrder: number;
};
export type ExerciseRecord = {
  id: string;
  key: string;
  contentVersion: string;
  lessonId: string;
  sequenceNo: number;
  exerciseType: string;
  instructionRo: string;
  instructionHu: string;
  promptRo: string;
  promptHu: string;
  evaluationRule: string;
  acceptedAnswerGroupKey: string | null;
  maxAttempts: number | null;
  audioAssetId: string | null;
  imageAssetKey: string;
  feedbackCorrectRo: string;
  feedbackCorrectHu: string;
  feedbackIncorrectRo: string;
  feedbackIncorrectHu: string;
  difficulty: string | null;
  caseSensitive: boolean;
  punctuationHandling: string;
  reviewStatus: string;
  reviewerRo: string;
  reviewerHu: string;
  isExample: boolean;
  notes: string;
  sortOrder: number;
};
export type ExerciseOptionRecord = {
  id: string;
  exerciseId: string;
  side: string;
  key: string;
  position: number;
  textRo: string;
  textHu: string;
};
export type ExerciseCorrectOptionRecord = {
  exerciseId: string;
  position: number;
  optionId: string;
};
export type ContentVocabularyLinkRecord = {
  ownerId: string;
  vocabularyId: string;
  position: number;
};
export type ConversationRecord = {
  id: string;
  key: string;
  contentVersion: string;
  titleRo: string;
  titleHu: string;
  audienceGroup: string;
  ageMin: number;
  ageMax: number | null;
  trackKey: string;
  professionKey: string;
  activityKey: string;
  initialStepId: string;
  estimatedMinutes: number | null;
  outfitContextTags: readonly string[];
  audioRequired: boolean;
  worldId: string;
  category: string;
  minDifficulty: string;
  maxDifficulty: string;
  reviewStatus: string;
  reviewerRo: string;
  reviewerHu: string;
  rightsStatus: string;
  isExample: boolean;
  notes: string;
  sortOrder: number;
};
export type ConversationStepRecord = {
  id: string;
  key: string;
  contentVersion: string;
  conversationId: string;
  sequenceNo: number | null;
  speakerKey: string;
  stepType: string;
  textRo: string;
  textHu: string;
  hungarianHelp: string;
  nextStepId: string | null;
  incorrectNextStepId: string | null;
  acceptedAnswerGroupKey: string | null;
  answerLocale: string;
  caseSensitive: boolean;
  punctuationHandling: string;
  grammarNoteRo: string;
  grammarNoteHu: string;
  expressionKey: string;
  gestureKey: string;
  audioAssetId: string | null;
  reviewStatus: string;
  reviewerRo: string;
  reviewerHu: string;
  isExample: boolean;
  notes: string;
  sortOrder: number;
};
export type StepChoiceRecord = {
  id: string;
  stepId: string;
  conversationId: string;
  key: string;
  position: number;
  textRo: string;
  textHu: string;
  nextStepId: string;
};
export type AcceptedAnswerRecord = {
  id: string;
  key: string;
  contentVersion: string;
  targetType: string;
  exerciseId: string | null;
  conversationStepId: string | null;
  answerGroupKey: string;
  locale: string;
  answerText: string;
  normalizationRule: string;
  isPrimary: boolean;
  feedbackExplanationRo: string;
  feedbackExplanationHu: string;
  reviewStatus: string;
  reviewerKey: string;
  reviewedAt: string | null;
  isExample: boolean;
  notes: string;
  sortOrder: number;
};
export type JourneyRecord = { id: string; key: string; worldId: string };
export type CheckpointRecord = {
  id: string;
  journeyId: string;
  position: number;
  key: string;
  regionKey: string;
  stage: string;
  lessonId: string | null;
};

export type ContentCounts = Readonly<Record<KeyedTable, number>>;

const json = (records: readonly object[]) => JSON.stringify(records);

export class ContentRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  /** Existing ids for the given keys, so re-imports keep every row's UUID. */
  async idsByKey(
    table: KeyedTable,
    keys: readonly string[],
    client: Queryable = this.#db,
  ): Promise<Map<string, string>> {
    const result = await client.query<{ id: string; key: string }>(
      `SELECT id, key FROM ${table} WHERE key = ANY($1::text[])`,
      [keys],
    );
    return new Map(result.rows.map((row) => [row.key, row.id]));
  }

  /** Deletes the rows of `table` whose key is not in `keep`; returns how many were removed. */
  async deleteMissing(
    table: KeyedTable,
    keep: readonly string[],
    client: Queryable = this.#db,
  ): Promise<number> {
    const result = await client.query(`DELETE FROM ${table} WHERE NOT (key = ANY($1::text[]))`, [
      keep,
    ]);
    return result.rowCount ?? 0;
  }

  async counts(client: Queryable = this.#db): Promise<ContentCounts> {
    const result = await client.query<Record<KeyedTable, number>>(
      `SELECT ${KEYED_TABLES.map((table) => `(SELECT count(*)::int FROM ${table}) AS ${table}`).join(', ')}`,
    );
    const row = result.rows[0];
    if (!row) throw new Error('count query returned no row');
    return row;
  }

  async upsertWorlds(records: readonly WorldRecord[], client: Queryable = this.#db): Promise<void> {
    await client.query(
      `INSERT INTO worlds (id, key, name_ro, name_hu, available, sort_order)
       SELECT r."id", r."key", r."nameRo", r."nameHu", r."available", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "nameRo" text, "nameHu" text,
         "available" boolean, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         name_ro = EXCLUDED.name_ro, name_hu = EXCLUDED.name_hu, available = EXCLUDED.available,
         sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  async upsertRegions(
    records: readonly RegionRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO regions (id, world_id, key, name_ro, name_hu, unlock_xp, sort_order)
       SELECT r."id", r."worldId", r."key", r."nameRo", r."nameHu", r."unlockXp", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "worldId" uuid, "key" text, "nameRo" text,
         "nameHu" text, "unlockXp" int, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         world_id = EXCLUDED.world_id, name_ro = EXCLUDED.name_ro, name_hu = EXCLUDED.name_hu,
         unlock_xp = EXCLUDED.unlock_xp, sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  async upsertAudioAssets(
    records: readonly AudioAssetRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO audio_assets (id, key, content_version, content_type, content_key, locale, voice_talent_key,
         voice_label, script_text, script_revision, pronunciation_notes, recording_take, source_filename,
         delivery_filename, audio_format, sample_rate_hz, channels, duration_seconds, checksum_sha256, rights_status,
         release_key, review_status, pronunciation_review_status, technical_review_status, reviewer_key, reviewed_at,
         is_example, notes)
       SELECT r."id", r."key", r."contentVersion", r."contentType", r."contentKey", r."locale", r."voiceTalentKey",
         r."voiceLabel", r."scriptText", r."scriptRevision", r."pronunciationNotes", r."recordingTake",
         r."sourceFilename", r."deliveryFilename", r."audioFormat", r."sampleRateHz", r."channels",
         r."durationSeconds", r."checksumSha256", r."rightsStatus", r."releaseKey", r."reviewStatus",
         r."pronunciationReviewStatus", r."technicalReviewStatus", r."reviewerKey", r."reviewedAt", r."isExample",
         r."notes"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text, "contentType" text,
         "contentKey" text, "locale" text, "voiceTalentKey" text, "voiceLabel" text, "scriptText" text,
         "scriptRevision" int, "pronunciationNotes" text, "recordingTake" int, "sourceFilename" text,
         "deliveryFilename" text, "audioFormat" text, "sampleRateHz" int, "channels" int, "durationSeconds" numeric,
         "checksumSha256" text, "rightsStatus" text, "releaseKey" text, "reviewStatus" text,
         "pronunciationReviewStatus" text, "technicalReviewStatus" text, "reviewerKey" text,
         "reviewedAt" timestamptz, "isExample" boolean, "notes" text)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, content_type = EXCLUDED.content_type,
         content_key = EXCLUDED.content_key, locale = EXCLUDED.locale, voice_talent_key = EXCLUDED.voice_talent_key,
         voice_label = EXCLUDED.voice_label, script_text = EXCLUDED.script_text,
         script_revision = EXCLUDED.script_revision, pronunciation_notes = EXCLUDED.pronunciation_notes,
         recording_take = EXCLUDED.recording_take, source_filename = EXCLUDED.source_filename,
         delivery_filename = EXCLUDED.delivery_filename, audio_format = EXCLUDED.audio_format,
         sample_rate_hz = EXCLUDED.sample_rate_hz, channels = EXCLUDED.channels,
         duration_seconds = EXCLUDED.duration_seconds, checksum_sha256 = EXCLUDED.checksum_sha256,
         rights_status = EXCLUDED.rights_status, release_key = EXCLUDED.release_key,
         review_status = EXCLUDED.review_status, pronunciation_review_status = EXCLUDED.pronunciation_review_status,
         technical_review_status = EXCLUDED.technical_review_status, reviewer_key = EXCLUDED.reviewer_key,
         reviewed_at = EXCLUDED.reviewed_at, is_example = EXCLUDED.is_example, notes = EXCLUDED.notes`,
      [json(records)],
    );
  }

  async upsertLessons(
    records: readonly LessonRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO lessons (id, key, content_version, track_key, level_key, sequence_no, title_ro, title_hu,
         summary_ro, summary_hu, estimated_minutes, hero_asset_key, review_status, reviewer_ro, reviewer_hu,
         rights_status, is_example, notes, sort_order)
       SELECT r."id", r."key", r."contentVersion", r."trackKey", r."levelKey", r."sequenceNo", r."titleRo",
         r."titleHu", r."summaryRo", r."summaryHu", r."estimatedMinutes", r."heroAssetKey", r."reviewStatus",
         r."reviewerRo", r."reviewerHu", r."rightsStatus", r."isExample", r."notes", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text, "trackKey" text,
         "levelKey" text, "sequenceNo" int, "titleRo" text, "titleHu" text, "summaryRo" text, "summaryHu" text,
         "estimatedMinutes" int, "heroAssetKey" text, "reviewStatus" text, "reviewerRo" text, "reviewerHu" text,
         "rightsStatus" text, "isExample" boolean, "notes" text, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, track_key = EXCLUDED.track_key, level_key = EXCLUDED.level_key,
         sequence_no = EXCLUDED.sequence_no, title_ro = EXCLUDED.title_ro, title_hu = EXCLUDED.title_hu,
         summary_ro = EXCLUDED.summary_ro, summary_hu = EXCLUDED.summary_hu,
         estimated_minutes = EXCLUDED.estimated_minutes, hero_asset_key = EXCLUDED.hero_asset_key,
         review_status = EXCLUDED.review_status, reviewer_ro = EXCLUDED.reviewer_ro,
         reviewer_hu = EXCLUDED.reviewer_hu, rights_status = EXCLUDED.rights_status,
         is_example = EXCLUDED.is_example, notes = EXCLUDED.notes, sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  async replaceLessonPrerequisites(
    records: readonly LessonPrerequisiteRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query('DELETE FROM lesson_prerequisites');
    await client.query(
      `INSERT INTO lesson_prerequisites (lesson_id, prerequisite_id, position)
       SELECT r."lessonId", r."prerequisiteId", r."position"
       FROM jsonb_to_recordset($1::jsonb) AS r("lessonId" uuid, "prerequisiteId" uuid, "position" int)`,
      [json(records)],
    );
  }

  async replaceLessonPlacements(
    records: readonly LessonPlacementRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query('DELETE FROM lesson_placements');
    await client.query(
      `INSERT INTO lesson_placements (lesson_id, world_id, region_id, xp_reward, bridge_units)
       SELECT r."lessonId", r."worldId", r."regionId", r."xpReward", r."bridgeUnits"
       FROM jsonb_to_recordset($1::jsonb) AS r("lessonId" uuid, "worldId" uuid, "regionId" uuid, "xpReward" int,
         "bridgeUnits" int)`,
      [json(records)],
    );
  }

  async upsertVocabulary(
    records: readonly VocabularyRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO vocabulary (id, key, content_version, lesson_id, sequence_no, term_ro, term_hu, part_of_speech,
         gender_ro, plural_ro, example_ro, example_hu, image_asset_key, audio_asset_id, review_status, reviewer_ro,
         reviewer_hu, is_example, notes, sort_order)
       SELECT r."id", r."key", r."contentVersion", r."lessonId", r."sequenceNo", r."termRo", r."termHu",
         r."partOfSpeech", r."genderRo", r."pluralRo", r."exampleRo", r."exampleHu", r."imageAssetKey",
         r."audioAssetId", r."reviewStatus", r."reviewerRo", r."reviewerHu", r."isExample", r."notes", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text, "lessonId" uuid,
         "sequenceNo" int, "termRo" text, "termHu" text, "partOfSpeech" text, "genderRo" text, "pluralRo" text,
         "exampleRo" text, "exampleHu" text, "imageAssetKey" text, "audioAssetId" uuid, "reviewStatus" text,
         "reviewerRo" text, "reviewerHu" text, "isExample" boolean, "notes" text, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, lesson_id = EXCLUDED.lesson_id,
         sequence_no = EXCLUDED.sequence_no, term_ro = EXCLUDED.term_ro, term_hu = EXCLUDED.term_hu,
         part_of_speech = EXCLUDED.part_of_speech, gender_ro = EXCLUDED.gender_ro, plural_ro = EXCLUDED.plural_ro,
         example_ro = EXCLUDED.example_ro, example_hu = EXCLUDED.example_hu,
         image_asset_key = EXCLUDED.image_asset_key, audio_asset_id = EXCLUDED.audio_asset_id,
         review_status = EXCLUDED.review_status, reviewer_ro = EXCLUDED.reviewer_ro,
         reviewer_hu = EXCLUDED.reviewer_hu, is_example = EXCLUDED.is_example, notes = EXCLUDED.notes,
         sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  async upsertExercises(
    records: readonly ExerciseRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO exercises (id, key, content_version, lesson_id, sequence_no, exercise_type, instruction_ro,
         instruction_hu, prompt_ro, prompt_hu, evaluation_rule, accepted_answer_group_key, max_attempts,
         audio_asset_id, image_asset_key, feedback_correct_ro, feedback_correct_hu, feedback_incorrect_ro,
         feedback_incorrect_hu, difficulty, case_sensitive, punctuation_handling, review_status, reviewer_ro,
         reviewer_hu, is_example, notes, sort_order)
       SELECT r."id", r."key", r."contentVersion", r."lessonId", r."sequenceNo", r."exerciseType", r."instructionRo",
         r."instructionHu", r."promptRo", r."promptHu", r."evaluationRule", r."acceptedAnswerGroupKey",
         r."maxAttempts", r."audioAssetId", r."imageAssetKey", r."feedbackCorrectRo", r."feedbackCorrectHu",
         r."feedbackIncorrectRo", r."feedbackIncorrectHu", r."difficulty", r."caseSensitive",
         r."punctuationHandling", r."reviewStatus", r."reviewerRo", r."reviewerHu", r."isExample", r."notes",
         r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text, "lessonId" uuid,
         "sequenceNo" int, "exerciseType" text, "instructionRo" text, "instructionHu" text, "promptRo" text,
         "promptHu" text, "evaluationRule" text, "acceptedAnswerGroupKey" text, "maxAttempts" int,
         "audioAssetId" uuid, "imageAssetKey" text, "feedbackCorrectRo" text, "feedbackCorrectHu" text,
         "feedbackIncorrectRo" text, "feedbackIncorrectHu" text, "difficulty" text, "caseSensitive" boolean,
         "punctuationHandling" text, "reviewStatus" text, "reviewerRo" text, "reviewerHu" text,
         "isExample" boolean, "notes" text, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, lesson_id = EXCLUDED.lesson_id,
         sequence_no = EXCLUDED.sequence_no, exercise_type = EXCLUDED.exercise_type,
         instruction_ro = EXCLUDED.instruction_ro, instruction_hu = EXCLUDED.instruction_hu,
         prompt_ro = EXCLUDED.prompt_ro, prompt_hu = EXCLUDED.prompt_hu, evaluation_rule = EXCLUDED.evaluation_rule,
         accepted_answer_group_key = EXCLUDED.accepted_answer_group_key, max_attempts = EXCLUDED.max_attempts,
         audio_asset_id = EXCLUDED.audio_asset_id, image_asset_key = EXCLUDED.image_asset_key,
         feedback_correct_ro = EXCLUDED.feedback_correct_ro, feedback_correct_hu = EXCLUDED.feedback_correct_hu,
         feedback_incorrect_ro = EXCLUDED.feedback_incorrect_ro,
         feedback_incorrect_hu = EXCLUDED.feedback_incorrect_hu, difficulty = EXCLUDED.difficulty,
         case_sensitive = EXCLUDED.case_sensitive, punctuation_handling = EXCLUDED.punctuation_handling,
         review_status = EXCLUDED.review_status, reviewer_ro = EXCLUDED.reviewer_ro,
         reviewer_hu = EXCLUDED.reviewer_hu, is_example = EXCLUDED.is_example, notes = EXCLUDED.notes,
         sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  /** Replaces every exercise's options, correct options and vocabulary links. */
  async replaceExerciseChildren(
    options: readonly ExerciseOptionRecord[],
    correct: readonly ExerciseCorrectOptionRecord[],
    vocabulary: readonly ContentVocabularyLinkRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query('DELETE FROM exercise_correct_options');
    await client.query('DELETE FROM exercise_options');
    await client.query('DELETE FROM exercise_vocabulary');
    await client.query(
      `INSERT INTO exercise_options (id, exercise_id, side, key, position, text_ro, text_hu)
       SELECT r."id", r."exerciseId", r."side", r."key", r."position", r."textRo", r."textHu"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "exerciseId" uuid, "side" text, "key" text,
         "position" int, "textRo" text, "textHu" text)`,
      [json(options)],
    );
    await client.query(
      `INSERT INTO exercise_correct_options (exercise_id, position, option_id)
       SELECT r."exerciseId", r."position", r."optionId"
       FROM jsonb_to_recordset($1::jsonb) AS r("exerciseId" uuid, "position" int, "optionId" uuid)`,
      [json(correct)],
    );
    await client.query(
      `INSERT INTO exercise_vocabulary (exercise_id, vocabulary_id, position)
       SELECT r."ownerId", r."vocabularyId", r."position"
       FROM jsonb_to_recordset($1::jsonb) AS r("ownerId" uuid, "vocabularyId" uuid, "position" int)`,
      [json(vocabulary)],
    );
  }

  async upsertConversations(
    records: readonly ConversationRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO conversations (id, key, content_version, title_ro, title_hu, audience_group, age_min, age_max,
         track_key, profession_key, activity_key, initial_step_id, estimated_minutes, outfit_context_tags,
         audio_required, world_id, category, min_difficulty, max_difficulty, review_status, reviewer_ro, reviewer_hu,
         rights_status, is_example, notes, sort_order)
       SELECT r."id", r."key", r."contentVersion", r."titleRo", r."titleHu", r."audienceGroup", r."ageMin",
         r."ageMax", r."trackKey", r."professionKey", r."activityKey", r."initialStepId", r."estimatedMinutes",
         ARRAY(SELECT jsonb_array_elements_text(r."outfitContextTags")), r."audioRequired", r."worldId",
         r."category", r."minDifficulty", r."maxDifficulty", r."reviewStatus", r."reviewerRo", r."reviewerHu",
         r."rightsStatus", r."isExample", r."notes", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text, "titleRo" text,
         "titleHu" text, "audienceGroup" text, "ageMin" int, "ageMax" int, "trackKey" text, "professionKey" text,
         "activityKey" text, "initialStepId" uuid, "estimatedMinutes" int, "outfitContextTags" jsonb,
         "audioRequired" boolean, "worldId" uuid, "category" text, "minDifficulty" text, "maxDifficulty" text,
         "reviewStatus" text, "reviewerRo" text, "reviewerHu" text, "rightsStatus" text, "isExample" boolean,
         "notes" text, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, title_ro = EXCLUDED.title_ro, title_hu = EXCLUDED.title_hu,
         audience_group = EXCLUDED.audience_group, age_min = EXCLUDED.age_min, age_max = EXCLUDED.age_max,
         track_key = EXCLUDED.track_key, profession_key = EXCLUDED.profession_key,
         activity_key = EXCLUDED.activity_key, initial_step_id = EXCLUDED.initial_step_id,
         estimated_minutes = EXCLUDED.estimated_minutes, outfit_context_tags = EXCLUDED.outfit_context_tags,
         audio_required = EXCLUDED.audio_required, world_id = EXCLUDED.world_id, category = EXCLUDED.category,
         min_difficulty = EXCLUDED.min_difficulty, max_difficulty = EXCLUDED.max_difficulty,
         review_status = EXCLUDED.review_status, reviewer_ro = EXCLUDED.reviewer_ro,
         reviewer_hu = EXCLUDED.reviewer_hu, rights_status = EXCLUDED.rights_status,
         is_example = EXCLUDED.is_example, notes = EXCLUDED.notes, sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  async upsertConversationSteps(
    records: readonly ConversationStepRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO conversation_steps (id, key, content_version, conversation_id, sequence_no, speaker_key, step_type,
         text_ro, text_hu, hungarian_help, next_step_id, incorrect_next_step_id, accepted_answer_group_key,
         answer_locale, case_sensitive, punctuation_handling, grammar_note_ro, grammar_note_hu, expression_key,
         gesture_key, audio_asset_id, review_status, reviewer_ro, reviewer_hu, is_example, notes, sort_order)
       SELECT r."id", r."key", r."contentVersion", r."conversationId", r."sequenceNo", r."speakerKey", r."stepType",
         r."textRo", r."textHu", r."hungarianHelp", r."nextStepId", r."incorrectNextStepId",
         r."acceptedAnswerGroupKey", r."answerLocale", r."caseSensitive", r."punctuationHandling", r."grammarNoteRo",
         r."grammarNoteHu", r."expressionKey", r."gestureKey", r."audioAssetId", r."reviewStatus", r."reviewerRo",
         r."reviewerHu", r."isExample", r."notes", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text,
         "conversationId" uuid, "sequenceNo" int, "speakerKey" text, "stepType" text, "textRo" text, "textHu" text,
         "hungarianHelp" text, "nextStepId" uuid, "incorrectNextStepId" uuid, "acceptedAnswerGroupKey" text,
         "answerLocale" text, "caseSensitive" boolean, "punctuationHandling" text, "grammarNoteRo" text,
         "grammarNoteHu" text, "expressionKey" text, "gestureKey" text, "audioAssetId" uuid, "reviewStatus" text,
         "reviewerRo" text, "reviewerHu" text, "isExample" boolean, "notes" text, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, conversation_id = EXCLUDED.conversation_id,
         sequence_no = EXCLUDED.sequence_no, speaker_key = EXCLUDED.speaker_key, step_type = EXCLUDED.step_type,
         text_ro = EXCLUDED.text_ro, text_hu = EXCLUDED.text_hu, hungarian_help = EXCLUDED.hungarian_help,
         next_step_id = EXCLUDED.next_step_id, incorrect_next_step_id = EXCLUDED.incorrect_next_step_id,
         accepted_answer_group_key = EXCLUDED.accepted_answer_group_key, answer_locale = EXCLUDED.answer_locale,
         case_sensitive = EXCLUDED.case_sensitive, punctuation_handling = EXCLUDED.punctuation_handling,
         grammar_note_ro = EXCLUDED.grammar_note_ro, grammar_note_hu = EXCLUDED.grammar_note_hu,
         expression_key = EXCLUDED.expression_key, gesture_key = EXCLUDED.gesture_key,
         audio_asset_id = EXCLUDED.audio_asset_id, review_status = EXCLUDED.review_status,
         reviewer_ro = EXCLUDED.reviewer_ro, reviewer_hu = EXCLUDED.reviewer_hu, is_example = EXCLUDED.is_example,
         notes = EXCLUDED.notes, sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  /** Replaces every step's choices and vocabulary links. */
  async replaceStepChildren(
    choices: readonly StepChoiceRecord[],
    vocabulary: readonly ContentVocabularyLinkRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query('DELETE FROM conversation_step_choices');
    await client.query('DELETE FROM conversation_step_vocabulary');
    await client.query(
      `INSERT INTO conversation_step_choices (id, step_id, conversation_id, key, position, text_ro, text_hu,
         next_step_id)
       SELECT r."id", r."stepId", r."conversationId", r."key", r."position", r."textRo", r."textHu", r."nextStepId"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "stepId" uuid, "conversationId" uuid, "key" text,
         "position" int, "textRo" text, "textHu" text, "nextStepId" uuid)`,
      [json(choices)],
    );
    await client.query(
      `INSERT INTO conversation_step_vocabulary (step_id, vocabulary_id, position)
       SELECT r."ownerId", r."vocabularyId", r."position"
       FROM jsonb_to_recordset($1::jsonb) AS r("ownerId" uuid, "vocabularyId" uuid, "position" int)`,
      [json(vocabulary)],
    );
  }

  async upsertAcceptedAnswers(
    records: readonly AcceptedAnswerRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    // Primary flags may move between rows; clear them first so the one-primary index never sees two at once.
    await client.query('UPDATE accepted_answers SET is_primary = false WHERE is_primary');
    await client.query(
      `INSERT INTO accepted_answers (id, key, content_version, target_type, exercise_id, conversation_step_id,
         answer_group_key, locale, answer_text, normalization_rule, is_primary, feedback_explanation_ro,
         feedback_explanation_hu, review_status, reviewer_key, reviewed_at, is_example, notes, sort_order)
       SELECT r."id", r."key", r."contentVersion", r."targetType", r."exerciseId", r."conversationStepId",
         r."answerGroupKey", r."locale", r."answerText", r."normalizationRule", r."isPrimary",
         r."feedbackExplanationRo", r."feedbackExplanationHu", r."reviewStatus", r."reviewerKey", r."reviewedAt",
         r."isExample", r."notes", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "contentVersion" text, "targetType" text,
         "exerciseId" uuid, "conversationStepId" uuid, "answerGroupKey" text, "locale" text, "answerText" text,
         "normalizationRule" text, "isPrimary" boolean, "feedbackExplanationRo" text, "feedbackExplanationHu" text,
         "reviewStatus" text, "reviewerKey" text, "reviewedAt" timestamptz, "isExample" boolean, "notes" text,
         "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         content_version = EXCLUDED.content_version, target_type = EXCLUDED.target_type,
         exercise_id = EXCLUDED.exercise_id, conversation_step_id = EXCLUDED.conversation_step_id,
         answer_group_key = EXCLUDED.answer_group_key, locale = EXCLUDED.locale, answer_text = EXCLUDED.answer_text,
         normalization_rule = EXCLUDED.normalization_rule, is_primary = EXCLUDED.is_primary,
         feedback_explanation_ro = EXCLUDED.feedback_explanation_ro,
         feedback_explanation_hu = EXCLUDED.feedback_explanation_hu, review_status = EXCLUDED.review_status,
         reviewer_key = EXCLUDED.reviewer_key, reviewed_at = EXCLUDED.reviewed_at, is_example = EXCLUDED.is_example,
         notes = EXCLUDED.notes, sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  async upsertJourneys(
    records: readonly JourneyRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO companion_journeys (id, key, world_id)
       SELECT r."id", r."key", r."worldId"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "worldId" uuid)
       ON CONFLICT (key) DO UPDATE SET world_id = EXCLUDED.world_id`,
      [json(records)],
    );
  }

  async replaceCheckpoints(
    records: readonly CheckpointRecord[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query('DELETE FROM journey_checkpoints');
    await client.query(
      `INSERT INTO journey_checkpoints (id, journey_id, position, key, region_key, stage, lesson_id)
       SELECT r."id", r."journeyId", r."position", r."key", r."regionKey", r."stage", r."lessonId"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "journeyId" uuid, "position" int, "key" text,
         "regionKey" text, "stage" text, "lessonId" uuid)`,
      [json(records)],
    );
  }
}
