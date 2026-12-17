import { randomUUID } from 'node:crypto';
import { withTransaction, type Pool, type Queryable } from '../db.ts';
import type {
  ContentCounts,
  ContentRepository,
  KeyedTable,
} from '../repositories/ContentRepository.ts';
import {
  parseTemplates,
  parseWorldStructure,
  type TemplateSources,
} from '../validators/content.validator.ts';
import { buildContentBundle, type ContentBundle } from './contentRules.ts';

export type ContentImportReport = Readonly<{
  developmentLessonKey: string;
  counts: ContentCounts;
  removed: number;
  warnings: readonly string[];
}>;

/** Keys to UUIDs for one table: existing rows keep their id, new keys get a fresh one. */
type IdMap = ReadonlyMap<string, string>;

/**
 * Loads the CSV templates and world-structure.json into PostgreSQL. Everything is validated before the database is
 * touched; the write is one transaction, so a failed import changes nothing. Re-running the same files is a no-op
 * for content (rows keep their ids); content that disappeared from the files is removed.
 */
export class ContentImportService {
  readonly #pool: Pool;
  readonly #repository: ContentRepository;

  constructor(pool: Pool, repository: ContentRepository) {
    this.#pool = pool;
    this.#repository = repository;
  }

  /** Validates only; throws ContentValidationError with every problem found. */
  static validate(
    sources: TemplateSources,
    worldStructureJson: string,
  ): { bundle: ContentBundle; warnings: string[] } {
    const { rows, warnings } = parseTemplates(sources);
    const bundle = buildContentBundle(rows, parseWorldStructure(worldStructureJson));
    return { bundle, warnings };
  }

  async import(sources: TemplateSources, worldStructureJson: string): Promise<ContentImportReport> {
    const { bundle, warnings } = ContentImportService.validate(sources, worldStructureJson);
    return withTransaction(this.#pool, async (client) => {
      const removed = await this.#write(bundle, client);
      return {
        developmentLessonKey: bundle.developmentLessonKey,
        counts: await this.#repository.counts(client),
        removed,
        warnings,
      };
    });
  }

  async #write(bundle: ContentBundle, client: Queryable): Promise<number> {
    const repo = this.#repository;
    const { structure } = bundle;
    const resolve = async (table: KeyedTable, keys: readonly string[]): Promise<IdMap> => {
      const existing = await repo.idsByKey(table, keys, client);
      return new Map(keys.map((key) => [key, existing.get(key) ?? randomUUID()]));
    };
    const idOf = (ids: IdMap, key: string): string => {
      const id = ids.get(key);
      if (!id) throw new Error(`content import: unresolved key ${key}`); // validation guarantees every reference
      return id;
    };
    const optionalId = (ids: IdMap, key: string): string | null => (key ? idOf(ids, key) : null);

    const regions = structure.worlds.flatMap((world) =>
      world.regions.map((region) => ({ world, region })),
    );
    const ids = {
      worlds: await resolve(
        'worlds',
        structure.worlds.map((world) => world.key),
      ),
      regions: await resolve(
        'regions',
        regions.map(({ region }) => region.key),
      ),
      audio: await resolve(
        'audio_assets',
        bundle.audioAssets.map((row) => row.audio_asset_id),
      ),
      lessons: await resolve(
        'lessons',
        bundle.lessons.map((row) => row.lesson_id),
      ),
      vocabulary: await resolve(
        'vocabulary',
        bundle.vocabulary.map((row) => row.vocabulary_id),
      ),
      exercises: await resolve(
        'exercises',
        bundle.exercises.map((row) => row.exercise_id),
      ),
      conversations: await resolve(
        'conversations',
        bundle.conversations.map((row) => row.conversation_id),
      ),
      steps: await resolve(
        'conversation_steps',
        bundle.steps.map((row) => row.conversation_step_id),
      ),
      answers: await resolve(
        'accepted_answers',
        bundle.acceptedAnswers.map((row) => row.accepted_answer_id),
      ),
      journeys: await resolve(
        'companion_journeys',
        structure.companionJourneys.map((journey) => journey.key),
      ),
    };

    // Parents before children. Circular and sibling references are deferred to COMMIT by the schema.
    await repo.upsertWorlds(
      structure.worlds.map((world, sortOrder) => ({
        id: idOf(ids.worlds, world.key),
        key: world.key,
        nameRo: world.name.ro,
        nameHu: world.name.hu,
        available: world.available,
        sortOrder,
      })),
      client,
    );
    await repo.upsertRegions(
      structure.worlds.flatMap((world) =>
        world.regions.map((region, sortOrder) => ({
          id: idOf(ids.regions, region.key),
          worldId: idOf(ids.worlds, world.key),
          key: region.key,
          nameRo: region.name.ro,
          nameHu: region.name.hu,
          unlockXp: region.unlockXp,
          sortOrder,
        })),
      ),
      client,
    );
    await repo.upsertAudioAssets(
      bundle.audioAssets.map((row) => ({
        id: idOf(ids.audio, row.audio_asset_id),
        key: row.audio_asset_id,
        contentVersion: row.content_version,
        contentType: row.content_type,
        contentKey: row.content_id,
        locale: row.locale,
        voiceTalentKey: row.voice_talent_id,
        voiceLabel: row.voice_label,
        scriptText: row.script_text,
        scriptRevision: row.script_revision,
        pronunciationNotes: row.pronunciation_notes,
        recordingTake: row.recording_take,
        sourceFilename: row.source_filename,
        deliveryFilename: row.delivery_filename,
        audioFormat: row.audio_format,
        sampleRateHz: row.sample_rate_hz,
        channels: row.channels,
        durationSeconds: row.duration_seconds,
        checksumSha256: row.checksum_sha256,
        rightsStatus: row.rights_status,
        releaseKey: row.release_id,
        reviewStatus: row.review_status,
        pronunciationReviewStatus: row.pronunciation_review_status,
        technicalReviewStatus: row.technical_review_status,
        reviewerKey: row.reviewer_id,
        reviewedAt: row.reviewed_at,
        isExample: row.is_example,
        notes: row.notes,
      })),
      client,
    );
    await repo.upsertLessons(
      bundle.lessons.map((row) => ({
        id: idOf(ids.lessons, row.lesson_id),
        key: row.lesson_id,
        contentVersion: row.content_version,
        trackKey: row.track_id,
        levelKey: row.level_id,
        sequenceNo: row.sequence_no,
        titleRo: row.title_ro,
        titleHu: row.title_hu,
        summaryRo: row.summary_ro,
        summaryHu: row.summary_hu,
        estimatedMinutes: row.estimated_minutes,
        heroAssetKey: row.hero_asset_id,
        reviewStatus: row.review_status,
        reviewerRo: row.reviewer_ro,
        reviewerHu: row.reviewer_hu,
        rightsStatus: row.rights_status,
        isExample: row.is_example,
        notes: row.notes,
        sortOrder: row.sortOrder,
      })),
      client,
    );
    await repo.replaceLessonPrerequisites(
      bundle.lessons.flatMap((row) =>
        row.prerequisiteKeys.map((key, position) => ({
          lessonId: idOf(ids.lessons, row.lesson_id),
          prerequisiteId: idOf(ids.lessons, key),
          position,
        })),
      ),
      client,
    );
    await repo.replaceLessonPlacements(
      structure.lessonPlacements.map((placement) => ({
        lessonId: idOf(ids.lessons, placement.lessonKey),
        worldId: idOf(ids.worlds, placement.worldKey),
        regionId: idOf(ids.regions, placement.regionKey),
        xpReward: placement.xpReward,
        bridgeUnits: placement.bridgeUnits,
      })),
      client,
    );
    await repo.upsertVocabulary(
      bundle.vocabulary.map((row) => ({
        id: idOf(ids.vocabulary, row.vocabulary_id),
        key: row.vocabulary_id,
        contentVersion: row.content_version,
        lessonId: idOf(ids.lessons, row.lesson_id),
        sequenceNo: row.sequence_no,
        termRo: row.term_ro,
        termHu: row.term_hu,
        partOfSpeech: row.part_of_speech,
        genderRo: row.gender_ro,
        pluralRo: row.plural_ro,
        exampleRo: row.example_ro,
        exampleHu: row.example_hu,
        imageAssetKey: row.image_asset_id,
        audioAssetId: optionalId(ids.audio, row.audio_asset_id),
        reviewStatus: row.review_status,
        reviewerRo: row.reviewer_ro,
        reviewerHu: row.reviewer_hu,
        isExample: row.is_example,
        notes: row.notes,
        sortOrder: row.sortOrder,
      })),
      client,
    );
    await repo.upsertExercises(
      bundle.exercises.map((row) => ({
        id: idOf(ids.exercises, row.exercise_id),
        key: row.exercise_id,
        contentVersion: row.content_version,
        lessonId: idOf(ids.lessons, row.lesson_id),
        sequenceNo: row.sequence_no,
        exerciseType: row.exercise_type,
        instructionRo: row.instruction_ro,
        instructionHu: row.instruction_hu,
        promptRo: row.prompt_ro,
        promptHu: row.prompt_hu,
        evaluationRule: row.evaluation_rule,
        acceptedAnswerGroupKey: row.accepted_answer_group_id || null,
        maxAttempts: row.max_attempts,
        audioAssetId: optionalId(ids.audio, row.audio_asset_id),
        imageAssetKey: row.image_asset_id,
        feedbackCorrectRo: row.feedback_correct_ro,
        feedbackCorrectHu: row.feedback_correct_hu,
        feedbackIncorrectRo: row.feedback_incorrect_ro,
        feedbackIncorrectHu: row.feedback_incorrect_hu,
        difficulty: row.difficulty,
        caseSensitive: row.caseSensitive,
        punctuationHandling: row.punctuation,
        reviewStatus: row.review_status,
        reviewerRo: row.reviewer_ro,
        reviewerHu: row.reviewer_hu,
        isExample: row.is_example,
        notes: row.notes,
        sortOrder: row.sortOrder,
      })),
      client,
    );
    const exerciseOptions = bundle.exercises.flatMap((row) => {
      const exerciseId = idOf(ids.exercises, row.exercise_id);
      const sides = [
        ['choice', row.choices],
        ['right', row.right],
      ] as const;
      return sides.flatMap(([side, items]) =>
        items.map((option, position) => ({
          id: randomUUID(),
          exerciseId,
          side,
          position,
          ...option,
        })),
      );
    });
    const optionId = new Map(
      exerciseOptions.map((option) => [
        `${option.exerciseId} ${option.side} ${option.key}`,
        option.id,
      ]),
    );
    await repo.replaceExerciseChildren(
      exerciseOptions,
      bundle.exercises.flatMap((row) => {
        const exerciseId = idOf(ids.exercises, row.exercise_id);
        return row.correct.map(({ side, key }, position) => ({
          exerciseId,
          position,
          optionId: idOf(optionId, `${exerciseId} ${side} ${key}`),
        }));
      }),
      bundle.exercises.flatMap((row) =>
        row.vocabularyKeys.map((key, position) => ({
          ownerId: idOf(ids.exercises, row.exercise_id),
          vocabularyId: idOf(ids.vocabulary, key),
          position,
        })),
      ),
      client,
    );
    await repo.upsertConversations(
      bundle.conversations.map((row) => ({
        id: idOf(ids.conversations, row.conversation_id),
        key: row.conversation_id,
        contentVersion: row.content_version,
        titleRo: row.title_ro,
        titleHu: row.title_hu,
        audienceGroup: row.audience_group,
        ageMin: row.age_min,
        ageMax: row.age_max,
        trackKey: row.track_id,
        professionKey: row.profession_id,
        activityKey: row.activity_id,
        initialStepId: idOf(ids.steps, row.initial_step_id),
        estimatedMinutes: row.estimated_minutes,
        outfitContextTags: row.outfitTags,
        audioRequired: row.audio_required,
        worldId: idOf(ids.worlds, row.worldKey),
        category: row.resolvedCategory,
        minDifficulty: row.resolvedMinDifficulty,
        maxDifficulty: row.resolvedMaxDifficulty,
        reviewStatus: row.review_status,
        reviewerRo: row.reviewer_ro,
        reviewerHu: row.reviewer_hu,
        rightsStatus: row.rights_status,
        isExample: row.is_example,
        notes: row.notes,
        sortOrder: row.sortOrder,
      })),
      client,
    );
    await repo.upsertConversationSteps(
      bundle.steps.map((row) => ({
        id: idOf(ids.steps, row.conversation_step_id),
        key: row.conversation_step_id,
        contentVersion: row.content_version,
        conversationId: idOf(ids.conversations, row.conversation_id),
        sequenceNo: row.sequence_no,
        speakerKey: row.speaker_id,
        stepType: row.step_type,
        textRo: row.text_ro,
        textHu: row.text_hu,
        hungarianHelp: row.hungarian_help,
        nextStepId: optionalId(ids.steps, row.next_step_id),
        incorrectNextStepId: optionalId(ids.steps, row.incorrect_next_step_id),
        acceptedAnswerGroupKey: row.accepted_answer_group_id || null,
        answerLocale: row.resolvedAnswerLocale,
        caseSensitive: row.caseSensitive,
        punctuationHandling: row.punctuation,
        grammarNoteRo: row.grammar_note_ro,
        grammarNoteHu: row.grammar_note_hu,
        expressionKey: row.expression_id,
        gestureKey: row.gesture_id,
        audioAssetId: optionalId(ids.audio, row.audio_asset_id),
        reviewStatus: row.review_status,
        reviewerRo: row.reviewer_ro,
        reviewerHu: row.reviewer_hu,
        isExample: row.is_example,
        notes: row.notes,
        sortOrder: row.sortOrder,
      })),
      client,
    );
    await repo.replaceStepChildren(
      bundle.steps.flatMap((row) => {
        const stepId = idOf(ids.steps, row.conversation_step_id);
        const conversationId = idOf(ids.conversations, row.conversation_id);
        return row.choices.map(({ nextStepKey, ...choice }, position) => ({
          id: randomUUID(),
          stepId,
          conversationId,
          position,
          ...choice,
          nextStepId: idOf(ids.steps, nextStepKey),
        }));
      }),
      bundle.steps.flatMap((row) =>
        row.vocabularyKeys.map((key, position) => ({
          ownerId: idOf(ids.steps, row.conversation_step_id),
          vocabularyId: idOf(ids.vocabulary, key),
          position,
        })),
      ),
      client,
    );
    await repo.upsertAcceptedAnswers(
      bundle.acceptedAnswers.map((row) => ({
        id: idOf(ids.answers, row.accepted_answer_id),
        key: row.accepted_answer_id,
        contentVersion: row.content_version,
        targetType: row.target_type,
        exerciseId: row.target_type === 'exercise' ? idOf(ids.exercises, row.target_id) : null,
        conversationStepId:
          row.target_type === 'conversation_step' ? idOf(ids.steps, row.target_id) : null,
        answerGroupKey: row.answer_group_id,
        locale: row.locale,
        answerText: row.answer_text,
        normalizationRule: row.normalization_rule,
        isPrimary: row.is_primary,
        feedbackExplanationRo: row.feedback_explanation_ro,
        feedbackExplanationHu: row.feedback_explanation_hu,
        reviewStatus: row.review_status,
        reviewerKey: row.reviewer_id,
        reviewedAt: row.reviewed_at,
        isExample: row.is_example,
        notes: row.notes,
        sortOrder: row.sortOrder,
      })),
      client,
    );
    await repo.upsertJourneys(
      structure.companionJourneys.map((journey) => ({
        id: idOf(ids.journeys, journey.key),
        key: journey.key,
        worldId: idOf(ids.worlds, journey.worldKey),
      })),
      client,
    );
    await repo.replaceCheckpoints(
      structure.companionJourneys.flatMap((journey) =>
        journey.checkpoints.map((checkpoint, position) => ({
          id: randomUUID(),
          journeyId: idOf(ids.journeys, journey.key),
          position,
          key: checkpoint.key,
          regionKey: checkpoint.regionKey,
          stage: checkpoint.stage,
          lessonId: checkpoint.lessonKey ? idOf(ids.lessons, checkpoint.lessonKey) : null,
        })),
      ),
      client,
    );

    // Remove content that is no longer in the files, children first. Every remaining reference already points at
    // current rows, so RESTRICT foreign keys only stop a removal the files still depend on.
    const keep: Readonly<Record<KeyedTable, IdMap>> = {
      accepted_answers: ids.answers,
      companion_journeys: ids.journeys,
      conversation_steps: ids.steps,
      conversations: ids.conversations,
      exercises: ids.exercises,
      vocabulary: ids.vocabulary,
      lessons: ids.lessons,
      audio_assets: ids.audio,
      regions: ids.regions,
      worlds: ids.worlds,
    };
    let removed = 0;
    for (const [table, kept] of Object.entries(keep) as [KeyedTable, IdMap][]) {
      removed += await repo.deleteMissing(table, [...kept.keys()], client);
    }
    return removed;
  }
}
