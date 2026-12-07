import { z } from "zod";
import { resolvePlayableAudio } from "@/media/audio";
import { evaluateText, type EvaluationResult } from "./evaluation";
import {
  AgeGroupSchema, AnswerPolicySchema, DifficultySchema, LocaleSchema, LocalizedTextSchema, WorldIdSchema,
  type AudioMetadata, type Difficulty, type LearnerProfile,
} from "./model";

const StepBase = z.object({
  id: z.string().min(1), speakerId: z.string().min(1), text: LocalizedTextSchema,
  hungarianHelp: z.string().optional(), hint: LocalizedTextSchema.optional(),
  audioAssetId: z.string().min(1).optional(),
});
const Step = z.discriminatedUnion("type", [
  StepBase.extend({ type: z.literal("dialogue"), next: z.string().min(1) }),
  StepBase.extend({ type: z.literal("explanation"), next: z.string().min(1) }),
  StepBase.extend({
    type: z.literal("choice"),
    choices: z.array(z.object({ id: z.string().min(1), text: LocalizedTextSchema, next: z.string().min(1) })).min(2),
  }),
  StepBase.extend({
    type: z.literal("typed_answer"), acceptedAnswers: z.array(z.string().trim().min(1)).min(1),
    answerLocale: LocaleSchema, answerPolicy: AnswerPolicySchema.optional(), next: z.string().min(1),
    retry: z.string().min(1),
  }),
  StepBase.extend({ type: z.literal("completion") }),
]);
type ConversationStep = z.infer<typeof Step>;
const levels: readonly Difficulty[] = ["foundation", "practice", "challenge"];

function branches(step: ConversationStep): string[] {
  if (step.type === "choice") return step.choices.map(({ next }) => next);
  if (step.type === "completion") return [];
  return step.type === "typed_answer" ? [step.next, step.retry] : [step.next];
}

export const ConversationSchema = z.object({
  id: z.string().min(1), version: z.string().regex(/^\d+\.\d+\.\d+$/), title: LocalizedTextSchema,
  worldId: WorldIdSchema, audience: AgeGroupSchema, category: z.string().min(1),
  minDifficulty: DifficultySchema, maxDifficulty: DifficultySchema,
  initialStepId: z.string().min(1), steps: z.array(Step).min(1), audioRequired: z.boolean(),
  availability: z.enum(["approved", "illustrative", "unavailable"]),
}).superRefine((scenario, context) => {
  const invalid = (message: string) => context.addIssue({ code: "custom", message });
  if (levels.indexOf(scenario.minDifficulty) > levels.indexOf(scenario.maxDifficulty)) invalid("Invalid proficiency range");
  const steps = new Map(scenario.steps.map((step) => [step.id, step]));
  if (steps.size !== scenario.steps.length || !steps.has(scenario.initialStepId)) invalid("Invalid step IDs or entry point");
  const reverse = new Map<string, string[]>();
  for (const step of steps.values()) {
    if (step.type === "choice" && new Set(step.choices.map(({ id }) => id)).size !== step.choices.length) {
      invalid(`Duplicate choices in ${step.id}`);
    }
    for (const next of branches(step)) {
      if (!steps.has(next)) invalid(`Unknown branch ${next}`);
      reverse.set(next, [...(reverse.get(next) ?? []), step.id]);
    }
  }
  const traverse = (queue: string[], adjacent: (id: string) => string[]) => {
    const seen = new Set<string>();
    for (const id of queue) {
      if (seen.has(id)) continue;
      seen.add(id);
      for (const next of adjacent(id)) queue.push(next);
    }
    return seen;
  };
  const reachable = traverse([scenario.initialStepId], (id) => {
    const step = steps.get(id);
    return step ? branches(step) : [];
  });
  const canComplete = traverse(scenario.steps.filter(({ type }) => type === "completion").map(({ id }) => id),
    (id) => reverse.get(id) ?? []);
  for (const id of steps.keys()) {
    if (!reachable.has(id)) invalid(`Unreachable step ${id}`);
    if (!canComplete.has(id)) invalid(`No recovery path from ${id}`);
  }
});
export type Conversation = z.infer<typeof ConversationSchema>;

export function getConversationAudio(step: ConversationStep, manifest: readonly AudioMetadata[]) {
  return step.audioAssetId ? resolvePlayableAudio(step.audioAssetId, manifest, { contentId: step.id, contentType: "conversation_step" }) : null;
}

export function selectConversations(
  scenarios: readonly Conversation[],
  profile: Pick<LearnerProfile, "ageGroup" | "selectedWorldId">,
  proficiency: Difficulty,
  options: { category?: string; includeIllustrative?: boolean; audio?: readonly AudioMetadata[] } = {},
): Conversation[] {
  const rank = levels.indexOf(proficiency);
  return scenarios.filter((scenario) => {
    const authorized = scenario.availability === "approved" ||
      (scenario.availability === "illustrative" && options.includeIllustrative === true);
    if (!authorized || scenario.audience !== profile.ageGroup || scenario.worldId !== profile.selectedWorldId ||
      (options.category && scenario.category !== options.category) ||
      rank < levels.indexOf(scenario.minDifficulty) || rank > levels.indexOf(scenario.maxDifficulty)) return false;
    if (!scenario.audioRequired) return true;
    const recorded = scenario.steps.filter(({ audioAssetId }) => audioAssetId);
    return recorded.length > 0 && recorded.every((step) => getConversationAudio(step, options.audio ?? []));
  });
}

export type ConversationState = { conversationId: string; version: string; stepId: string; turn: number; completed: boolean };
export type ConversationAction = { turn: number } & (
  | { type: "continue" } | { type: "choose"; choiceId: string } | { type: "answer"; answer: string });

export function startConversation(scenario: Conversation): ConversationState {
  return {
    conversationId: scenario.id, version: scenario.version, stepId: scenario.initialStepId, turn: 0,
    completed: scenario.steps.some(({ id, type }) => id === scenario.initialStepId && type === "completion"),
  };
}

export function advanceConversation(
  scenario: Conversation, state: ConversationState, action: ConversationAction,
): { state: ConversationState; evaluation?: EvaluationResult } {
  if (state.completed || state.conversationId !== scenario.id || state.version !== scenario.version ||
    state.turn !== action.turn) return { state };
  const step = scenario.steps.find(({ id }) => id === state.stepId);
  let next: string | undefined;
  let evaluation: EvaluationResult | undefined;
  if ((step?.type === "dialogue" || step?.type === "explanation") && action.type === "continue") next = step.next;
  if (step?.type === "choice" && action.type === "choose") next = step.choices.find(({ id }) => id === action.choiceId)?.next;
  if (step?.type === "typed_answer" && action.type === "answer" && action.answer.trim()) {
    evaluation = evaluateText(action.answer, step.acceptedAnswers, step.answerPolicy, step.answerLocale);
    next = evaluation.correct ? step.next : step.retry;
  }
  const destination = scenario.steps.find(({ id }) => id === next);
  if (!destination) return { state };
  return {
    state: { ...state, stepId: destination.id, turn: state.turn + 1, completed: destination.type === "completion" },
    ...(evaluation ? { evaluation } : {}),
  };
}
