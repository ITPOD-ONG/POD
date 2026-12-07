import type { AgeGroup, WorldId } from "./model";

export type PodiContext = {
  ageGroup: AgeGroup;
  worldId: WorldId;
  professionId?: string;
  activityId?: string;
};

export type PodiOutfit = { outfitId: string; accessoryIds: string[]; reason: string };

const professionOutfits: Record<string, PodiOutfit> = {
  police: { outfitId: "police", accessoryIds: ["police_cap"], reason: "profession" },
  medical: { outfitId: "medical", accessoryIds: ["medical_coat", "stethoscope"], reason: "profession" },
  waiter: { outfitId: "waiter", accessoryIds: ["waiter_apron"], reason: "profession" },
  construction: { outfitId: "construction", accessoryIds: ["construction_helmet"], reason: "profession" },
  electrician: { outfitId: "electrician", accessoryIds: ["electrician_tools"], reason: "profession" },
};

export function resolvePodiOutfit(context: PodiContext): PodiOutfit {
  if (context.activityId === "camp") {
    return { outfitId: "camp", accessoryIds: ["camp_outfit", "explorer_backpack"], reason: "activity" };
  }
  if (context.professionId) {
    const professionOutfit = professionOutfits[context.professionId];
    if (professionOutfit) return professionOutfit;
  }
  if (context.worldId === "school" || context.ageGroup === "child") {
    return { outfitId: "student", accessoryIds: ["student_glasses", "books"], reason: "learning_context" };
  }
  return { outfitId: "default", accessoryIds: [], reason: "fallback" };
}
