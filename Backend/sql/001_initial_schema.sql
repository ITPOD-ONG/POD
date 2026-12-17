-- POD content schema: worlds, lessons, exercises, accepted answers, vocabulary, conversations, the human-recorded
-- audio manifest and Podi's companion journeys. Learner progress is not stored here (D-037: browser only).
--
-- Conventions: UUID primary keys; `key` is the stable content ID from the CSV templates (D-022); TIMESTAMPTZ
-- created_at/updated_at; snake_case. Constraints that span rows of one import (circular or sibling references)
-- are DEFERRABLE INITIALLY DEFERRED, so a whole import is checked at COMMIT.

CREATE FUNCTION set_updated_at() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

-- Shared value rules, as domains so every table spells them the same way.
CREATE DOMAIN content_key AS TEXT CHECK (VALUE ~ '^[a-z][a-z0-9_]*$');
CREATE DOMAIN semver AS TEXT CHECK (VALUE ~ '^[0-9]+\.[0-9]+\.[0-9]+$');
CREATE DOMAIN locale_code AS TEXT CHECK (VALUE IN ('ro', 'hu'));
CREATE DOMAIN review_status AS TEXT CHECK (VALUE IN ('draft', 'in_review', 'approved', 'rejected'));
CREATE DOMAIN rights_status AS TEXT CHECK (VALUE IN ('pending', 'cleared', 'restricted'));
CREATE DOMAIN check_status AS TEXT CHECK (VALUE IN ('pending', 'passed', 'failed'));
CREATE DOMAIN difficulty AS TEXT CHECK (VALUE IN ('foundation', 'practice', 'challenge'));
CREATE DOMAIN audience_group AS TEXT CHECK (VALUE IN ('child', 'teen', 'adult'));
CREATE DOMAIN punctuation_rule AS TEXT CHECK (VALUE IN ('exact', 'ignore_terminal'));
CREATE DOMAIN nonblank_text AS TEXT CHECK (btrim(VALUE) <> '');

-- ---------------------------------------------------------------------------------------------------------------
-- Worlds and regions

CREATE TABLE worlds (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  key        content_key   NOT NULL UNIQUE CHECK (key IN ('ro_zero', 'school', 'job')),
  name_ro    nonblank_text NOT NULL,
  name_hu    nonblank_text NOT NULL,
  available  BOOLEAN       NOT NULL,
  sort_order INTEGER       NOT NULL CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT worlds_sort_order_key UNIQUE (sort_order) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE regions (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  world_id   UUID          NOT NULL REFERENCES worlds (id) ON DELETE RESTRICT,
  key        content_key   NOT NULL UNIQUE,
  name_ro    nonblank_text NOT NULL,
  name_hu    nonblank_text NOT NULL,
  unlock_xp  INTEGER       NOT NULL CHECK (unlock_xp >= 0),
  sort_order INTEGER       NOT NULL CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT regions_id_world_key UNIQUE (id, world_id),
  CONSTRAINT regions_world_sort_order_key UNIQUE (world_id, sort_order) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX regions_world_id_idx ON regions (world_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Human-recorded audio manifest. content_type + content_key name the owner; the owning rows reference the asset
-- through a composite foreign key, so an asset can only be attached to the content it was recorded for.

CREATE TABLE audio_assets (
  id                          UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  key                         content_key    NOT NULL UNIQUE,
  content_version             semver         NOT NULL,
  content_type                TEXT           NOT NULL
    CHECK (content_type IN ('lesson', 'vocabulary', 'exercise', 'conversation_step', 'ui')),
  content_key                 content_key    NOT NULL,
  locale                      locale_code    NOT NULL,
  voice_talent_key            TEXT           NOT NULL DEFAULT '',
  voice_label                 TEXT           NOT NULL DEFAULT '',
  script_text                 TEXT           NOT NULL DEFAULT '',
  script_revision             INTEGER        CHECK (script_revision > 0),
  pronunciation_notes         TEXT           NOT NULL DEFAULT '',
  recording_take              INTEGER        CHECK (recording_take > 0),
  source_filename             TEXT           NOT NULL DEFAULT '',
  delivery_filename           nonblank_text  NOT NULL,
  audio_format                TEXT           NOT NULL DEFAULT '',
  sample_rate_hz              INTEGER        CHECK (sample_rate_hz > 0),
  channels                    INTEGER        CHECK (channels > 0),
  duration_seconds            NUMERIC(10, 3) CHECK (duration_seconds > 0),
  checksum_sha256             TEXT           CHECK (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  rights_status               rights_status  NOT NULL,
  release_key                 TEXT           NOT NULL DEFAULT '',
  review_status               review_status  NOT NULL,
  pronunciation_review_status check_status   NOT NULL,
  technical_review_status     check_status   NOT NULL,
  reviewer_key                TEXT           NOT NULL DEFAULT '',
  reviewed_at                 TIMESTAMPTZ,
  is_example                  BOOLEAN        NOT NULL,
  notes                       TEXT           NOT NULL DEFAULT '',
  created_at                  TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at                  TIMESTAMPTZ    NOT NULL DEFAULT now(),
  CONSTRAINT audio_assets_owner_key UNIQUE (id, content_type, content_key),
  CONSTRAINT audio_assets_example_not_approved CHECK (NOT (is_example AND review_status = 'approved')),
  CONSTRAINT audio_assets_approval_requirements CHECK (
    review_status <> 'approved' OR (
      rights_status = 'cleared' AND btrim(release_key) <> ''
      AND pronunciation_review_status = 'passed' AND technical_review_status = 'passed'
    )
  )
);
CREATE INDEX audio_assets_owner_idx ON audio_assets (content_type, content_key);

-- ---------------------------------------------------------------------------------------------------------------
-- Lessons

CREATE TABLE lessons (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  key               content_key   NOT NULL UNIQUE,
  content_version   semver        NOT NULL,
  track_key         content_key   NOT NULL,
  level_key         content_key,
  sequence_no       INTEGER       CHECK (sequence_no > 0),
  title_ro          nonblank_text NOT NULL,
  title_hu          nonblank_text NOT NULL,
  summary_ro        nonblank_text NOT NULL,
  summary_hu        nonblank_text NOT NULL,
  estimated_minutes INTEGER       CHECK (estimated_minutes > 0),
  hero_asset_key    TEXT          NOT NULL DEFAULT '',
  review_status     review_status NOT NULL,
  reviewer_ro       TEXT          NOT NULL DEFAULT '',
  reviewer_hu       TEXT          NOT NULL DEFAULT '',
  rights_status     rights_status NOT NULL,
  is_example        BOOLEAN       NOT NULL,
  notes             TEXT          NOT NULL DEFAULT '',
  -- Row order in lessons.csv; keeps import order stable for readers.
  sort_order        INTEGER       NOT NULL CHECK (sort_order >= 0),
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT lessons_level_sequence_key UNIQUE (level_key, sequence_no) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT lessons_example_not_approved CHECK (NOT (is_example AND review_status = 'approved')),
  CONSTRAINT lessons_approved_rights_cleared CHECK (review_status <> 'approved' OR rights_status = 'cleared')
);
CREATE INDEX lessons_track_level_idx ON lessons (track_key, level_key, sequence_no);

CREATE TABLE lesson_prerequisites (
  lesson_id       UUID        NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  prerequisite_id UUID        NOT NULL REFERENCES lessons (id) ON DELETE RESTRICT,
  position        INTEGER     NOT NULL CHECK (position >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (lesson_id, prerequisite_id),
  CONSTRAINT lesson_prerequisites_position_key UNIQUE (lesson_id, position),
  CONSTRAINT lesson_prerequisites_not_self CHECK (lesson_id <> prerequisite_id)
);
CREATE INDEX lesson_prerequisites_prerequisite_idx ON lesson_prerequisites (prerequisite_id);

-- Where a lesson sits in a world and what completing it is worth. The region must belong to the world.
CREATE TABLE lesson_placements (
  lesson_id    UUID        PRIMARY KEY REFERENCES lessons (id) ON DELETE CASCADE,
  world_id     UUID        NOT NULL REFERENCES worlds (id) ON DELETE RESTRICT,
  region_id    UUID        NOT NULL,
  xp_reward    INTEGER     NOT NULL CHECK (xp_reward > 0),
  bridge_units INTEGER     NOT NULL CHECK (bridge_units >= 0),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT lesson_placements_region_in_world FOREIGN KEY (region_id, world_id)
    REFERENCES regions (id, world_id) ON DELETE RESTRICT
);
CREATE INDEX lesson_placements_world_idx ON lesson_placements (world_id);
CREATE INDEX lesson_placements_region_idx ON lesson_placements (region_id, world_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Vocabulary

CREATE TABLE vocabulary (
  id                 UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  key                content_key   NOT NULL UNIQUE,
  content_version    semver        NOT NULL,
  lesson_id          UUID          NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  sequence_no        INTEGER       CHECK (sequence_no > 0),
  term_ro            nonblank_text NOT NULL,
  term_hu            nonblank_text NOT NULL,
  part_of_speech     TEXT          NOT NULL DEFAULT '',
  gender_ro          TEXT          NOT NULL DEFAULT '',
  plural_ro          TEXT          NOT NULL DEFAULT '',
  example_ro         TEXT          NOT NULL DEFAULT '',
  example_hu         TEXT          NOT NULL DEFAULT '',
  image_asset_key    TEXT          NOT NULL DEFAULT '',
  audio_asset_id     UUID,
  audio_owner_type   TEXT          GENERATED ALWAYS AS ('vocabulary') STORED,
  review_status      review_status NOT NULL,
  reviewer_ro        TEXT          NOT NULL DEFAULT '',
  reviewer_hu        TEXT          NOT NULL DEFAULT '',
  is_example         BOOLEAN       NOT NULL,
  notes              TEXT          NOT NULL DEFAULT '',
  sort_order         INTEGER       NOT NULL CHECK (sort_order >= 0),
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT vocabulary_audio_owner FOREIGN KEY (audio_asset_id, audio_owner_type, key)
    REFERENCES audio_assets (id, content_type, content_key) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT vocabulary_example_not_approved CHECK (NOT (is_example AND review_status = 'approved'))
);
CREATE INDEX vocabulary_lesson_idx ON vocabulary (lesson_id);
CREATE INDEX vocabulary_audio_idx ON vocabulary (audio_asset_id) WHERE audio_asset_id IS NOT NULL;

-- ---------------------------------------------------------------------------------------------------------------
-- Exercises. The evaluation rule follows from the type (content/templates/README.md, "Exercise rules").

CREATE TABLE exercises (
  id                        UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  key                       content_key      NOT NULL UNIQUE,
  content_version           semver           NOT NULL,
  lesson_id                 UUID             NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  sequence_no               INTEGER          NOT NULL CHECK (sequence_no > 0),
  exercise_type             TEXT             NOT NULL CHECK (exercise_type IN (
    'single_choice', 'typed_answer', 'multiple_choice', 'translation_hu_ro', 'translation_ro_hu', 'missing_words',
    'ordering', 'matching', 'vocabulary_recognition', 'listening_comprehension', 'contextual_dialogue')),
  instruction_ro            nonblank_text    NOT NULL,
  instruction_hu            nonblank_text    NOT NULL,
  prompt_ro                 nonblank_text    NOT NULL,
  prompt_hu                 nonblank_text    NOT NULL,
  evaluation_rule           TEXT             NOT NULL,
  accepted_answer_group_key nonblank_text,
  max_attempts              INTEGER          CHECK (max_attempts > 0),
  audio_asset_id            UUID,
  audio_owner_type          TEXT             GENERATED ALWAYS AS ('exercise') STORED,
  image_asset_key           TEXT             NOT NULL DEFAULT '',
  feedback_correct_ro       nonblank_text    NOT NULL,
  feedback_correct_hu       nonblank_text    NOT NULL,
  feedback_incorrect_ro     nonblank_text    NOT NULL,
  feedback_incorrect_hu     nonblank_text    NOT NULL,
  difficulty                difficulty,
  -- Answer policy as resolved at import (blank cells: case-insensitive, terminal punctuation ignored).
  case_sensitive            BOOLEAN          NOT NULL,
  punctuation_handling      punctuation_rule NOT NULL,
  review_status             review_status    NOT NULL,
  reviewer_ro               TEXT             NOT NULL DEFAULT '',
  reviewer_hu               TEXT             NOT NULL DEFAULT '',
  is_example                BOOLEAN          NOT NULL,
  notes                     TEXT             NOT NULL DEFAULT '',
  created_at                TIMESTAMPTZ      NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ      NOT NULL DEFAULT now(),
  CONSTRAINT exercises_lesson_sequence_key UNIQUE (lesson_id, sequence_no) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT exercises_answer_group_key UNIQUE (id, accepted_answer_group_key),
  CONSTRAINT exercises_audio_owner FOREIGN KEY (audio_asset_id, audio_owner_type, key)
    REFERENCES audio_assets (id, content_type, content_key) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT exercises_example_not_approved CHECK (NOT (is_example AND review_status = 'approved')),
  CONSTRAINT exercises_evaluation_rule_matches_type CHECK (evaluation_rule = CASE
    WHEN exercise_type IN ('typed_answer', 'translation_hu_ro', 'translation_ro_hu', 'missing_words') THEN 'exact_normalized'
    WHEN exercise_type = 'ordering' THEN 'ordered_ids'
    WHEN exercise_type = 'matching' THEN 'matched_pairs'
    ELSE 'selected_ids' END),
  CONSTRAINT exercises_text_types_have_answer_group CHECK (
    exercise_type NOT IN ('typed_answer', 'translation_hu_ro', 'translation_ro_hu', 'missing_words')
    OR accepted_answer_group_key IS NOT NULL
  )
);
CREATE INDEX exercises_lesson_idx ON exercises (lesson_id, sequence_no);
CREATE INDEX exercises_audio_idx ON exercises (audio_asset_id) WHERE audio_asset_id IS NOT NULL;

-- Choice, token and left-hand matching items are side 'choice'; right-hand matching items are side 'right'.
CREATE TABLE exercise_options (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID          NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
  side        TEXT          NOT NULL CHECK (side IN ('choice', 'right')),
  key         content_key   NOT NULL,
  position    INTEGER       NOT NULL CHECK (position >= 0),
  text_ro     nonblank_text NOT NULL,
  text_hu     nonblank_text NOT NULL,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT exercise_options_key UNIQUE (exercise_id, side, key),
  CONSTRAINT exercise_options_position_key UNIQUE (exercise_id, side, position),
  CONSTRAINT exercise_options_id_exercise_key UNIQUE (id, exercise_id)
);
CREATE INDEX exercise_options_exercise_idx ON exercise_options (exercise_id);

-- correct_choice_ids in CSV order: the correct choices, the expected token order, or the right-hand item for each
-- left-hand item. The option must belong to the same exercise.
CREATE TABLE exercise_correct_options (
  exercise_id UUID        NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
  position    INTEGER     NOT NULL CHECK (position >= 0),
  option_id   UUID        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (exercise_id, position),
  CONSTRAINT exercise_correct_options_option_key UNIQUE (exercise_id, option_id),
  CONSTRAINT exercise_correct_options_same_exercise FOREIGN KEY (option_id, exercise_id)
    REFERENCES exercise_options (id, exercise_id) ON DELETE CASCADE
);
CREATE INDEX exercise_correct_options_option_idx ON exercise_correct_options (option_id, exercise_id);

CREATE TABLE exercise_vocabulary (
  exercise_id   UUID        NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
  vocabulary_id UUID        NOT NULL REFERENCES vocabulary (id) ON DELETE RESTRICT,
  position      INTEGER     NOT NULL CHECK (position >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (exercise_id, vocabulary_id),
  CONSTRAINT exercise_vocabulary_position_key UNIQUE (exercise_id, position)
);
CREATE INDEX exercise_vocabulary_vocabulary_idx ON exercise_vocabulary (vocabulary_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Conversations (scripted, deterministic; no AI or speech, D-021)

CREATE TABLE conversations (
  id                  UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  key                 content_key    NOT NULL UNIQUE,
  content_version     semver         NOT NULL,
  title_ro            nonblank_text  NOT NULL,
  title_hu            nonblank_text  NOT NULL,
  audience_group      audience_group NOT NULL,
  age_min             INTEGER        NOT NULL CHECK (age_min >= 0),
  age_max             INTEGER        CHECK (age_max >= 0),
  track_key           content_key    NOT NULL,
  profession_key      TEXT           NOT NULL DEFAULT '',
  activity_key        TEXT           NOT NULL DEFAULT '',
  initial_step_id     UUID           NOT NULL,
  estimated_minutes   INTEGER        CHECK (estimated_minutes > 0),
  outfit_context_tags TEXT[]         NOT NULL DEFAULT '{}',
  audio_required      BOOLEAN        NOT NULL,
  -- Eligibility as resolved at import; blank CSV cells take the importer's defaults.
  world_id            UUID           NOT NULL REFERENCES worlds (id) ON DELETE RESTRICT,
  category            nonblank_text  NOT NULL,
  min_difficulty      difficulty     NOT NULL,
  max_difficulty      difficulty     NOT NULL,
  review_status       review_status  NOT NULL,
  reviewer_ro         TEXT           NOT NULL DEFAULT '',
  reviewer_hu         TEXT           NOT NULL DEFAULT '',
  rights_status       rights_status  NOT NULL,
  is_example          BOOLEAN        NOT NULL,
  notes               TEXT           NOT NULL DEFAULT '',
  sort_order          INTEGER        NOT NULL CHECK (sort_order >= 0),
  created_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),
  CONSTRAINT conversations_age_range CHECK (age_max IS NULL OR age_min <= age_max),
  CONSTRAINT conversations_difficulty_range CHECK (
    array_position(ARRAY['foundation', 'practice', 'challenge'], min_difficulty::text)
      <= array_position(ARRAY['foundation', 'practice', 'challenge'], max_difficulty::text)
  ),
  CONSTRAINT conversations_example_not_approved CHECK (NOT (is_example AND review_status = 'approved')),
  CONSTRAINT conversations_approved_rights_cleared CHECK (review_status <> 'approved' OR rights_status = 'cleared')
);
CREATE INDEX conversations_world_idx ON conversations (world_id);
CREATE INDEX conversations_audience_idx ON conversations (audience_group);

CREATE TABLE conversation_steps (
  id                        UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  key                       content_key      NOT NULL UNIQUE,
  content_version           semver           NOT NULL,
  conversation_id           UUID             NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sequence_no               INTEGER          CHECK (sequence_no > 0),
  speaker_key               content_key      NOT NULL,
  step_type                 TEXT             NOT NULL
    CHECK (step_type IN ('dialogue', 'choice', 'typed_answer', 'explanation', 'completion')),
  text_ro                   nonblank_text    NOT NULL,
  text_hu                   nonblank_text    NOT NULL,
  hungarian_help            TEXT             NOT NULL DEFAULT '',
  next_step_id              UUID,
  incorrect_next_step_id    UUID,
  accepted_answer_group_key nonblank_text,
  answer_locale             locale_code      NOT NULL,
  case_sensitive            BOOLEAN          NOT NULL,
  punctuation_handling      punctuation_rule NOT NULL,
  grammar_note_ro           TEXT             NOT NULL DEFAULT '',
  grammar_note_hu           TEXT             NOT NULL DEFAULT '',
  expression_key            TEXT             NOT NULL DEFAULT '',
  gesture_key               TEXT             NOT NULL DEFAULT '',
  audio_asset_id            UUID,
  audio_owner_type          TEXT             GENERATED ALWAYS AS ('conversation_step') STORED,
  review_status             review_status    NOT NULL,
  reviewer_ro               TEXT             NOT NULL DEFAULT '',
  reviewer_hu               TEXT             NOT NULL DEFAULT '',
  is_example                BOOLEAN          NOT NULL,
  notes                     TEXT             NOT NULL DEFAULT '',
  sort_order                INTEGER          NOT NULL CHECK (sort_order >= 0),
  created_at                TIMESTAMPTZ      NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ      NOT NULL DEFAULT now(),
  CONSTRAINT conversation_steps_id_conversation_key UNIQUE (id, conversation_id),
  CONSTRAINT conversation_steps_answer_group_key UNIQUE (id, accepted_answer_group_key),
  -- Branches stay inside the same conversation.
  CONSTRAINT conversation_steps_next_same_conversation FOREIGN KEY (next_step_id, conversation_id)
    REFERENCES conversation_steps (id, conversation_id) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT conversation_steps_retry_same_conversation FOREIGN KEY (incorrect_next_step_id, conversation_id)
    REFERENCES conversation_steps (id, conversation_id) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT conversation_steps_audio_owner FOREIGN KEY (audio_asset_id, audio_owner_type, key)
    REFERENCES audio_assets (id, content_type, content_key) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT conversation_steps_example_not_approved CHECK (NOT (is_example AND review_status = 'approved')),
  CONSTRAINT conversation_steps_grammar_note_bilingual
    CHECK ((btrim(grammar_note_ro) = '') = (btrim(grammar_note_hu) = '')),
  CONSTRAINT conversation_steps_completion_does_not_branch
    CHECK (step_type <> 'completion' OR (next_step_id IS NULL AND incorrect_next_step_id IS NULL)),
  CONSTRAINT conversation_steps_typed_has_answer_group
    CHECK (step_type <> 'typed_answer' OR accepted_answer_group_key IS NOT NULL)
);
CREATE INDEX conversation_steps_conversation_idx ON conversation_steps (conversation_id);
CREATE INDEX conversation_steps_next_idx ON conversation_steps (next_step_id, conversation_id)
  WHERE next_step_id IS NOT NULL;
CREATE INDEX conversation_steps_retry_idx ON conversation_steps (incorrect_next_step_id, conversation_id)
  WHERE incorrect_next_step_id IS NOT NULL;
CREATE INDEX conversation_steps_audio_idx ON conversation_steps (audio_asset_id) WHERE audio_asset_id IS NOT NULL;

-- The entry step belongs to the conversation (circular with conversation_steps, hence deferred).
ALTER TABLE conversations
  ADD CONSTRAINT conversations_initial_step_in_conversation FOREIGN KEY (initial_step_id, id)
    REFERENCES conversation_steps (id, conversation_id) DEFERRABLE INITIALLY DEFERRED;
CREATE INDEX conversations_initial_step_idx ON conversations (initial_step_id, id);

CREATE TABLE conversation_step_choices (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  step_id         UUID          NOT NULL,
  conversation_id UUID          NOT NULL,
  key             nonblank_text NOT NULL,
  position        INTEGER       NOT NULL CHECK (position >= 0),
  text_ro         nonblank_text NOT NULL,
  text_hu         nonblank_text NOT NULL,
  next_step_id    UUID          NOT NULL,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT conversation_step_choices_key UNIQUE (step_id, key),
  CONSTRAINT conversation_step_choices_position_key UNIQUE (step_id, position),
  CONSTRAINT conversation_step_choices_step FOREIGN KEY (step_id, conversation_id)
    REFERENCES conversation_steps (id, conversation_id) ON DELETE CASCADE,
  CONSTRAINT conversation_step_choices_next_same_conversation FOREIGN KEY (next_step_id, conversation_id)
    REFERENCES conversation_steps (id, conversation_id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX conversation_step_choices_step_idx ON conversation_step_choices (step_id, conversation_id);
CREATE INDEX conversation_step_choices_next_idx ON conversation_step_choices (next_step_id, conversation_id);

CREATE TABLE conversation_step_vocabulary (
  step_id       UUID        NOT NULL REFERENCES conversation_steps (id) ON DELETE CASCADE,
  vocabulary_id UUID        NOT NULL REFERENCES vocabulary (id) ON DELETE RESTRICT,
  position      INTEGER     NOT NULL CHECK (position >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (step_id, vocabulary_id),
  CONSTRAINT conversation_step_vocabulary_position_key UNIQUE (step_id, position)
);
CREATE INDEX conversation_step_vocabulary_vocabulary_idx ON conversation_step_vocabulary (vocabulary_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Accepted answers for typed exercises and typed conversation steps. The answer group must be the target's group.

CREATE TABLE accepted_answers (
  id                      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  key                     content_key   NOT NULL UNIQUE,
  content_version         semver        NOT NULL,
  target_type             TEXT          NOT NULL CHECK (target_type IN ('exercise', 'conversation_step')),
  exercise_id             UUID,
  conversation_step_id    UUID,
  answer_group_key        content_key   NOT NULL,
  locale                  locale_code   NOT NULL,
  answer_text             nonblank_text NOT NULL,
  normalization_rule      TEXT          NOT NULL CHECK (normalization_rule = 'unicode_casefold_trim_punctuation'),
  is_primary              BOOLEAN       NOT NULL,
  feedback_explanation_ro TEXT          NOT NULL DEFAULT '',
  feedback_explanation_hu TEXT          NOT NULL DEFAULT '',
  review_status           review_status NOT NULL,
  reviewer_key            TEXT          NOT NULL DEFAULT '',
  reviewed_at             TIMESTAMPTZ,
  is_example              BOOLEAN       NOT NULL,
  notes                   TEXT          NOT NULL DEFAULT '',
  -- Row order in accepted_answers.csv: alternatives are evaluated in this order.
  sort_order              INTEGER       NOT NULL CHECK (sort_order >= 0),
  created_at              TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT accepted_answers_one_target CHECK (
    (target_type = 'exercise') = (exercise_id IS NOT NULL)
    AND (target_type = 'conversation_step') = (conversation_step_id IS NOT NULL)
  ),
  CONSTRAINT accepted_answers_exercise_group FOREIGN KEY (exercise_id, answer_group_key)
    REFERENCES exercises (id, accepted_answer_group_key) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT accepted_answers_step_group FOREIGN KEY (conversation_step_id, answer_group_key)
    REFERENCES conversation_steps (id, accepted_answer_group_key) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT accepted_answers_example_not_approved CHECK (NOT (is_example AND review_status = 'approved'))
);
CREATE INDEX accepted_answers_exercise_idx ON accepted_answers (exercise_id, answer_group_key, locale)
  WHERE exercise_id IS NOT NULL;
CREATE INDEX accepted_answers_step_idx ON accepted_answers (conversation_step_id, answer_group_key, locale)
  WHERE conversation_step_id IS NOT NULL;
-- At most one primary answer per target, group and locale (the import also requires at least one).
CREATE UNIQUE INDEX accepted_answers_one_primary_idx
  ON accepted_answers (target_type, COALESCE(exercise_id, conversation_step_id), answer_group_key, locale)
  WHERE is_primary;

-- ---------------------------------------------------------------------------------------------------------------
-- Podi's companion journeys: ordered map checkpoints, each tied to an evolution stage (D-030).

CREATE TABLE companion_journeys (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  key        content_key NOT NULL UNIQUE,
  world_id   UUID        NOT NULL REFERENCES worlds (id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX companion_journeys_world_idx ON companion_journeys (world_id);

CREATE TABLE journey_checkpoints (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id UUID          NOT NULL REFERENCES companion_journeys (id) ON DELETE CASCADE,
  position   INTEGER       NOT NULL CHECK (position >= 0),
  key        nonblank_text NOT NULL,
  region_key nonblank_text NOT NULL,
  stage      TEXT          NOT NULL CHECK (stage IN (
    'intact_egg', 'cracked_egg', 'head_emerging', 'legs_emerging', 'baby_dragon',
    'juvenile_dragon', 'small_wings', 'rideable_dragon', 'flight_dragon')),
  lesson_id  UUID          REFERENCES lessons (id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT journey_checkpoints_position_key UNIQUE (journey_id, position) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT journey_checkpoints_key UNIQUE (journey_id, key),
  CONSTRAINT journey_checkpoints_stage_key UNIQUE (journey_id, stage) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT journey_checkpoints_lesson_key UNIQUE (journey_id, lesson_id)
);
CREATE INDEX journey_checkpoints_lesson_idx ON journey_checkpoints (lesson_id) WHERE lesson_id IS NOT NULL;

-- ---------------------------------------------------------------------------------------------------------------
-- Keep updated_at current on every table.

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'worlds', 'regions', 'audio_assets', 'lessons', 'lesson_prerequisites', 'lesson_placements', 'vocabulary',
    'exercises', 'exercise_options', 'exercise_correct_options', 'exercise_vocabulary', 'conversations',
    'conversation_steps', 'conversation_step_choices', 'conversation_step_vocabulary', 'accepted_answers',
    'companion_journeys', 'journey_checkpoints'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      table_name || '_set_updated_at', table_name
    );
  END LOOP;
END
$$;
