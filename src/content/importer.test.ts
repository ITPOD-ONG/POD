// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentValidationError, importContentTemplates, templateNames, type TemplateSources } from "./importer";

async function loadSources(): Promise<TemplateSources> {
  const entries = await Promise.all(templateNames.map(async (name) => [
    name,
    await readFile(path.join(process.cwd(), "content", "templates", `${name}.csv`), "utf8"),
  ] as const));
  return Object.fromEntries(entries) as TemplateSources;
}

describe("CSV content pipeline", () => {
  it("imports all seven illustrative templates and builds a typed lesson", async () => {
    const content = importContentTemplates(await loadSources());
    expect(content.developmentLesson.exercises).toHaveLength(2);
    expect(content.developmentLesson.illustrative).toBe(true);
    expect(content.conversation_steps).toHaveLength(6);
  });

  it("rejects a broken prerequisite relationship", async () => {
    const sources = await loadSources();
    sources.lessons = sources.lessons.replace(",example_lesson_greetings_001,,draft", ",missing_lesson,,draft");
    expect(() => importContentTemplates(sources)).toThrow(ContentValidationError);
  });
});
