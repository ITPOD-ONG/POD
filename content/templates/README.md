# POD content CSV templates

These UTF-8 CSV files are the content team's authoring and handoff format. They can be opened in Excel, LibreOffice, or Google Sheets. They are not the application's runtime database: `npm run content:check` in `Backend/` validates them, and `npm run content:import` loads them, with `../world-structure.json`, into PostgreSQL in one transaction.

## Safe editing workflow

1. Make a working copy of the relevant CSV.
2. Keep the header row unchanged and add one content record per row.
3. Use stable IDs; never reuse an ID for different content.
4. Complete Romanian and Hungarian fields together unless the row is explicitly still `draft`.
5. Set `review_status` to `in_review` when ready for reviewers. Only authorized reviewers set `approved`.
6. Export as UTF-8 comma-separated CSV. Do not add formulas, merged cells, macros, colors as meaning, or hidden columns.
7. Remove or replace all illustrative rows before import. Every supplied example has `is_example=true` and `review_status=draft`.

## Shared validation rules

- IDs use lowercase letters, digits, and underscores, start with a letter, and match `^[a-z][a-z0-9_]*$`.
- `content_version` uses `major.minor.patch`, for example `1.0.0`.
- Boolean values are exactly `true` or `false`.
- `review_status` is one of `draft`, `in_review`, `approved`, `rejected`.
- `rights_status` is one of `pending`, `cleared`, `restricted`.
- Dates/times use ISO 8601, for example `2027-01-15` or `2027-01-15T10:30:00+02:00`.
- Multiple IDs in one cell are separated with `|`, with no spaces. Aligned lists must contain the same number of items.
- Blank optional fields stay blank; do not enter `N/A`, `-`, or invented IDs.
- Romanian uses correct comma-below characters (`ș`, `ț`); Hungarian uses full accents (`ő`, `ű`).
- Illustrative content is not reviewed curriculum and cannot ship merely by changing `is_example`.

## File relationships and file-specific checks

| File | Primary ID | Required relationship/validation |
| --- | --- | --- |
| `lessons.csv` | `lesson_id` | Unique; `sequence_no` unique inside a level; prerequisite IDs must exist and cannot form cycles |
| `vocabulary.csv` | `vocabulary_id` | Unique; `lesson_id` must exist; referenced image/audio IDs must exist or remain blank |
| `exercises.csv` | `exercise_id` | Unique; `lesson_id` must exist; choice IDs/text lists align; typed answers reference an answer group |
| `accepted_answers.csv` | `accepted_answer_id` | Unique; target exists; each answer group has one primary answer per locale |
| `conversations.csv` | `conversation_id` | Unique; `initial_step_id` belongs to the same conversation; age range is valid |
| `conversation_steps.csv` | `conversation_step_id` | Unique; next/choice step IDs belong to the same conversation; all branches terminate or return intentionally |
| `audio_recording_manifest.csv` | `audio_asset_id` | Unique; `content_id` exists; locale/script match source content; approved audio requires cleared rights and completed reviews |

## Exercise rules

- Use `selected_ids` for `single_choice`, `multiple_choice`, `vocabulary_recognition`, `listening_comprehension`, and `contextual_dialogue`. Listening needs an audio asset ID. Vocabulary recognition needs a vocabulary ID.
- Use `exact_normalized` for `typed_answer`, `translation_hu_ro`, `translation_ro_hu`, and `missing_words`. Add alternatives to the same exercise and answer group. Set the answer locale to `hu` for `translation_ro_hu` and to `ro` for the other text types.
- Use `ordered_ids` for `ordering`. Provide all tokens in the aligned choice columns and their expected order in `correct_choice_ids`.
- Use `matched_pairs` for `matching`. Add aligned `right_ids`, `right_texts_ro`, and `right_texts_hu` columns. Keep the left items in the choice columns and list the matching right IDs in left-item order in `correct_choice_ids`.
- Optional `vocabulary_ids` link to the vocabulary sheet. Optional `difficulty` accepts `foundation`, `practice`, or `challenge`.
- Optional `case_sensitive` accepts `true` or `false`. Set `punctuation_handling` to `exact` for punctuation exercises. The existing default ignores trailing periods and exclamation marks and preserves internal punctuation and question marks.
- For choice exercises, align `choice_ids`, `choice_texts_ro`, and `choice_texts_hu` by pipe position.
- For typed answers, leave choice fields blank and provide `accepted_answer_group_id`.
- Accepted-answer normalization is explicit. Do not use unrestricted substring matching.

## Conversation rules

- `audience_group`: `child`, `teen`, or `adult`.
- `step_type`: `dialogue`, `choice`, `typed_answer`, `explanation`, or `completion`.
- Optional conversation columns `world_id`, `category`, `min_difficulty` and `max_difficulty` control eligibility. Typed steps may set `answer_locale` (defaults to `ro`) and use the same case and punctuation options as exercises.
- Every reachable branch needs a route to completion. A retry can revisit the same step or route through a bilingual explanation.
- Choice steps align `choice_ids`, both choice-text fields, and `choice_next_step_ids` by pipe position.
- Podi outfits are selected automatically from age group, track, profession, activity, and `outfit_context_tags`; authors do not choose cosmetic files manually.

## Human-recorded audio rules

- Audio is original human-recorded playback only. Do not submit AI-generated speech, cloned voices, speech-recognition output, or robotic text-to-speech.
- Content sheets reference `audio_asset_id`, never a filename.
- `voice_talent_id` is a stable internal pseudonymous ID; do not put personal contact details in CSV.
- `rights_status=cleared` requires a recorded `release_id` outside this repository.
- `pronunciation_review_status` and `technical_review_status` are each `pending`, `passed`, or `failed`.
- Approved audio requires `rights_status=cleared` and both audio review statuses set to `passed`.
- Keep source masters outside Git; only approved optimized delivery assets may later be added through the asset process.
