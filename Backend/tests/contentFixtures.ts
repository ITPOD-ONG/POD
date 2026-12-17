import type { TemplateSources } from '../src/validators/content.validator.ts';

// Files the former importer accepted must still import, and files it rejected must still be rejected.
export const permissiveEdits = (base: TemplateSources): Partial<TemplateSources> => ({
  // Both lessons at sequence 1 of the same level, and both exercises at sequence 1 of the same lesson.
  lessons: base.lessons
    .replace('example_level_a0,2,', 'example_level_a0,1,')
    // A typed optional column the former importer ignored, holding a malformed value.
    .replace(
      'Tanulj meg köszönni és udvariasan válaszolni.,6,',
      'Tanulj meg köszönni és udvariasan válaszolni.,six,',
    )
    // Whitespace-only text outside the development lesson.
    .replace('Cum mă prezint,', '  ,'),
  exercises: base.exercises
    .replace(
      'example_lesson_greetings_001,2,typed_answer',
      'example_lesson_greetings_001,1,typed_answer',
    )
    // A repeated ID in a list cell.
    .replace(
      'opțiunile sunt aliniate prin caracterul |.,example_vocab_buna_ziua_001,',
      'opțiunile sunt aliniate prin caracterul |.,example_vocab_buna_ziua_001|example_vocab_buna_ziua_001,',
    ),
});
