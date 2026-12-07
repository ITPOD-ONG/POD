import type { LearningWorld } from "@/domain/model";

export const learningWorlds: LearningWorld[] = [
  {
    id: "ro_zero",
    name: { ro: "Română de la 0", hu: "Román nulláról" },
    available: true,
    regions: [
      { id: "ro_zero_village", worldId: "ro_zero", name: { ro: "Satul începuturilor", hu: "A kezdetek faluja" }, unlockXp: 0 },
      { id: "ro_zero_town", worldId: "ro_zero", name: { ro: "Orașul conversațiilor", hu: "A beszélgetések városa" }, unlockXp: 100 },
    ],
  },
  {
    id: "school",
    name: { ro: "Școală", hu: "Iskola" },
    available: false,
    regions: [{ id: "school_start", worldId: "school", name: { ro: "Curtea școlii", hu: "Iskolaudvar" }, unlockXp: 0 }],
  },
  {
    id: "job",
    name: { ro: "Job", hu: "Munka" },
    available: false,
    regions: [{ id: "job_start", worldId: "job", name: { ro: "Piața meseriilor", hu: "Szakmák tere" }, unlockXp: 0 }],
  },
];
