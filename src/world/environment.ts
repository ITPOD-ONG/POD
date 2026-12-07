import type { WeatherSnapshot } from "@/presentation/weather";

export type Season = "spring" | "summer" | "autumn" | "winter";
export type TimeOfDay = "dawn" | "day" | "dusk" | "night";
export type NpcRole = "vendor" | "gardener" | "guide" | "keeper";
export type WorldWeather = Pick<WeatherSnapshot, "kind" | "temperatureCelsius"> & {
  unsafeOutdoors?: boolean;
};

export type NpcDefinition = {
  id: string;
  role: NpcRole;
  regionId: string;
  requiresCompletedLessonId?: string;
};

type Activity = { id: string; setting: "indoors" | "outdoors" };
type Shift = { start: number; end: number; outside: string; inside: string; seasons?: readonly Season[] };
type Schedule = { shifts: readonly Shift[]; overnight?: string };

// Illustrative schedules. Hours are local, with an exclusive end.
const schedules: Record<NpcRole, Schedule> = {
  vendor: { shifts: [{ start: 8, end: 18, outside: "market_stall", inside: "shop_counter" }] },
  gardener: {
    shifts: [{ start: 7, end: 16, outside: "tend_garden", inside: "prepare_seeds", seasons: ["spring", "summer", "autumn"] }],
  },
  guide: { shifts: [{ start: 9, end: 19, outside: "welcome_visitors", inside: "welcome_hall" }] },
  keeper: {
    shifts: [{ start: 17, end: 22, outside: "check_lanterns", inside: "tend_hearth" }],
    overnight: "tend_hearth",
  },
};

export type EnvironmentInput = {
  localMinute: number;
  timeOfDay?: TimeOfDay;
  season: Season;
  weather: WorldWeather;
  regionId: string;
  progression: { unlockedRegionIds: readonly string[]; completedLessonIds: readonly string[] };
  residents: readonly NpcDefinition[];
};

export function timeOfDayAt(minute: number): TimeOfDay {
  if (minute < 360 || minute >= 1260) return "night";
  if (minute < 480) return "dawn";
  return minute < 1080 ? "day" : "dusk";
}

const lighting = {
  dawn: { palette: "sunrise", brightness: 0.75, lamps: true },
  day: { palette: "daylight", brightness: 1, lamps: false },
  dusk: { palette: "sunset", brightness: 0.65, lamps: true },
  night: { palette: "moonlight", brightness: 0.35, lamps: true },
} as const;

function activityFor(
  schedule: Schedule, minute: number, season: Season, timeOfDay: TimeOfDay, outdoorsAllowed: boolean,
): Activity | null {
  const shift = schedule.shifts.find(({ start, end }) => minute >= start * 60 && minute < end * 60);
  if (!shift) {
    return timeOfDay === "night" && schedule.overnight ? { id: schedule.overnight, setting: "indoors" } : null;
  }
  if (!outdoorsAllowed || (shift.seasons && !shift.seasons.includes(season))) {
    return { id: shift.inside, setting: "indoors" };
  }
  return { id: shift.outside, setting: "outdoors" };
}

export function simulateEnvironment(input: EnvironmentInput) {
  const { localMinute, season, weather, regionId, progression, residents } = input;
  if (!Number.isInteger(localMinute) || localMinute < 0 || localMinute >= 1440) {
    throw new RangeError("localMinute must be a whole minute between 0 and 1439");
  }
  const timeOfDay = input.timeOfDay ?? timeOfDayAt(localMinute);
  const hazardous = weather.unsafeOutdoors === true || !Number.isFinite(weather.temperatureCelsius)
    || weather.temperatureCelsius <= -10 || weather.temperatureCelsius >= 38;
  const outdoorsAllowed = !hazardous && weather.kind !== "rain" && weather.kind !== "snow" && timeOfDay !== "night";
  const activeNpcs = progression.unlockedRegionIds.includes(regionId) ? residents.flatMap((npc) => {
    if (npc.regionId !== regionId) return [];
    if (npc.requiresCompletedLessonId && !progression.completedLessonIds.includes(npc.requiresCompletedLessonId)) return [];
    const activity = activityFor(schedules[npc.role], localMinute, season, timeOfDay, outdoorsAllowed);
    if (!activity) return [];
    const cold = season === "winter" || weather.temperatureCelsius < 8;
    const clothing = activity.setting === "indoors" ? "workwear" : cold ? "warm_layers" : "light_layers";
    return [{ id: npc.id, role: npc.role, activity, clothing }];
  }) : [];

  const baseLight = lighting[timeOfDay];
  return {
    regionId,
    timeOfDay,
    season,
    activeNpcs,
    lighting: { ...baseLight, brightness: baseLight.brightness * (weather.kind === "clear" ? 1 : 0.85) },
    animations: {
      outdoorActivities: outdoorsAllowed,
      foliage: !hazardous && weather.kind !== "snow",
      precipitation: weather.kind === "rain" || weather.kind === "snow",
    },
    ambientProfile: hazardous ? "shelter" : weather.kind === "rain" ? "rain"
      : weather.kind === "snow" ? "snow" : timeOfDay === "night" ? "night" : `day_${season}` as const,
  };
}

export type EnvironmentSnapshot = ReturnType<typeof simulateEnvironment>;
