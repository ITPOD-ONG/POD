// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { advanceConversation, getConversationAudio, selectConversations, startConversation } from "@/domain/conversation";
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
    expect(content.developmentLesson.exercises[0]?.vocabularyIds).toEqual(["example_vocab_buna_ziua_001"]);
    expect(content.playableAudio).toEqual([]);
  });

  it("rejects a broken prerequisite relationship", async () => {
    const sources = await loadSources();
    sources.lessons = sources.lessons.replace(",example_lesson_greetings_001,,draft", ",missing_lesson,,draft");
    expect(() => importContentTemplates(sources)).toThrow(ContentValidationError);
  });

  it("keeps the original CSV shape readable when adaptive columns are absent", async () => {
    const sources = await loadSources();
    sources.exercises = sources.exercises
      .replace(",vocabulary_ids,difficulty", "")
      .replace(/,example_vocab_buna_ziua_001,(foundation|practice)/g, "");
    expect(importContentTemplates(sources).developmentLesson.exercises).toHaveLength(2);
  });

  it("rejects foreign answer groups, audio with the wrong owner and nonrecoverable branches", async () => {
    const sources = await loadSources();
    expect(() => importContentTemplates({
      ...sources, accepted_answers: sources.accepted_answers.replace("example_answer_group_greeting_001", "other_group"),
    })).toThrow(/wrong target or answer group/);
    expect(() => importContentTemplates({
      ...sources, conversation_steps: sources.conversation_steps.replace("example_audio_waiter_intro_ro_003", "example_audio_buna_ziua_ro_001"),
    })).toThrow(/wrong or unapproved audio/);
    expect(() => importContentTemplates({
      ...sources, conversation_steps: sources.conversation_steps.replace(
        ",example_step_waiter_typed_003,,,,Formula", ",example_step_waiter_retry_004,,,,Formula",
      ),
    })).toThrow(/No recovery path/);
  });

  it("runs an authored synthetic conversation with a retry loop, localized hints and stale-turn rejection", async () => {
    const content = importContentTemplates(await loadSources());
    const profile = { ageGroup: "adult", selectedWorldId: "job" } as const;
    expect(selectConversations(content.scenarios, profile, "foundation")).toEqual([]);
    expect(selectConversations(content.scenarios, { ...profile, ageGroup: "child" }, "foundation", { includeIllustrative: true })).toEqual([]);
    const [scenario] = selectConversations(content.scenarios, profile, "foundation", { includeIllustrative: true });
    if (!scenario) throw new Error("Missing synthetic scenario");
    const opening = startConversation(scenario);
    const intro = scenario.steps.find(({ id }) => id === opening.stepId);
    expect(intro?.hungarianHelp).toBeTruthy();
    expect(intro && getConversationAudio(intro, content.playableAudio)).toBeNull();
    const choice = advanceConversation(scenario, opening, { type: "continue", turn: 0 }).state;
    const response = advanceConversation(scenario, choice, { type: "choose", choiceId: "choice_a", turn: 1 }).state;
    const wrong = advanceConversation(scenario, response, { type: "answer", answer: "Nu", turn: 2 });
    expect(wrong.evaluation?.correct).toBe(false);
    expect(scenario.steps.find(({ id }) => id === wrong.state.stepId)?.hint?.hu).toBeTruthy();
    const retry = advanceConversation(scenario, wrong.state, { type: "continue", turn: 3 }).state;
    expect(advanceConversation(scenario, retry, { type: "answer", answer: "Cu plăcere", turn: 2 }).state).toBe(retry);
    const done = advanceConversation(scenario, retry, { type: "answer", answer: "Cu plăcere!", turn: 4 });
    expect(done.evaluation?.correct).toBe(true);
    expect(done.state.completed).toBe(true);
  });
});
