import { formerContent } from '../../../core/domain/testing/former-content';
import { DevelopmentContentSchema } from './development-content';

// The other half of the API contract test: the payload the backend must return (the former lesson) passes the
// former schemas in the browser unchanged.

describe('development content contract', () => {
  it('accepts the former lesson and worlds exactly as the API serves them', () => {
    expect(DevelopmentContentSchema.parse(formerContent)).toEqual(formerContent);
  });

  it('rejects a payload that breaks the former lesson rules', () => {
    const [first] = formerContent.lesson.exercises;
    const broken = {
      ...formerContent,
      lesson: { ...formerContent.lesson, exercises: [first, first] },
    };
    expect(DevelopmentContentSchema.safeParse(broken).success).toBe(false);
  });
});
